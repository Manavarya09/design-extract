-- Tests for 20261111000200_workspaces.sql against a throwaway Postgres.
-- It applies every real migration in order (with a small stand-in for
-- Supabase's auth schema), seeds data the way the old per-user code did, then
-- applies the workspace migration over it and checks the backfill, the role
-- rules, seat limits, pooled credits, baselines, comments and RLS.
--
--   createdb ws_test
--   cd website && psql -v ON_ERROR_STOP=1 -q -f supabase/tests/workspaces.test.sql ws_test
--
-- It prints "workspaces: all checks passed" or stops on the first failure.

drop schema if exists public cascade;
drop schema if exists auth cascade;
create schema public;
create schema auth;
do $$ begin
  create role anon; create role authenticated; create role service_role;
exception when duplicate_object then null; end $$;
grant usage on schema public, auth to anon, authenticated, service_role;
-- What Supabase does for new tables: everything granted, RLS decides.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;

create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;

\i supabase/migrations/20261103000000_accounts_and_billing.sql
\i supabase/migrations/20261110000000_plans_and_credits.sql
\i supabase/migrations/20261110000100_vault.sql
\i supabase/migrations/20261110000200_monitors.sql
\i supabase/migrations/20261110000300_public_changelog.sql
\i supabase/migrations/20261110000400_context.sql

-- Legacy data, written by the pre-workspace code paths.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'pro@x.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'free@x.test');
update public.profiles set subscription_status = 'active', paid_plan = 'pro'
  where id = '00000000-0000-0000-0000-0000000000a1';
select public.create_project('00000000-0000-0000-0000-0000000000a1', 'legacy', 'https://legacy.test') as legacy_project \gset
select public.save_snapshot('00000000-0000-0000-0000-0000000000a1', :'legacy_project', 'https://legacy.test/', 'manual', 'v', '{"k":1}', 'h1', null) as legacy_snap \gset
select public.create_monitor('00000000-0000-0000-0000-0000000000a1', :'legacy_project', 'https://legacy.test/', 24) as legacy_monitor \gset
update public.monitors set last_snapshot_id = :'legacy_snap' where id = :'legacy_monitor';
select (public.claim_credits('00000000-0000-0000-0000-0000000000a1', 'extract', 'https://legacy.test', 3, 'web')->>'run_id')::bigint as legacy_run \gset

\i supabase/migrations/20261111000200_workspaces.sql

create function pg_temp.expect_error(sql text, msg text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error "%" from: %', msg, sql;
exception when others then
  if sqlerrm <> msg then raise exception 'expected "%" but got "%" from: %', msg, sqlerrm, sql; end if;
end $$;

-- ---- backfill ----
do $$
declare
  pro uuid := '00000000-0000-0000-0000-0000000000a1';
  free uuid := '00000000-0000-0000-0000-0000000000a2';
  ws uuid; n int; bl boolean;
begin
  select id into ws from public.workspaces where owner_id = pro and kind = 'personal';
  assert ws is not null, 'existing user got a personal workspace';
  assert (select count(*) from public.workspaces where owner_id = free) = 1, 'second user too';
  assert (select role from public.workspace_members where workspace_id = ws and user_id = pro) = 'owner', 'owner membership';
  assert (select workspace_id from public.projects where name = 'legacy') = ws, 'project migrated';
  assert (select workspace_id from public.snapshots limit 1) = ws, 'snapshot migrated';
  assert (select workspace_id from public.monitors limit 1) = ws, 'monitor migrated';
  select is_baseline into bl from public.snapshots limit 1;
  assert bl, 'existing monitor reference became the baseline';
  assert (select workspace_id from public.runs limit 1) is null, 'personal runs stay personal';

  -- A new sign-up gets a personal workspace from the trigger.
  insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a3', 'new@x.test');
  assert (select count(*) from public.workspaces where owner_id = '00000000-0000-0000-0000-0000000000a3') = 1, 'trigger';

  -- The old call shapes still work.
  perform public.create_project(pro, 'second', 'https://two.test');
  assert (select count(*) from public.projects where workspace_id = ws) = 2, 'old create_project lands in personal workspace';
  assert (public.vault_limits(pro)->>'projects')::int = 2, 'vault_limits old shape';
  assert (select monitors from public.monitor_limits(pro)) = 1, 'monitor_limits old shape';
  -- Personal credits: Pro, 3 used already.
  assert (public.claim_credits(pro, 'extract', 'https://x.test')->>'used')::int = 4, 'personal credits';
  assert (select credits_used from public.credit_status where user_id = pro) = 4, 'credit_status';
  -- Same project name, other workspace is fine; same workspace is not.
  perform pg_temp.expect_error(format($q$select public.create_project(%L, 'LEGACY', 'https://x.test')$q$, pro), 'duplicate key value violates unique constraint "projects_user_name"');
  -- Free users still cannot monitor.
  assert (select max_monitors from public.monitor_limits(free)) = 0, 'free monitors';
end $$;

-- ---- a team: roles, invites, seats ----
do $$
declare
  owner_ uuid := '00000000-0000-0000-0000-0000000000b1';
  admin_ uuid := '00000000-0000-0000-0000-0000000000b2';
  editor_ uuid := '00000000-0000-0000-0000-0000000000b3';
  viewer_ uuid := '00000000-0000-0000-0000-0000000000b4';
  stranger uuid := '00000000-0000-0000-0000-0000000000b5';
  ws uuid; inv public.workspace_invites; r jsonb; i int; extra uuid;
  h text := repeat('a', 64);
begin
  insert into auth.users (id, email) values
    (owner_, 'owner@t.test'), (admin_, 'admin@t.test'), (editor_, 'editor@t.test'),
    (viewer_, 'viewer@t.test'), (stranger, 'stranger@t.test');
  ws := public.create_team_workspace(owner_, '  Studio  ');
  assert (select name from public.workspaces where id = ws) = 'Studio', 'name trimmed';
  assert public.workspace_plan_key(ws) = 'free', 'unpaid team has free limits';

  -- One seat until the team is paid for.
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'a@t.test', 'editor', %L, now() + interval '7 days')$q$, owner_, ws, h), 'seat_limit');
  update public.workspaces set subscription_status = 'active', paid_plan = 'team', billing_interval = 'month',
    current_period_end = now() + interval '30 days', dodo_customer_id = 'cus_1' where id = ws;
  assert public.workspace_plan_key(ws) = 'team', 'paid team';

  -- Invite rules: personal workspace, non-members, roles.
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, public.ensure_personal_workspace(%L), 'a@t.test', 'viewer', %L, now() + interval '7 days')$q$, owner_, owner_, h), 'personal_workspace');
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'a@t.test', 'viewer', %L, now() + interval '7 days')$q$, stranger, ws, h), 'workspace_not_found');
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'a@t.test', 'owner', %L, now() + interval '7 days')$q$, owner_, ws, h), 'bad_role');

  -- Accept: wrong email, expired, then good.
  inv := public.create_invite(owner_, ws, ' Admin@T.test ', 'admin', repeat('1', 64), now() + interval '7 days');
  assert inv.email = 'admin@t.test', 'email normalised';
  perform pg_temp.expect_error(format($q$select public.accept_invite(%L, 'someone@else.test', %L)$q$, admin_, repeat('1', 64)), 'email_mismatch');
  perform pg_temp.expect_error(format($q$select public.accept_invite(%L, 'admin@t.test', %L)$q$, admin_, repeat('9', 64)), 'invite_invalid');
  r := public.accept_invite(admin_, 'ADMIN@t.test', repeat('1', 64));
  assert r->>'role' = 'admin', 'accepted as admin';
  perform pg_temp.expect_error(format($q$select public.accept_invite(%L, 'admin@t.test', %L)$q$, admin_, repeat('1', 64)), 'invite_invalid');
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'admin@t.test', 'viewer', %L, now() + interval '7 days')$q$, owner_, ws, repeat('2', 64)), 'already_member');

  inv := public.create_invite(owner_, ws, 'old@t.test', 'viewer', repeat('3', 64), now() - interval '1 day');
  perform pg_temp.expect_error(format($q$select public.accept_invite(%L, 'old@t.test', %L)$q$, stranger, repeat('3', 64)), 'invite_expired');

  inv := public.create_invite(admin_, ws, 'editor@t.test', 'editor', repeat('4', 64), now() + interval '7 days');
  perform public.accept_invite(editor_, 'editor@t.test', repeat('4', 64));
  -- An admin cannot invite an admin, an editor cannot invite anyone.
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'x@t.test', 'admin', %L, now() + interval '7 days')$q$, admin_, ws, repeat('5', 64)), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'x@t.test', 'viewer', %L, now() + interval '7 days')$q$, editor_, ws, repeat('5', 64)), 'forbidden');
  inv := public.create_invite(owner_, ws, 'viewer@t.test', 'viewer', repeat('6', 64), now() + interval '7 days');
  perform public.accept_invite(viewer_, 'viewer@t.test', repeat('6', 64));
  assert (select count(*) from public.workspace_members where workspace_id = ws) = 4, 'four members';

  -- Seats: 5 on Team. Pending invites hold a seat; a re-invite replaces, not adds.
  inv := public.create_invite(owner_, ws, 'p1@t.test', 'viewer', repeat('7', 64), now() + interval '7 days');
  assert public.workspace_seats_used(ws) = 5, 'invite holds a seat';
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'p2@t.test', 'viewer', %L, now() + interval '7 days')$q$, owner_, ws, repeat('8', 64)), 'seat_limit');
  inv := public.create_invite(owner_, ws, 'p1@t.test', 'viewer', repeat('b', 64), now() + interval '7 days');
  assert public.workspace_seats_used(ws) = 5, 're-invite replaces the old one';
  assert (select count(*) from public.workspace_invites where email = 'p1@t.test' and revoked_at is null) = 1, 'one open invite';
  perform pg_temp.expect_error(format($q$select public.accept_invite(%L, 'p1@t.test', %L)$q$, stranger, repeat('7', 64)), 'invite_invalid');
  assert public.revoke_invite(owner_, inv.id), 'revoked';
  assert public.workspace_seats_used(ws) = 4, 'revoking frees the seat';
  assert not public.revoke_invite(editor_, inv.id), 'already revoked is a no-op';
