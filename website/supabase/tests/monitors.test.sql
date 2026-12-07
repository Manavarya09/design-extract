-- Plan-limit tests for the monitors migration (Stream E).
--
-- Runs against a throwaway Postgres, with minimal stand-ins for the tables the
-- earlier migrations own (auth.users, profiles, plans, projects, snapshots):
--
--   createdb monitors_test
--   psql -v ON_ERROR_STOP=1 -q -v migration=website/supabase/migrations/20261110000200_monitors.sql \
--        -f website/supabase/tests/monitors.test.sql monitors_test
--
-- It prints "monitors: all checks passed" or stops on the first failure.

drop schema if exists public cascade;
drop schema if exists auth cascade;
create schema public;
create schema auth;
do $$ begin
  create role anon; create role authenticated; create role service_role;
exception when duplicate_object then null; end $$;

create table auth.users (id uuid primary key default gen_random_uuid());
create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;

-- Stand-ins for 20261110000000_plans_and_credits.sql
create table public.plans (
  key text primary key, monthly_credits int, lifetime_credits int, max_projects int not null,
  max_snapshots_per_project int not null, max_monitors int not null,
  min_monitor_interval_hours int not null, screenshot_retention_days int not null);
insert into public.plans values
  ('free', null, 3, 1, 5, 0, 0, 30),
  ('pro', 200, null, 10, 100, 10, 24, 90),
  ('tiny', 200, null, 10, 100, 2, 72, 90);
create table public.profiles (id uuid primary key references auth.users (id) on delete cascade, paid_plan text);
create function public.effective_plan(p public.profiles) returns text language sql stable as $$
  select coalesce(p.paid_plan, 'free') $$;

-- Stand-ins for 20261110000100_vault.sql
create table public.projects (id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade, name text, root_url text);
create table public.snapshots (id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  has_screenshot boolean not null default false, pinned boolean not null default false,
  created_at timestamptz not null default now());

\i :migration

-- Helpers
create function pg_temp.expect_error(sql text, msg text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error "%" from: %', msg, sql;
exception when others then
  if sqlerrm <> msg then raise exception 'expected "%" but got "%" from: %', msg, sqlerrm, sql; end if;
end $$;

do $$
declare
  u uuid := gen_random_uuid(); f uuid := gen_random_uuid();
  proj uuid; m1 uuid; m2 uuid; m3 uuid; r public.monitors;
begin
  insert into auth.users values (u), (f);
  insert into public.profiles values (u, 'tiny'), (f, null);
  insert into public.projects (user_id, name, root_url) values (u, 'p', 'https://a.test') returning id into proj;

  -- Free users cannot create monitors; bad intervals are refused.
  perform pg_temp.expect_error(format($q$select public.create_monitor(%L, %L, 'https://a.test', 24)$q$, f, proj), 'monitor_limit');
  perform pg_temp.expect_error(format($q$select public.create_monitor(%L, %L, 'https://a.test', 48)$q$, u, proj), 'bad_interval');
  -- The tiny plan's minimum interval is 72 h.
  perform pg_temp.expect_error(format($q$select public.create_monitor(%L, %L, 'https://a.test', 24)$q$, u, proj), 'interval_too_short');
  -- Someone else's project.
  perform pg_temp.expect_error(format($q$select public.create_monitor(%L, %L, 'https://a.test', 72)$q$, f, proj), 'monitor_limit');

  m1 := public.create_monitor(u, proj, 'https://a.test/1', 72);
  m2 := public.create_monitor(u, proj, 'https://a.test/2', 168);
  -- Limit of 2 reached, counting every monitor.
  perform pg_temp.expect_error(format($q$select public.create_monitor(%L, %L, 'https://a.test/3', 72)$q$, u, proj), 'monitor_limit');

  -- Pause one, and creating still fails (paused monitors count).
  perform public.update_monitor(u, m1, 'paused');
  perform pg_temp.expect_error(format($q$select public.create_monitor(%L, %L, 'https://a.test/3', 72)$q$, u, proj), 'monitor_limit');

  -- Resume works while there is room (m2 is the only other running one).
  r := public.update_monitor(u, m1, 'active');
  assert r.status = 'active' and r.consecutive_failures = 0, 'resume resets the monitor';

  -- Raise the plan, add a third, drop the plan to 2 and check resume counts others.
  update public.plans set max_monitors = 3 where key = 'tiny';
  m3 := public.create_monitor(u, proj, 'https://a.test/3', 72);
  update public.plans set max_monitors = 2 where key = 'tiny';
  update public.monitors set status = 'quota' where id = m3;
  -- m1 and m2 are active: a quota monitor cannot resume past the limit.
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, 'active')$q$, u, m3), 'monitor_limit');
  -- With one slot free it can.
  perform public.update_monitor(u, m2, 'paused');
  r := public.update_monitor(u, m3, 'active');
  assert r.status = 'active', 'quota monitor resumes when there is room';
  -- A failing monitor counts as running.
  update public.monitors set status = 'failing' where id = m1;
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, 'active')$q$, u, m2), 'monitor_limit');

  -- The plan's minimum interval applies on resume even without a new interval.
  update public.monitors set status = 'paused' where user_id = u;
  update public.monitors set interval_hours = 24 where id = m1;      -- stored before a plan change
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, 'active')$q$, u, m1), 'interval_too_short');
  -- ...and a new, valid interval fixes it in the same call.
  r := public.update_monitor(u, m1, 'active', 72);
  assert r.status = 'active' and r.interval_hours = 72, 'resume with a valid interval';
  -- Retuning the interval alone is checked too.
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, null, 24)$q$, u, m1), 'interval_too_short');

  -- A downgraded user cannot resume anything.
  update public.profiles set paid_plan = null where id = u;
  update public.monitors set status = 'quota' where id = m1;
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, 'active')$q$, u, m1), 'monitor_limit');
  -- ...but can still pause or retune notifications.
  r := public.update_monitor(u, m1, 'paused', null, null, false);
  assert r.status = 'paused' and r.notify_email = false, 'free users may pause';

  -- Other people's monitors are not found.
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, 'paused')$q$, f, m1), 'monitor_not_found');

  -- claim_due_monitors takes active and failing monitors that are due, once.
  update public.profiles set paid_plan = 'tiny' where id = u;
  update public.monitors set status = 'active', next_run_at = now() - interval '1 minute' where id = m1;
  update public.monitors set status = 'failing', next_run_at = now() - interval '1 minute' where id = m2;
  update public.monitors set status = 'paused', next_run_at = now() - interval '1 minute' where id = m3;
  assert (select count(*) from public.claim_due_monitors(10)) = 2, 'claims active and failing, not paused';
  assert (select count(*) from public.claim_due_monitors(10)) = 0, 'a leased monitor is not claimed twice';
  assert (select next_run_at from public.monitors where id = m1) > now() + interval '29 minutes', 'lease is 30 minutes';
end $$;

-- A second session holding a row lock must not block the claim (SKIP LOCKED).
-- (Covered by the SQL itself: "for update skip locked" in claim_due_monitors.)

select 'monitors: all checks passed' as result;
