-- Hosted design-system docs sites (designlang.app/ds/<token-or-slug>).
--
-- A Pro feature. A project owner turns a project into a documentation site:
-- overview, colours, type, spacing, shapes, motion, components, voice, a
-- changelog and downloads. Runs after the Vault (projects, snapshots), the
-- plans migration, the public changelog and the workspaces migration
-- (workspace_plan_key, is_ws_member, has_ws_role).
--
-- Privacy and safety model, following the public changelog:
--   * A site is unlisted by default: reachable only through its unguessable
--     token (dssites.token, 'd_' + 22 base64url chars) and served noindex.
--   * Serving it under a readable slug is possible only once the owner has
--     proved control of the site's domain (verified_at), enforced here.
--   * A site may have a password. Only a scrypt hash is stored. Attempts are
--     counted in dssite_unlock_begin() under a row lock BEFORE the password is
--     checked (5 per 15 minutes, then a 15 minute lock), so parallel guesses
--     cannot slip past the counter.
--   * Versions are a denormalised copy of the rendered document, so pruning a
--     snapshot or deleting a project never breaks or leaks a published site.
--     "View as of" picks one of them; pinned_version freezes what is served.
--   * Plan limits live in dssite_limits (a row per plan), not in code.
-- As elsewhere the API server writes with the service role. Members of the
-- workspace may read their sites (never the password hash or attempt counters).

-- ---- limits -----------------------------------------------------------------

create table public.dssite_limits (
  plan_key text primary key references public.plans (key),
  max_sites int not null check (max_sites >= 0)
);
insert into public.dssite_limits values ('free', 0), ('pro', 3), ('team', 15), ('agency', 50);
alter table public.dssite_limits enable row level security;
create policy "dssite limits are public" on public.dssite_limits for select using (true);

-- ---- tables -----------------------------------------------------------------

create table public.dssites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  token text not null unique check (token ~ '^d_[A-Za-z0-9_-]{22}$'),
  slug text unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  title text not null check (char_length(title) between 1 and 80),
  site_url text not null,
  host text not null,
  enabled boolean not null default true,
  listed boolean not null default false,
  -- Owner branding and theme: brand_name, tagline, accent (#rrggbb), mode
  -- ('system' | 'light' | 'dark'), footer. Validated by the API.
  brand jsonb not null default '{}'::jsonb check (pg_column_size(brand) <= 2048),
  -- Optional password gate (scrypt). The counters belong to dssite_unlock_begin.
  password_hash text,
  fail_count int not null default 0,
  fail_window_start timestamptz,
  locked_until timestamptz,
  -- A new snapshot becomes a new version when auto_update is on. With a
  -- pinned_version set, that version is what visitors see as "current".
  auto_update boolean not null default true,
  pinned_version int check (pinned_version is null or pinned_version >= 1),
  -- Domain verification: the owner publishes verify_token on the site.
  verify_token text not null,
  verified_at timestamptz,
  verified_via text check (verified_via in ('dns', 'well-known')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unpublished_at timestamptz,
  constraint dssites_one_per_project unique (project_id),
  -- A slug is a claim on a name, so it needs the same proof as listing.
  constraint dssites_slug_needs_proof check (slug is null or verified_at is not null),
  constraint dssites_listed_needs_proof check (
    not listed or (verified_at is not null and slug is not null and enabled))
);
create index dssites_workspace on public.dssites (workspace_id);
create index dssites_user on public.dssites (user_id);

create table public.dssite_versions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.dssites (id) on delete cascade,
  n int not null check (n >= 1),
  -- Plain ids, no foreign key: a version outlives snapshot pruning.
  snapshot_id uuid,
  content_hash text not null,
  source text not null default 'manual' check (source in ('manual', 'monitor', 'archive', 'refresh')),
  -- The document the pages are drawn from (see website/lib/dssite/doc.js).
  doc jsonb not null check (pg_column_size(doc) <= 262144),
  -- The narrated, monitor-confirmed change that produced this version, if any.
  change jsonb check (change is null or pg_column_size(change) <= 32768),
  created_at timestamptz not null default now(),
  constraint dssite_versions_n unique (site_id, n),
  constraint dssite_versions_snapshot unique (site_id, snapshot_id)
);
create index dssite_versions_site on public.dssite_versions (site_id, n desc);