end $$;

-- ---- role changes, removal, ownership ----
do $$
declare
  owner_ uuid := '00000000-0000-0000-0000-0000000000b1';
  admin_ uuid := '00000000-0000-0000-0000-0000000000b2';
  editor_ uuid := '00000000-0000-0000-0000-0000000000b3';
  viewer_ uuid := '00000000-0000-0000-0000-0000000000b4';
  stranger uuid := '00000000-0000-0000-0000-0000000000b5';
  ws uuid := (select id from public.workspaces where name = 'Studio');
begin
  perform pg_temp.expect_error(format($q$select public.change_member_role(%L, %L, %L, 'admin')$q$, admin_, ws, editor_), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.change_member_role(%L, %L, %L, 'viewer')$q$, editor_, ws, viewer_), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.change_member_role(%L, %L, %L, 'viewer')$q$, admin_, ws, owner_), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.change_member_role(%L, %L, %L, 'viewer')$q$, owner_, ws, owner_), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.change_member_role(%L, %L, %L, 'owner')$q$, admin_, ws, editor_), 'forbidden');
  perform public.change_member_role(admin_, ws, viewer_, 'editor');
  perform public.change_member_role(admin_, ws, viewer_, 'viewer');
  assert public.member_role(ws, viewer_) = 'viewer', 'admin can set editor and viewer';
  perform pg_temp.expect_error(format($q$select public.remove_member(%L, %L, %L)$q$, owner_, ws, owner_), 'owner_cannot_leave');
  perform pg_temp.expect_error(format($q$select public.remove_member(%L, %L, %L)$q$, admin_, ws, owner_), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.remove_member(%L, %L, %L)$q$, editor_, ws, viewer_), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.remove_member(%L, %L, %L)$q$, stranger, ws, viewer_), 'workspace_not_found');
  perform public.remove_member(viewer_, ws, viewer_);   -- leave
  assert public.member_role(ws, viewer_) is null, 'left';
  perform pg_temp.expect_error(format($q$select public.delete_workspace(%L, %L)$q$, owner_, ws), 'subscription_active');
