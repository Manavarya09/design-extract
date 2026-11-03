-- Tests for 20261113000200_guard.sql, against a throwaway Postgres with
-- stand-ins for the tables and functions earlier migrations own:
--
--   createdb guard_test
--   psql -v ON_ERROR_STOP=1 -q -v migration=website/supabase/migrations/20261113000200_guard.sql \
--        -f website/supabase/tests/guard.test.sql guard_test
--
-- Prints "guard: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

drop schema if exists public cascade;
drop schema if exists auth cascade;
create schema public;
create schema auth;
do $$ begin
  create role anon; create role authenticated; create role service_role;
exception when duplicate_object then null; end $$;

create table auth.users (id uuid primary key default gen_random_uuid());
create table public.plans (key text primary key);
insert into public.plans values ('free'), ('pro'), ('team'), ('agency');
create table public.workspaces (id uuid primary key default gen_random_uuid(), plan text not null default 'free');
create function public.workspace_plan_key(p_ws uuid) returns text language sql stable as $$
  select plan from public.workspaces where id = p_ws $$;
create function public.is_ws_member(p_ws uuid, p_min text default 'viewer') returns boolean
  language sql stable as $$ select true $$;
create table public.projects (id uuid primary key default gen_random_uuid());
create table public.snapshots (id uuid primary key default gen_random_uuid());
create table public.systems (id uuid primary key default gen_random_uuid());

\i :migration

do $$
declare
  free_ws uuid; pro_ws uuid; team_ws uuid; r jsonb; i int;
  sha text := repeat('a', 40);
begin
  insert into public.workspaces (plan) values ('free') returning id into free_ws;
  insert into public.workspaces (plan) values ('pro') returning id into pro_ws;
  insert into public.workspaces (plan) values ('team') returning id into team_ws;

  -- Limits by plan.
  assert (select monthly_checks from public.guard_limits where plan_key = 'pro') = 300, 'pro cap is 300';
  assert (select monthly_checks from public.guard_limits where plan_key = 'team') = 1500, 'team allowance is 1500';
  assert (select monthly_checks from public.guard_limits where plan_key = 'free') = 0, 'free has no PR checks';
  assert (select monthly_checks from public.guard_limits where plan_key = 'agency') = 5000, 'agency allowance is 5000';

  -- Free: not included.
  r := public.claim_guard_check(free_ws, 'a/b', 1, sha);
  assert (r->>'ok')::boolean = false and r->>'reason' = 'not_included', 'free refused: ' || r::text;

  -- Pro: billed once per head commit.
  r := public.claim_guard_check(pro_ws, 'a/b', 1, sha);
  assert (r->>'ok')::boolean and (r->>'billed')::boolean and (r->>'used')::int = 1, 'first claim billed: ' || r::text;
  insert into public.guard_checks (workspace_id, repo, pr_number, head_sha, billed, errors, warnings) values (pro_ws, 'a/b', 1, sha, true, 2, 3);
  assert (select flagged from public.guard_checks where workspace_id = pro_ws) = 5, 'flagged is errors + warnings';
  r := public.claim_guard_check(pro_ws, 'a/b', 1, sha);
  assert (r->>'ok')::boolean and not (r->>'billed')::boolean and (r->>'used')::int = 1, 're-run is free: ' || r::text;

  -- Pro: the cap holds.
  update public.guard_usage set checks = 300 where workspace_id = pro_ws;
  r := public.claim_guard_check(pro_ws, 'a/b', 2, repeat('b', 40));
  assert (r->>'ok')::boolean = false and r->>'reason' = 'cap' and (r->>'limit')::int = 300, 'cap refused: ' || r::text;
  -- But a re-run of an already billed commit still works at the cap.
  r := public.claim_guard_check(pro_ws, 'a/b', 1, sha);
  assert (r->>'ok')::boolean, 're-run at cap allowed';

  -- Team: higher cap.
  for i in 1..5 loop r := public.claim_guard_check(team_ws, 'a/b', i, repeat('c', 40)); end loop;
  assert (public.guard_usage_for(team_ws)->>'used')::int = 5, 'team usage counted';
  assert (public.guard_usage_for(team_ws)->>'limit')::int = 1500, 'team limit reported';

  -- Webhook replays.
  assert public.record_guard_delivery('11111111-2222-3333-4444-555555555555'), 'first delivery is new';
  assert not public.record_guard_delivery('11111111-2222-3333-4444-555555555555'), 'replay detected';

  -- Strictness is warn or block only.
  begin
    insert into public.guard_brands (workspace_id, rules, strictness) values (team_ws, '{}'::jsonb, 'yolo');
    assert false, 'bad strictness accepted';
  exception when check_violation then null; end;
end $$;

-- Row security is on everywhere, and the private tables have no user grants.
do $$
begin
  assert (select bool_and(relrowsecurity) from pg_class
           where relname in ('guard_brands', 'guard_installations', 'guard_repos', 'guard_checks',
                             'guard_site_scores', 'guard_usage', 'guard_deliveries', 'guard_limits')), 'rls on';
  assert not has_table_privilege('authenticated', 'public.guard_installations', 'select'), 'installations closed';
  assert not has_table_privilege('authenticated', 'public.guard_usage', 'select'), 'usage closed';
  assert not has_function_privilege('authenticated', 'public.claim_guard_check(uuid, text, int, text)', 'execute'), 'claim is service only';
end $$;

\echo guard: all checks passed
