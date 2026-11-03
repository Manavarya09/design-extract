-- Competitor Watch: a group of up to 5 sites ("my site + competitors") that is
-- checked weekly and compared side by side.
--
-- Applies after 20261110000100_vault.sql (projects, snapshots, create_project)
-- and 20261110000200_monitors.sql (monitors, create_monitor, the worker).
-- Nothing here adds a new worker job for the checks: each site in a group is
-- an ordinary weekly monitor, and the monitor worker already runs those and
-- stores their snapshots. A group owns one Vault project (named "Watch: ...")
-- that holds every site's snapshots, so a group costs one project slot and
-- one monitor per site, and its checks cost 1 credit per site per week.
-- Monitoring is Pro, so create_monitor refuses Free accounts ('monitor_limit').
--
-- As everywhere else, the API server and the worker are the only writers
-- (service role); users get select on their own rows.

create table public.compete_groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  -- Deleting the project (from the Vault or by deleting the group) removes the group.
  project_id uuid not null references public.projects (id) on delete cascade,
  digest_enabled boolean not null default true,
  last_digest_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index compete_groups_user_name on public.compete_groups (user_id, lower(name));
create index compete_groups_user on public.compete_groups (user_id);

create table public.compete_sites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.compete_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,   -- denormalised for cheap RLS
  url text not null,
  role text not null check (role in ('mine', 'competitor')),
  monitor_id uuid references public.monitors (id) on delete set null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create unique index compete_sites_group_url on public.compete_sites (group_id, url);
-- One "my site" per group.
create unique index compete_sites_one_mine on public.compete_sites (group_id) where role = 'mine';
create index compete_sites_user on public.compete_sites (user_id);

alter table public.compete_groups enable row level security;
alter table public.compete_sites  enable row level security;
create policy "own compete groups" on public.compete_groups for select using (auth.uid() = user_id);
create policy "own compete sites"  on public.compete_sites  for select using (auth.uid() = user_id);
-- No insert, update or delete policies: every write goes through the API.