end $$;

-- ---- projects, snapshots, pooled credits ----
do $$
declare
  owner_ uuid := '00000000-0000-0000-0000-0000000000b1';
  admin_ uuid := '00000000-0000-0000-0000-0000000000b2';
  editor_ uuid := '00000000-0000-0000-0000-0000000000b3';
  viewer_ uuid := '00000000-0000-0000-0000-0000000000b4';
  stranger uuid := '00000000-0000-0000-0000-0000000000b5';
  ws uuid := (select id from public.workspaces where name = 'Studio');
  proj uuid; snap uuid; snap2 uuid; mon uuid; c jsonb;
begin
  perform public.create_invite(owner_, ws, 'viewer@t.test', 'viewer', repeat('c', 64), now() + interval '7 days');
  perform public.accept_invite(viewer_, 'viewer@t.test', repeat('c', 64));

  perform pg_temp.expect_error(format($q$select public.create_project(%L, 'x', 'https://x.test', %L)$q$, viewer_, ws), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.create_project(%L, 'x', 'https://x.test', %L)$q$, stranger, ws), 'project_not_found');
  proj := public.create_project(editor_, 'Site', 'https://site.test', ws);
  assert (select workspace_id from public.projects where id = proj) = ws, 'project in team';
  perform pg_temp.expect_error(format($q$select public.create_project(%L, 'site', 'https://x.test', %L)$q$, admin_, ws), 'duplicate key value violates unique constraint "projects_user_name"');
  assert (public.vault_limits(editor_, ws)->>'max_projects')::int = 50, 'team project limit';

  snap := public.save_snapshot(admin_, proj, 'https://site.test/', 'manual', 'v', '{"a":1}', 'h1', null);
  perform pg_temp.expect_error(format($q$select public.save_snapshot(%L, %L, 'https://site.test/', 'manual', 'v', '{"a":2}', 'h2', null)$q$, viewer_, proj), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.save_snapshot(%L, %L, 'https://site.test/', 'manual', 'v', '{"a":2}', 'h2', null)$q$, stranger, proj), 'project_not_found');
  snap2 := public.save_snapshot(editor_, proj, 'https://site.test/', 'manual', 'v', '{"a":2}', 'h2', null);

  perform pg_temp.expect_error(format($q$select public.create_monitor(%L, %L, 'https://site.test/', 24)$q$, viewer_, proj), 'forbidden');
  mon := public.create_monitor(editor_, proj, 'https://site.test/', 24);
  assert (select max_monitors from public.monitor_limits(editor_, ws)) = 25, 'team monitors';
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, 'paused')$q$, viewer_, mon), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.update_monitor(%L, %L, 'paused')$q$, stranger, mon), 'monitor_not_found');
  perform public.update_monitor(editor_, mon, 'paused');
  perform public.update_monitor(null, mon, 'active');

  -- Baseline and rollback.
  update public.monitors set last_snapshot_id = snap2 where id = mon;
  assert (select is_baseline from public.snapshots where id = snap2), 'worker move shows as baseline';
  assert not (select is_baseline from public.snapshots where id = snap), 'only one baseline';
  perform pg_temp.expect_error(format($q$select public.set_baseline(%L, %L)$q$, viewer_, snap), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.set_baseline(%L, %L)$q$, stranger, snap), 'snapshot_not_found');
  c := public.set_baseline(editor_, snap);
  assert (c->>'monitors_updated')::int = 1, 'monitor repointed';
  assert (select last_snapshot_id from public.monitors where id = mon) = snap, 'monitor diffs against baseline';
  assert (select is_baseline from public.snapshots where id = snap) and not (select is_baseline from public.snapshots where id = snap2), 'flag moved';

  -- A baseline is never rotated out.
  update public.plans set max_snapshots_per_project = 2 where key = 'team';
  perform public.save_snapshot(editor_, proj, 'https://site.test/', 'manual', 'v', '{"a":3}', 'h3', null);
  assert exists (select 1 from public.snapshots where id = snap), 'baseline kept';
  assert not exists (select 1 from public.snapshots where id = snap2), 'oldest non-baseline evicted';
  update public.plans set max_snapshots_per_project = 200 where key = 'team';

  -- Pooled credits.
  c := public.claim_credits(editor_, 'extract', 'https://site.test', 400, 'web', ws);
  assert c->>'billed' = 'paid' and (c->>'used')::int = 400, 'editor spends the pool';
  c := public.claim_credits(admin_, 'extract', 'https://site.test', 500, 'web', ws);
  assert (c->>'used')::int = 900, 'admin draws on the same pool';
  assert public.claim_credits(viewer_, 'extract', 'https://site.test', 1, 'web', ws)->>'billed' = 'forbidden', 'viewer cannot spend';
  assert public.claim_credits(stranger, 'extract', 'https://site.test', 1, 'web', ws)->>'billed' = 'forbidden', 'stranger cannot spend';
  assert public.claim_credits(editor_, 'extract', 'https://site.test', 101, 'web', ws)->>'billed' = 'quota', 'pool is shared and capped';
  assert public.claim_credits(null, 'extract', 'https://site.test', 100, 'monitor', null, mon)->>'billed' = 'paid', 'monitors spend without a person';
  assert (public.workspace_overview(owner_, ws)->'limits'->>'credits_used')::int = 1000, 'overview shows the pool';
  assert (select credits_used from public.credit_status where user_id = editor_) = 0, 'personal credits untouched';

  -- A lapsed team falls back to Free limits.
  update public.workspaces set subscription_status = 'expired', current_period_end = now() - interval '1 day' where id = ws;
  assert public.claim_credits(editor_, 'extract', 'https://site.test', 1, 'web', ws)->>'billed' = 'denied', 'lapsed team denied';
  assert public.workspace_plan_key(ws) = 'free', 'lapsed plan';
  perform pg_temp.expect_error(format($q$select public.create_invite(%L, %L, 'z@t.test', 'viewer', %L, now() + interval '7 days')$q$, owner_, ws, repeat('d', 64)), 'seat_limit');
  update public.workspaces set subscription_status = 'active', paid_plan = 'agency', current_period_end = now() + interval '30 days' where id = ws;
  assert (public.workspace_overview(owner_, ws)->>'seats')::int = 15, 'agency seats';
  assert (public.workspace_overview(owner_, ws)->'limits'->>'credits')::int = 3500, 'agency credits';
  update public.workspaces set paid_plan = 'team' where id = ws;
