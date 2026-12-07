-- Tests for 20261112000300_systems.sql, against a throwaway Postgres with
-- stand-ins for the tables and functions earlier migrations own:
--
--   createdb systems_test
--   psql -v ON_ERROR_STOP=1 -q -v migration=website/supabase/migrations/20261112000300_systems.sql \
--        -f website/supabase/tests/systems.test.sql systems_test
--
-- Prints "systems: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

drop schema if exists public cascade;
drop schema if exists auth cascade;
create schema public;
create schema auth;
do $$ begin
  create role anon; create role authenticated; create role service_role;
exception when duplicate_object then null; end $$;

create table auth.users (id uuid primary key default gen_random_uuid());
create table public.workspaces (id uuid primary key default gen_random_uuid());
create table public.profiles (id uuid primary key references auth.users (id) on delete cascade, paid_plan text);
create function public.effective_plan(p public.profiles) returns text language sql stable as $$
  select coalesce(p.paid_plan, 'free') $$;
create function public.is_ws_member(p_ws uuid, p_min text default 'viewer') returns boolean
  language sql stable as $$ select true $$;
create table public.projects (id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid references public.workspaces (id));
create table public.snapshots (id uuid primary key default gen_random_uuid());

\i :migration

do $$
declare
  free_u uuid := gen_random_uuid();
  pro_u uuid := gen_random_uuid();
  ws uuid := gen_random_uuid();
  proj uuid := gen_random_uuid();
  sid uuid; refused boolean; n int;
begin
  insert into auth.users (id) values (free_u), (pro_u);
  insert into public.workspaces (id) values (ws);
  insert into public.profiles (id, paid_plan) values (free_u, null), (pro_u, 'pro');
  insert into public.projects (id, user_id, workspace_id) values (proj, pro_u, ws);

  -- free plan is refused
  refused := false;
  begin
    perform public.create_system(free_u, proj, null, 'a', '{}', '{"v":1}', '{}');
  exception when others then refused := sqlerrm = 'system_not_allowed'; end;
  assert refused, 'free refused';

  -- pro creates; the workspace comes from the project
  sid := public.create_system(pro_u, proj, null, 'Brand', '{"hue":150}', '{"v":1}', '{"allPass":true}');
  assert (select workspace_id from public.systems where id = sid) = ws, 'workspace copied from project';
  assert (select count(*) from public.system_list) = 1, 'list view works';

  -- duplicate name (case-insensitive)
  refused := false;
  begin
    perform public.create_system(pro_u, proj, null, 'brand', '{}', '{"v":1}', '{}');
  exception when unique_violation then refused := true; end;
  assert refused, 'duplicate name refused';

  -- unknown project
  refused := false;
  begin
    perform public.create_system(pro_u, gen_random_uuid(), null, 'x', '{}', '{"v":1}', '{}');
  exception when others then refused := sqlerrm = 'project_not_found'; end;
  assert refused, 'unknown project refused';

  -- 25 per project
  for n in 2..25 loop
    perform public.create_system(pro_u, proj, null, 'sys ' || n, '{}', '{"v":1}', '{}');
  end loop;
  refused := false;
  begin
    perform public.create_system(pro_u, proj, null, 'one too many', '{}', '{"v":1}', '{}');
  exception when others then refused := sqlerrm = 'system_limit'; end;
  assert refused, 'limit of 25';

  -- deleting the project removes its systems
  delete from public.projects where id = proj;
  assert (select count(*) from public.systems) = 0, 'cascade';
end $$;

\echo systems: all checks passed
