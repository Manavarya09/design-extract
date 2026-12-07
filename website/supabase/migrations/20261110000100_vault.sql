-- The Vault: saved projects and their immutable snapshots.
--
-- Stream D of the designlang Cloud plan (docs/plans/2026-11-03-designlang-cloud.md,
-- section 5.2). Runs after 20261110000000_plans_and_credits.sql, which provides
-- public.plans, public.effective_plan() and public.runs.
--
-- The API server is the only writer (service role). Users can read their own
-- rows and nothing else. Plan limits and retention are enforced in create_project()
-- and save_snapshot() under a row lock, so two tabs can't overshoot a limit.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  root_url text not null,
  created_at timestamptz not null default now()
);

create unique index projects_user_name on public.projects (user_id, lower(name));
create index projects_user_created on public.projects (user_id, created_at);

create table public.snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,  -- denormalised for cheap RLS
  url text not null,                         -- page captured
  source text not null check (source in ('manual', 'monitor')),
  schema_v int not null default 1,
  engine_version text not null,
  data jsonb not null check (pg_column_size(data) <= 65536),           -- canonical snapshot
  content_hash text not null,                -- of data, for exact-duplicate detection
  label text,
  pinned boolean not null default false,
  has_screenshot boolean not null default false,
  has_bundle boolean not null default false, -- export files on the VM disk
  run_id bigint references public.runs (id) on delete set null,
  created_at timestamptz not null default now()
);

create index snapshots_project_created on public.snapshots (project_id, created_at desc);
create index snapshots_user_created on public.snapshots (user_id, created_at desc);

-- Immutability: the captured data never changes, for anyone, service role
-- included. Only label, pinned and the two file flags may be updated. run_id
-- is deliberately not guarded: ON DELETE SET NULL (a released run) is an UPDATE.
create function public.snapshots_immutable() returns trigger
language plpgsql as $$
begin
  if new.data is distinct from old.data
     or new.url is distinct from old.url
     or new.created_at is distinct from old.created_at
     or new.project_id is distinct from old.project_id
     or new.user_id is distinct from old.user_id
     or new.content_hash is distinct from old.content_hash
     or new.schema_v is distinct from old.schema_v
     or new.source is distinct from old.source then
    raise exception 'snapshots are immutable';
  end if;
  return new;
end;
$$;

create trigger snapshots_immutable before update on public.snapshots
  for each row execute function public.snapshots_immutable();

create table public.shares (
  token text primary key,                    -- 22 chars of base64url, from 16 random bytes
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('snapshot', 'compare')),
  a uuid not null references public.snapshots (id) on delete cascade,
  b uuid references public.snapshots (id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.projects  enable row level security;
alter table public.snapshots enable row level security;
alter table public.shares    enable row level security;

create policy "own projects"  on public.projects  for select using (auth.uid() = user_id);
create policy "own snapshots" on public.snapshots for select using (auth.uid() = user_id);
create policy "own shares"    on public.shares    for select using (auth.uid() = user_id);
-- No insert, update or delete policies: every write goes through the API with
-- the service role. Public share pages are served by the API after checking the token.

-- What this user's plan allows, and how much of it they have used. The API
-- reads this to show "2 of 10 projects" and to explain a refusal.
create function public.vault_limits(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user;
  select * into pl from public.plans where key = public.effective_plan(p);
  return jsonb_build_object(
    'plan', pl.key,
    'max_projects', pl.max_projects,
    'max_snapshots_per_project', pl.max_snapshots_per_project,
    'screenshot_retention_days', pl.screenshot_retention_days,
    'projects', (select count(*) from public.projects where user_id = p_user)
  );
end;
$$;

-- Add a project. Raises 'project_limit' when the plan's project count is full.
-- A duplicate name raises the unique violation (23505) from projects_user_name.
create function public.create_project(p_user uuid, p_name text, p_root_url text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
  new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  -- The profile row is the lock that serialises this user's writes.
  select * into p from public.profiles where id = p_user for update;
  select * into pl from public.plans where key = public.effective_plan(p);

  if (select count(*) from public.projects where user_id = p_user) >= pl.max_projects then
    raise exception 'project_limit';
  end if;

  insert into public.projects (user_id, name, root_url)
    values (p_user, p_name, p_root_url) returning id into new_id;
  return new_id;
end;
$$;

-- The one snapshot writer. Applies the plan's snapshot limit and retention
-- atomically and returns the new id.
--   * 'project_not_found'  the project is not this user's
--   * 'project_readonly'   after a downgrade, projects beyond the plan's count are read-only
--   * 'project_full'       the project is at its limit and every snapshot is pinned
-- When full, the oldest unpinned snapshot is deleted to make room. Its files
-- on disk are removed by the sweeper.
create function public.save_snapshot(
  p_user uuid, p_project uuid, p_url text, p_source text, p_engine text,
  p_data jsonb, p_hash text, p_run bigint
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
  proj public.projects;
  new_id uuid;
  oldest uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;
  select * into pl from public.plans where key = public.effective_plan(p);

  select * into proj from public.projects where id = p_project and user_id = p_user for update;
  if not found then
    raise exception 'project_not_found';
  end if;

  -- Only the oldest max_projects projects stay writable after a downgrade.
  if not exists (
    select 1 from (
      select id from public.projects where user_id = p_user
      order by created_at, id limit pl.max_projects
    ) allowed where allowed.id = p_project
  ) then
    raise exception 'project_readonly';
  end if;

  while (select count(*) from public.snapshots where project_id = p_project) >= pl.max_snapshots_per_project loop
    select id into oldest from public.snapshots
      where project_id = p_project and not pinned
      order by created_at, id limit 1;
    if oldest is null then
      raise exception 'project_full';
    end if;
    delete from public.snapshots where id = oldest;
  end loop;

  insert into public.snapshots (project_id, user_id, url, source, engine_version, data, content_hash, run_id)
    values (p_project, p_user, p_url, p_source, p_engine, p_data, p_hash, p_run)
    returning id into new_id;
  return new_id;
end;
$$;

revoke execute on function
  public.vault_limits(uuid),
  public.create_project(uuid, text, text),
  public.save_snapshot(uuid, uuid, text, text, text, jsonb, text, bigint)
  from public, anon, authenticated;
grant execute on function
  public.vault_limits(uuid),
  public.create_project(uuid, text, text),
  public.save_snapshot(uuid, uuid, text, text, text, jsonb, text, bigint)
  to service_role;