end $$;

-- ---- limits need membership; monitor charges are resolved in SQL; stale access is pruned ----
do $$
declare
  owner_ uuid := '00000000-0000-0000-0000-0000000000b1';
  admin_ uuid := '00000000-0000-0000-0000-0000000000b2';
  editor_ uuid := '00000000-0000-0000-0000-0000000000b3';
  stranger uuid := '00000000-0000-0000-0000-0000000000b5';
  c1 uuid := '00000000-0000-0000-0000-0000000000c1';
  c2 uuid := '00000000-0000-0000-0000-0000000000c2';
  pro uuid := '00000000-0000-0000-0000-0000000000a1';
  ws uuid := (select id from public.workspaces where name = 'Studio');
  proj uuid := (select id from public.projects where name = 'Site');
  tmon uuid := (select id from public.monitors where workspace_id = (select id from public.workspaces where name = 'Studio') limit 1);
  pmon uuid := (select id from public.monitors where project_id = (select id from public.projects where name = 'legacy'));
  snap uuid := (select id from public.snapshots where project_id = (select id from public.projects where name = 'Site') limit 1);
  pws uuid := public.ensure_personal_workspace('00000000-0000-0000-0000-0000000000a1');
  c jsonb; before_ int; inv public.workspace_invites;
begin
  -- (2) a workspace you are not in is not found, by limits as by create_project.
  perform pg_temp.expect_error(format($q$select public.vault_limits(%L, %L)$q$, stranger, ws), 'workspace_not_found');
  perform pg_temp.expect_error(format($q$select * from public.monitor_limits(%L, %L)$q$, stranger, ws), 'workspace_not_found');
  perform pg_temp.expect_error(format($q$select public.vault_limits(%L, %L)$q$, pro, ws), 'workspace_not_found');
  assert (public.vault_limits(pro, pws)->>'max_projects')::int = 10, 'own workspace still fine';

  -- (3) a monitor run is billed to its monitor's workspace, whoever is named.
  select credits_used into before_ from public.credit_status where user_id = pro;
  update public.workspaces set paid_plan = 'agency' where id = ws;   -- room in the pool
  c := public.claim_credits(pro, 'extract', 'https://site.test', 1, 'monitor', null, tmon);
  assert c->>'billed' = 'paid', 'team monitor billed';
  assert (select workspace_id from public.runs where id = (c->>'run_id')::bigint) = ws, 'to the team pool';
  assert (select credits_used from public.credit_status where user_id = pro) = before_, 'not to the named user';
  assert public.claim_credits(pro, 'extract', 'https://site.test', 1, 'monitor', null, null)->>'billed' = 'forbidden', 'no monitor id';
  assert public.claim_credits(pro, 'extract', 'https://site.test', 1, 'monitor', null, gen_random_uuid())->>'billed' = 'forbidden', 'unknown monitor';
  assert public.claim_credits(pro, 'extract', 'https://site.test', 1, 'monitor', pws, tmon)->>'billed' = 'forbidden', 'workspace must match the monitor';
  assert public.claim_credits(pro, 'extract', 'https://site.test', 1, 'web', null, tmon)->>'billed' = 'forbidden', 'web runs cannot name a monitor';
  -- A personal monitor is billed to its own account even if someone else is named.
  c := public.claim_credits(editor_, 'extract', 'https://legacy.test', 1, 'monitor', null, pmon);
  assert c->>'billed' = 'paid', 'personal monitor billed';
  assert (select user_id from public.runs where id = (c->>'run_id')::bigint) = pro, 'to the monitor owner';
  assert (select credits_used from public.credit_status where user_id = editor_) = 0, 'not to the named user';

  -- (1) demotion and removal take back what the person made.
  insert into auth.users (id, email) values (c1, 'c1@t.test'), (c2, 'c2@t.test');
  perform public.create_invite(owner_, ws, 'c1@t.test', 'admin', repeat('e', 64), now() + interval '7 days');
  perform public.accept_invite(c1, 'c1@t.test', repeat('e', 64));
  perform public.create_invite(owner_, ws, 'c2@t.test', 'admin', repeat('f', 64), now() + interval '7 days');
  perform public.accept_invite(c2, 'c2@t.test', repeat('f', 64));
  -- Each makes an invite, a share and a context key.
  perform public.create_invite(c1, ws, 'd1@t.test', 'viewer', repeat('1', 63) || 'a', now() + interval '7 days');
  insert into public.shares (token, user_id, kind, a) values ('c1share', c1, 'snapshot', snap);
  perform public.create_context_key(c1, proj, 'c1 key', repeat('1', 63) || 'b', 'dl_c1', null);
  perform public.create_invite(c2, ws, 'd2@t.test', 'viewer', repeat('2', 63) || 'a', now() + interval '7 days');
  insert into public.shares (token, user_id, kind, a) values ('c2share', c2, 'snapshot', snap);
  perform public.create_context_key(c2, proj, 'c2 key', repeat('2', 63) || 'b', 'dl_c2', null);

  -- Admin to editor: invites and keys go, the editor keeps their share links.
  perform public.change_member_role(owner_, ws, c1, 'editor');
  assert (select revoked_at from public.workspace_invites where email = 'd1@t.test') is not null, 'invite revoked on demotion';
  assert (select revoked_at from public.context_keys where label = 'c1 key') is not null, 'key revoked on demotion';
  assert exists (select 1 from public.shares where token = 'c1share'), 'editor keeps shares';
  -- Editor to viewer: shares go too.
  perform public.change_member_role(owner_, ws, c1, 'viewer');
  assert not exists (select 1 from public.shares where token = 'c1share'), 'share deleted on demotion to viewer';
  -- A change that keeps admin rights takes nothing back (hand-over demotes owner to admin).
  assert (select revoked_at from public.workspace_invites where email = 'd2@t.test') is null, 'other people untouched';

  -- Removal takes everything.
  perform public.remove_member(owner_, ws, c2);
  assert (select revoked_at from public.workspace_invites where email = 'd2@t.test') is not null, 'invite revoked on removal';
  assert (select revoked_at from public.context_keys where label = 'c2 key') is not null, 'key revoked on removal';
  assert not exists (select 1 from public.shares where token = 'c2share'), 'share deleted on removal';

  -- accept_invite also checks the inviter still has the right: here the inviter's
  -- role is lowered behind the functions' back.
  inv := public.create_invite(owner_, ws, 'e@t.test', 'editor', repeat('3', 63) || 'a', now() + interval '7 days');
  perform public.create_invite(admin_, ws, 'g@t.test', 'viewer', repeat('4', 63) || 'a', now() + interval '7 days');
  update public.workspace_members set role = 'editor' where workspace_id = ws and user_id = admin_;
  perform pg_temp.expect_error(format($q$select public.accept_invite(%L, 'g@t.test', %L)$q$, stranger, repeat('4', 63) || 'a'), 'invite_invalid');
  update public.workspace_members set role = 'admin' where workspace_id = ws and user_id = admin_;
  -- An inviter who has left cannot have their invite accepted either.
  update public.workspace_invites set invited_by = null where email = 'e@t.test';
  perform pg_temp.expect_error(format($q$select public.accept_invite(%L, 'e@t.test', %L)$q$, stranger, repeat('3', 63) || 'a'), 'invite_invalid');

  -- Tidy for the checks below: back to the Team plan, pending invites gone, c1 out.
  update public.workspaces set paid_plan = 'team' where id = ws;
  update public.workspace_invites set revoked_at = now() where workspace_id = ws and accepted_at is null and revoked_at is null;
  perform public.remove_member(owner_, ws, c1);
  delete from auth.users where id in (c1, c2);