-- Proof belongs to a host. If the host ever changes, the old proof, the slug
-- and the listing go with it, and a new verification token is needed.
create function public.dssite_host_changed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.host is distinct from old.host then
    new.verified_at := null;
    new.verified_via := null;
    new.listed := false;
    new.slug := null;
    new.verify_token := replace(gen_random_uuid()::text, '-', '');
  end if;
  return new;
end $$;
create trigger dssites_host_changed before update of host on public.dssites
  for each row execute function public.dssite_host_changed();

alter table public.dssites enable row level security;
alter table public.dssite_versions enable row level security;

-- The password hash and attempt counters are not for browsers.
revoke all on public.dssites from anon, authenticated;
grant select (id, user_id, workspace_id, project_id, token, slug, title, site_url, host, enabled, listed, brand,
              auto_update, pinned_version, verified_at, verified_via, created_at, updated_at, unpublished_at)
  on public.dssites to authenticated;
revoke all on public.dssite_versions from anon, authenticated;
grant select (id, site_id, n, snapshot_id, content_hash, source, created_at) on public.dssite_versions to authenticated;

create policy "members read dssites" on public.dssites
  for select using (public.is_ws_member(workspace_id));
create policy "members read dssite versions" on public.dssite_versions
  for select using (exists (
    select 1 from public.dssites s where s.id = site_id and public.is_ws_member(s.workspace_id)));

-- ---- functions --------------------------------------------------------------

-- How many sites this workspace's plan allows.
create function public.dssite_max_for(p_ws uuid) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((select l.max_sites from public.dssite_limits l
                    where l.plan_key = public.workspace_plan_key(p_ws)), 0);
$$;

-- Create (or re-enable) the site of a project, enforcing the plan cap on
-- enabled sites atomically: the workspace row is locked, so two tabs cannot both take the
-- last slot. Raises: project_not_found, forbidden, pro_only, site_limit.
create function public.create_dssite(
  p_user uuid, p_project uuid, p_title text, p_site_url text, p_host text,
  p_token text, p_verify_token text
) returns public.dssites
language plpgsql security definer set search_path = '' as $$
declare
  proj public.projects;
  existing public.dssites;
  made public.dssites;
  cap int;
begin
  select * into proj from public.projects where id = p_project;
  if not found then raise exception 'project_not_found'; end if;
  perform 1 from public.workspaces where id = proj.workspace_id for update;
  if public.member_role(proj.workspace_id, p_user) is null then raise exception 'project_not_found'; end if;
  if not public.has_ws_role(proj.workspace_id, p_user, 'admin') then raise exception 'forbidden'; end if;

  cap := public.dssite_max_for(proj.workspace_id);
  if cap = 0 then raise exception 'pro_only'; end if;

  -- The cap counts enabled sites, the same way on both paths below. An
  -- unpublished site keeps its row but not its slot, so turning it back on
  -- has to find a free one.
  select * into existing from public.dssites where project_id = p_project;
  if found then
    if existing.enabled then return existing; end if;
    if (select count(*) from public.dssites
         where workspace_id = proj.workspace_id and enabled and id <> existing.id) >= cap then
      raise exception 'site_limit';
    end if;
    update public.dssites set enabled = true, unpublished_at = null, updated_at = now()
      where id = existing.id returning * into made;
    return made;
  end if;
  if (select count(*) from public.dssites where workspace_id = proj.workspace_id and enabled) >= cap then
    raise exception 'site_limit';
  end if;

  insert into public.dssites (user_id, workspace_id, project_id, title, site_url, host, token, verify_token)
    values (p_user, proj.workspace_id, p_project, p_title, p_site_url, p_host, p_token, p_verify_token)
    returning * into made;
  return made;
