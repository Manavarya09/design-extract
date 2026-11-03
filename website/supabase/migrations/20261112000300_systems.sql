-- Token systems: the hosted editor for `designlang rebuild` (Pro).
--
-- Runs after 20261111000700_deepcrawl.sql. A system is a project's rebuilt
-- 3-tier token set: the settings the user tuned (brand hue, ramp curve,
-- contrast target) plus a copy of the snapshot it was built from, so it keeps
-- working after the snapshot is pruned by retention. The computed system is
-- never stored: the algorithm is deterministic, so the API recomputes it from
-- these two columns and cannot be handed a hand-edited result.
--
-- The API server is the only writer (service role). Workspace members can
-- read. Creating one needs a paid plan.

create table public.systems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  snapshot_id uuid references public.snapshots (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  params jsonb not null default '{}'::jsonb check (pg_column_size(params) <= 2048),
  snapshot_data jsonb not null check (pg_column_size(snapshot_data) <= 65536),
  summary jsonb not null default '{}'::jsonb check (pg_column_size(summary) <= 4096),  -- { light: {pass,total}, dark: {...}, brand }
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index systems_project_name on public.systems (project_id, lower(name));
create index systems_project_updated on public.systems (project_id, updated_at desc);

alter table public.systems enable row level security;
create policy "members read systems" on public.systems for select using (public.is_ws_member(workspace_id));
-- No insert, update or delete policies: every write goes through the API.

-- The list queries must not drag the snapshot copy along.
create view public.system_list with (security_invoker = true) as
select id, user_id, project_id, workspace_id, snapshot_id, name, params, summary, created_at, updated_at
  from public.systems;
revoke all on public.system_list from public, anon;
grant select on public.system_list to authenticated, service_role;

-- Add a system. Raises 'system_not_allowed' (free plan), 'project_not_found'
-- and 'system_limit' (25 per project). A duplicate name raises the unique
-- violation (23505) from systems_project_name.
create function public.create_system(
  p_user uuid, p_project uuid, p_snapshot uuid, p_name text, p_params jsonb, p_data jsonb, p_summary jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  proj public.projects;
  new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  -- The profile row is the lock that serialises this user's writes.
  select * into p from public.profiles where id = p_user for update;
  if public.effective_plan(p) = 'free' then
    raise exception 'system_not_allowed';
  end if;
  select * into proj from public.projects where id = p_project;
  if not found then
    raise exception 'project_not_found';
  end if;
  if (select count(*) from public.systems where project_id = p_project) >= 25 then
    raise exception 'system_limit';
  end if;
  insert into public.systems (user_id, project_id, workspace_id, snapshot_id, name, params, snapshot_data, summary)
    values (p_user, p_project, proj.workspace_id, p_snapshot, p_name, p_params, p_data, p_summary)
    returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.create_system(uuid, uuid, uuid, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.create_system(uuid, uuid, uuid, text, jsonb, jsonb, jsonb) to service_role;