end $$;

-- ---- comments ----
do $$
declare
  owner_ uuid := '00000000-0000-0000-0000-0000000000b1';
  admin_ uuid := '00000000-0000-0000-0000-0000000000b2';
  editor_ uuid := '00000000-0000-0000-0000-0000000000b3';
  viewer_ uuid := '00000000-0000-0000-0000-0000000000b4';
  stranger uuid := '00000000-0000-0000-0000-0000000000b5';
  snap uuid := (select id from public.snapshots where is_baseline and workspace_id = (select id from public.workspaces where name = 'Studio') limit 1);
  c public.comments; r public.comments;
begin
  c := public.add_comment(editor_, snap, 'token', 'colors.role.primary', ' Is this accessible? @admin ', null, array[admin_, stranger, admin_]);
  assert c.body = 'Is this accessible? @admin', 'trimmed';
  assert c.mentions = array[admin_], 'non-members cannot be mentioned';
  assert c.target_kind = 'token' and c.target_key = 'colors.role.primary', 'token target';
  perform pg_temp.expect_error(format($q$select public.add_comment(%L, %L, 'snapshot', null, 'hi')$q$, viewer_, snap), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.add_comment(%L, %L, 'snapshot', null, 'hi')$q$, stranger, snap), 'snapshot_not_found');
  perform pg_temp.expect_error(format($q$select public.add_comment(%L, %L, 'token', null, 'hi')$q$, editor_, snap), 'new row for relation "comments" violates check constraint "comments_target_key"');
  r := public.add_comment(admin_, snap, 'snapshot', null, 'Reply', c.id);
  assert r.target_key = 'colors.role.primary' and r.parent_id = c.id, 'reply inherits target';
  r := public.add_comment(owner_, snap, 'snapshot', null, 'Reply to reply', r.id);
  assert r.parent_id = c.id, 'threads stay one level deep';
  perform pg_temp.expect_error(format($q$select public.edit_comment(%L, %L, 'hacked')$q$, admin_, c.id), 'forbidden');
  perform public.edit_comment(editor_, c.id, 'Edited');
  assert (select edited_at from public.comments where id = c.id) is not null, 'edited';
  perform public.resolve_comment(admin_, r.id, true);
  assert (select resolved_at from public.comments where id = c.id) is not null, 'resolving a reply resolves the thread';
  perform pg_temp.expect_error(format($q$select public.resolve_comment(%L, %L, false)$q$, viewer_, c.id), 'forbidden');
  perform pg_temp.expect_error(format($q$select public.delete_comment(%L, %L)$q$, viewer_, c.id), 'forbidden');
  perform public.delete_comment(admin_, c.id);
  assert (select count(*) from public.comments) = 0, 'thread removed with its parent';