-- Add one site to a group: its weekly monitor, and the row that ties it in.
-- Emails from these monitors are switched off because the group's weekly
-- digest replaces them. Callers hold the group lock.
create function public.compete_attach_site(p_user uuid, p_group uuid, p_project uuid,
                                           p_url text, p_role text, p_position int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare mid uuid; sid uuid;
begin
  mid := public.create_monitor(p_user, p_project, p_url, 168, 'minor');
  update public.monitors set notify_email = false where id = mid;
  insert into public.compete_sites (group_id, user_id, url, role, monitor_id, position)
    values (p_group, p_user, p_url, p_role, mid, p_position) returning id into sid;
  return sid;
end $$;

-- Create a group with its sites in one step. p_sites is
-- [{ "url": "https://...", "role": "mine" | "competitor" }, ...].
-- Raises: 'bad_name', 'bad_sites' (not 2 to 5, or not exactly one "mine"),
-- 'group_limit' (3 groups), plus create_project's 'project_limit' and
-- create_monitor's 'monitor_limit' / 'interval_too_short'. All or nothing.
create function public.create_compete_group(p_user uuid, p_name text, p_sites jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  nm text := trim(coalesce(p_name, ''));
  n int; mine int; urls int; project uuid; gid uuid; s jsonb; i int := 0; root text;
begin
  if char_length(nm) not between 1 and 60 then raise exception 'bad_name'; end if;
  if jsonb_typeof(p_sites) <> 'array' then raise exception 'bad_sites'; end if;
  n := jsonb_array_length(p_sites);
  if n < 2 or n > 5 then raise exception 'bad_sites'; end if;
  select count(*) filter (where e->>'role' = 'mine'), count(distinct e->>'url')
    into mine, urls from jsonb_array_elements(p_sites) e;
  if mine <> 1 or urls <> n
     or exists (select 1 from jsonb_array_elements(p_sites) e where e->>'role' not in ('mine', 'competitor')) then
    raise exception 'bad_sites';
  end if;

  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  perform 1 from public.profiles where id = p_user for update;       -- serialise this user's writes
  if (select count(*) from public.compete_groups where user_id = p_user) >= 3 then raise exception 'group_limit'; end if;

  select e->>'url' into root from jsonb_array_elements(p_sites) e where e->>'role' = 'mine';
  project := public.create_project(p_user, left('Watch: ' || nm, 80), root);
  insert into public.compete_groups (user_id, name, project_id) values (p_user, nm, project) returning id into gid;

  for s in select * from jsonb_array_elements(p_sites) loop
    perform public.compete_attach_site(p_user, gid, project, s->>'url', s->>'role', i);
    i := i + 1;
  end loop;
  return gid;
end $$;

-- Add a competitor (or the missing "mine"). Raises 'group_not_found',
-- 'bad_sites' (a 6th site, a second "mine", a duplicate address), plus the monitor errors.
create function public.add_compete_site(p_user uuid, p_group uuid, p_url text, p_role text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare g public.compete_groups; n int;
begin
  select * into g from public.compete_groups where id = p_group and user_id = p_user for update;
  if not found then raise exception 'group_not_found'; end if;
  if p_role not in ('mine', 'competitor') then raise exception 'bad_sites'; end if;
  select count(*) into n from public.compete_sites where group_id = p_group;
  if n >= 5 then raise exception 'bad_sites'; end if;
  if exists (select 1 from public.compete_sites where group_id = p_group and (url = p_url or (p_role = 'mine' and role = 'mine'))) then
    raise exception 'bad_sites';
  end if;
  return public.compete_attach_site(p_user, p_group, g.project_id, p_url, p_role, n);
end $$;

-- Remove a competitor and stop its monitor. "My site" can only go with the group.
-- Raises 'site_not_found', 'bad_sites' (it is "mine" or the group would have one site).
create function public.remove_compete_site(p_user uuid, p_site uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s public.compete_sites;
begin
  select * into s from public.compete_sites where id = p_site and user_id = p_user;
  if not found then raise exception 'site_not_found'; end if;
  perform 1 from public.compete_groups where id = s.group_id for update;
  if s.role = 'mine' or (select count(*) from public.compete_sites where group_id = s.group_id) <= 2 then
    raise exception 'bad_sites';
  end if;
  delete from public.compete_sites where id = p_site;
  delete from public.monitors where id = s.monitor_id and user_id = p_user;
  return true;
end $$;

-- Delete a group and everything it owns: sites, monitors, snapshots (they all
-- hang off its project).
create function public.delete_compete_group(p_user uuid, p_group uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare g public.compete_groups;
begin
  select * into g from public.compete_groups where id = p_group and user_id = p_user for update;
  if not found then return false; end if;
  delete from public.projects where id = g.project_id and user_id = p_user;   -- cascades to the group
  return true;
end $$;

-- Groups whose weekly digest is due: switched on, and a week (less half a day,
-- so a late tick never skips one) since the last digest or, for a new group,
-- since it was made. The worker sends them and stamps last_digest_at.
create function public.compete_due_digests(p_limit int default 50) returns setof public.compete_groups
language sql stable security definer set search_path = '' as $$
  select * from public.compete_groups
   where digest_enabled
     and coalesce(last_digest_at, created_at) < now() - interval '6 days 12 hours'
   order by coalesce(last_digest_at, created_at)
   limit p_limit;
$$;

revoke execute on function
  public.compete_attach_site(uuid, uuid, uuid, text, text, int),
  public.create_compete_group(uuid, text, jsonb),
  public.add_compete_site(uuid, uuid, text, text),
  public.remove_compete_site(uuid, uuid),
  public.delete_compete_group(uuid, uuid),
  public.compete_due_digests(int)
  from public, anon, authenticated;
grant execute on function
  public.create_compete_group(uuid, text, jsonb),
  public.add_compete_site(uuid, uuid, text, text),
  public.remove_compete_site(uuid, uuid),
  public.delete_compete_group(uuid, uuid),
  public.compete_due_digests(int)
  to service_role;
-- compete_attach_site is only called from the functions above (security definer
-- runs as the owner), so no role needs execute on it.