end $$;

-- Add a version. Skips it (returns null) when the newest version already has
-- this content or this snapshot already has a version. Numbers are per site
-- and never reused; at most 100 versions are kept, oldest first, never the
-- one that is pinned.
create function public.dssite_add_version(
  p_site uuid, p_snapshot uuid, p_hash text, p_source text, p_doc jsonb, p_change jsonb
) returns public.dssite_versions
language plpgsql security definer set search_path = '' as $$
declare
  s public.dssites;
  last_hash text;
  next_n int;
  made public.dssite_versions;
begin
  select * into s from public.dssites where id = p_site for update;
  if not found then return null; end if;

  select content_hash into last_hash from public.dssite_versions
    where site_id = p_site order by n desc limit 1;
  if last_hash is not distinct from p_hash then return null; end if;
  if p_snapshot is not null and exists (
    select 1 from public.dssite_versions where site_id = p_site and snapshot_id = p_snapshot) then
    return null;
  end if;

  select coalesce(max(n), 0) + 1 into next_n from public.dssite_versions where site_id = p_site;
  insert into public.dssite_versions (site_id, n, snapshot_id, content_hash, source, doc, change)
    values (p_site, next_n, p_snapshot, p_hash, p_source, p_doc, p_change)
    returning * into made;

  delete from public.dssite_versions v
   where v.site_id = p_site
     and v.n <= next_n - 100
     and v.n is distinct from s.pinned_version;
  update public.dssites set updated_at = now() where id = p_site;
  return made;
end $$;

-- Start a password attempt. Counted BEFORE the password is checked, under a
-- row lock. Five attempts per 15 minutes, then a 15 minute lock.
-- Returns { state: 'missing' | 'locked' | 'open' | 'ok', ... }.
create function public.dssite_unlock_begin(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.dssites;
begin
  select * into s from public.dssites where id = p_id for update;
  if not found or not s.enabled then return jsonb_build_object('state', 'missing'); end if;
  if s.password_hash is null then return jsonb_build_object('state', 'open'); end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('state', 'locked', 'until', s.locked_until);
  end if;

  if s.fail_window_start is null or s.fail_window_start < now() - interval '15 minutes' then
    s.fail_count := 0;
    s.fail_window_start := now();
  end if;
  if s.fail_count >= 5 then
    update public.dssites set locked_until = now() + interval '15 minutes',
      fail_count = s.fail_count, fail_window_start = s.fail_window_start where id = s.id;
    return jsonb_build_object('state', 'locked', 'until', now() + interval '15 minutes');
  end if;
  update public.dssites set fail_count = s.fail_count + 1, fail_window_start = s.fail_window_start,
    locked_until = null where id = s.id;
  return jsonb_build_object('state', 'ok', 'password_hash', s.password_hash);
end $$;

-- The right password: give the attempts back.
create function public.dssite_unlock_success(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.dssites set fail_count = 0, fail_window_start = null, locked_until = null where id = p_id;
$$;

revoke execute on function
  public.dssite_max_for(uuid),
  public.create_dssite(uuid, uuid, text, text, text, text, text),
  public.dssite_add_version(uuid, uuid, text, text, jsonb, jsonb),
  public.dssite_unlock_begin(uuid),
  public.dssite_unlock_success(uuid)
  from public, anon, authenticated;
grant execute on function
  public.dssite_max_for(uuid),
  public.create_dssite(uuid, uuid, text, text, text, text, text),
  public.dssite_add_version(uuid, uuid, text, text, jsonb, jsonb),
  public.dssite_unlock_begin(uuid),
  public.dssite_unlock_success(uuid)
  to service_role;