end $$;

-- ---- RLS: what each role sees ----
do $$
declare
  proj uuid := (select id from public.projects where name = 'Site');
  snap uuid := (select id from public.snapshots where project_id = (select id from public.projects where name = 'Site') limit 1);
  editor_ uuid := '00000000-0000-0000-0000-0000000000b3';
begin
  perform public.add_comment(editor_, snap, 'snapshot', null, 'visible to members');
  insert into public.shares (token, user_id, kind, a) values ('t', editor_, 'snapshot', snap);
  insert into public.public_logs (user_id, project_id, token, title, site_url, host, verify_token)
    values (editor_, proj, 'u_' || repeat('a', 22), 'T', 'https://site.test', 'site.test', 'v');
end $$;

select set_config('t.ws', (select id::text from public.workspaces where name = 'Studio'), false);
set role authenticated;
do $$
declare
  ws uuid := current_setting('t.ws')::uuid;
  n int;
begin
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b4', false);
  assert (select count(*) from public.projects where workspace_id = ws) = 1, 'viewer sees projects';
  assert (select count(*) from public.snapshots where workspace_id = ws) >= 1, 'viewer sees snapshots';
  assert (select count(*) from public.monitors where workspace_id = ws) = 1, 'viewer sees monitors';
  assert (select count(*) from public.public_logs where workspace_id = ws) = 1, 'viewer sees logs';
  assert (select count(*) from public.comments where workspace_id = ws) = 1, 'viewer sees comments';
  assert (select count(*) from public.workspace_members where workspace_id = ws) >= 4, 'viewer sees members';
  assert (select count(*) from public.shares) = 0, 'viewer does not see shares';
  assert (select count(*) from public.workspace_invites) = 0, 'viewer does not see invites';
  assert (select count(*) from public.runs) = 0, 'viewer does not see the workspace runs';
  begin
    perform dodo_customer_id from public.workspaces;
    raise exception 'column grant missing';
  exception when insufficient_privilege then null; end;
  update public.projects set name = 'hacked';
  get diagnostics n = row_count;
  assert n = 0, 'no update policy';

  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b3', false);
  assert (select count(*) from public.shares) = 1, 'editor sees shares';
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', false);
  assert (select count(*) from public.runs where workspace_id = ws) >= 1, 'admin sees workspace runs';

  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b5', false);
  assert (select count(*) from public.projects where workspace_id = ws) = 0, 'stranger sees no projects';
  assert (select count(*) from public.snapshots where workspace_id = ws) = 0, 'stranger sees no snapshots';
  assert (select count(*) from public.comments) = 0, 'stranger sees no comments';
  assert (select count(*) from public.workspaces where id = ws) = 0, 'stranger does not see the workspace';
  assert (select count(*) from public.monitor_checks) = 0, 'stranger sees no checks';

  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
  assert (select count(*) from public.projects where user_id = '00000000-0000-0000-0000-0000000000a1') = 2, 'owner still sees own projects';
  assert (select count(*) from public.snapshots where user_id = '00000000-0000-0000-0000-0000000000a1') = 1, 'and snapshots';
  assert (select count(*) from public.runs where user_id = '00000000-0000-0000-0000-0000000000a1') >= 1, 'and runs';
  begin
    perform public.member_role(ws, '00000000-0000-0000-0000-0000000000b1');
    raise exception 'member_role should be service-only';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- ---- ownership transfer, deleting a person, deleting a workspace ----
do $$
declare
  owner_ uuid := '00000000-0000-0000-0000-0000000000b1';
  admin_ uuid := '00000000-0000-0000-0000-0000000000b2';
  editor_ uuid := '00000000-0000-0000-0000-0000000000b3';
  ws uuid := (select id from public.workspaces where name = 'Studio');
  proj uuid := (select id from public.projects where name = 'Site');
begin
  perform public.change_member_role(owner_, ws, admin_, 'owner');
  assert public.member_role(ws, admin_) = 'owner' and public.member_role(ws, owner_) = 'admin', 'handed over';
  assert (select owner_id from public.workspaces where id = ws) = admin_, 'owner_id follows';
  perform pg_temp.expect_error(format($q$select public.delete_workspace(%L, %L)$q$, owner_, ws), 'forbidden');

  delete from auth.users where id = editor_;
  assert exists (select 1 from public.projects where id = proj and user_id is null), 'project survives its author';
  assert (select count(*) from public.snapshots where project_id = proj) >= 1, 'snapshots survive';

  update public.workspaces set subscription_status = 'cancelled', current_period_end = now() - interval '1 day' where id = ws;
  perform public.delete_workspace(admin_, ws);
  assert not exists (select 1 from public.projects where id = proj), 'workspace delete cascades';
  assert (select count(*) from public.workspaces where kind = 'team') = 0, 'gone';

  delete from auth.users where id = '00000000-0000-0000-0000-0000000000a1';
  assert not exists (select 1 from public.projects where name = 'legacy'), 'personal data goes with its owner';
end $$;

select 'workspaces: all checks passed' as result;
