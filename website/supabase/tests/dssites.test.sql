-- Tests for 20261112000600_dssites.sql against a throwaway Postgres. Applies
-- every migration in order (with a stand-in for Supabase's auth schema) and
-- checks plan caps, roles, versions, the password attempt counter and RLS.
--
--   createdb ds_test
--   cd website && psql -v ON_ERROR_STOP=1 -q -f supabase/tests/dssites.test.sql ds_test
--
-- It prints "dssites: all checks passed" or stops on the first failure.
-- (The agency migration is left out: it does not apply on Postgres 17 and
-- nothing here depends on it.)

drop schema if exists public cascade;
drop schema if exists auth cascade;
create schema public;
create schema auth;
do $$ begin
  create role anon; create role authenticated; create role service_role;
exception when duplicate_object then null; end $$;
grant usage on schema public, auth to anon, authenticated, service_role;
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
\i supabase/migrations/20261111000100_dashboard.sql
\i supabase/migrations/20261111000200_workspaces.sql
\i supabase/migrations/20261111000300_assistant.sql
\i supabase/migrations/20261111000400_integrations.sql
\i supabase/migrations/20261111000600_compete.sql
\i supabase/migrations/20261111000610_extension_keys.sql
\i supabase/migrations/20261111000700_deepcrawl.sql
\i supabase/migrations/20261111000800_timemachine.sql
\i supabase/migrations/20261112000600_dssites.sql

create function pg_temp.expect_error(sql text, msg text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error "%" from: %', msg, sql;
exception when others then
  if sqlerrm <> msg then raise exception 'expected "%" but got "%" from: %', msg, sqlerrm, sql; end if;
end $$;

do $$
declare
  free_u uuid := gen_random_uuid();
  pro_u uuid := gen_random_uuid();
  other_u uuid := gen_random_uuid();
  free_p uuid; p1 uuid; p2 uuid; p3 uuid; p4 uuid; other_p uuid;
  s1 public.dssites; s2 public.dssites; v public.dssite_versions; r jsonb; cnt int;
begin
  insert into auth.users (id) values (free_u), (pro_u), (other_u);
  update public.profiles set subscription_status = 'active', paid_plan = 'pro' where id = pro_u;
  free_p := public.create_project(free_u, 'free site', 'https://free.example/');
  p1 := public.create_project(pro_u, 'one', 'https://one.example/');
  p2 := public.create_project(pro_u, 'two', 'https://two.example/');
  p3 := public.create_project(pro_u, 'three', 'https://three.example/');
  p4 := public.create_project(pro_u, 'four', 'https://four.example/');
  other_p := public.create_project(other_u, 'other', 'https://other.example/');

  -- limits per plan
  assert (select max_sites from public.dssite_limits where plan_key = 'pro') = 3, 'pro gets 3';
  assert (select max_sites from public.dssite_limits where plan_key = 'team') > 3, 'team gets more';
  assert (select max_sites from public.dssite_limits where plan_key = 'agency') > (select max_sites from public.dssite_limits where plan_key = 'team'), 'agency gets most';

  -- free is refused, as is a stranger's project
  perform pg_temp.expect_error(format('select public.create_dssite(%L, %L, ''t'', ''https://free.example/'', ''free.example'', ''d_AAAAAAAAAAAAAAAAAAAAAA'', ''v'')', free_u, free_p), 'pro_only');
  perform pg_temp.expect_error(format('select public.create_dssite(%L, %L, ''t'', ''https://other.example/'', ''other.example'', ''d_BBBBBBBBBBBBBBBBBBBBBB'', ''v'')', pro_u, other_p), 'project_not_found');

  -- pro: three sites, the fourth is refused
  s1 := public.create_dssite(pro_u, p1, 'one', 'https://one.example/', 'one.example', 'd_CCCCCCCCCCCCCCCCCCCCCC', 'v1');
  s2 := public.create_dssite(pro_u, p2, 'two', 'https://two.example/', 'two.example', 'd_DDDDDDDDDDDDDDDDDDDDDD', 'v2');
  perform public.create_dssite(pro_u, p3, 'three', 'https://three.example/', 'three.example', 'd_EEEEEEEEEEEEEEEEEEEEEE', 'v3');
  perform pg_temp.expect_error(format('select public.create_dssite(%L, %L, ''four'', ''https://four.example/'', ''four.example'', ''d_FFFFFFFFFFFFFFFFFFFFFF'', ''v4'')', pro_u, p4), 'site_limit');

  -- re-creating an unpublished site keeps its token and takes a free slot
  update public.dssites set enabled = false where id = s1.id;
  assert (public.create_dssite(pro_u, p1, 'one', 'https://one.example/', 'one.example', 'd_GGGGGGGGGGGGGGGGGGGGGG', 'vx')).token = 'd_CCCCCCCCCCCCCCCCCCCCCC', 'token kept';
  assert (select enabled from public.dssites where id = s1.id), 're-enabled';

  -- the cap counts enabled sites on both paths: unpublish one, fill its slot
  -- with a new site, and turning the old one back on is refused
  update public.dssites set enabled = false where id = s1.id;
  perform public.create_dssite(pro_u, p4, 'four', 'https://four.example/', 'four.example', 'd_FFFFFFFFFFFFFFFFFFFFFF', 'v4');
  perform pg_temp.expect_error(format('select public.create_dssite(%L, %L, ''one'', ''https://one.example/'', ''one.example'', ''d_IIIIIIIIIIIIIIIIIIIIII'', ''vy'')', pro_u, p1), 'site_limit');
  assert not (select enabled from public.dssites where id = s1.id), 'still unpublished';
  update public.dssites set enabled = false where project_id = p4;
  perform public.create_dssite(pro_u, p1, 'one', 'https://one.example/', 'one.example', 'd_IIIIIIIIIIIIIIIIIIIIII', 'vy');
  assert (select enabled from public.dssites where id = s1.id), 'enabled again once a slot is free';
  delete from public.dssites where project_id = p4;

  -- a slug needs proof, listing needs proof
  begin
    update public.dssites set slug = 'one-example' where id = s1.id;
    raise exception 'slug without proof should fail';
  exception when check_violation then null; end;
  begin
    update public.dssites set listed = true, slug = 'one-example' where id = s1.id;
    raise exception 'listing without proof should fail';
  exception when check_violation then null; end;
  update public.dssites set verified_at = now(), verified_via = 'dns' where id = s1.id;
  update public.dssites set listed = true, slug = 'one-example' where id = s1.id;

  -- proof belongs to the host: changing it drops proof, slug and listing
  update public.dssites set host = 'elsewhere.example' where id = s1.id;
  select * into s1 from public.dssites where id = s1.id;
  assert s1.verified_at is null and s1.verified_via is null and s1.slug is null and not s1.listed, 'host change resets proof';
  assert s1.verify_token <> 'v1', 'host change issues a new verify token';
  update public.dssites set host = 'one.example', verified_at = now(), verified_via = 'dns' where id = s1.id;

  -- token and slug shapes are enforced
  begin
    update public.dssites set token = 'u_CCCCCCCCCCCCCCCCCCCCCC' where id = s2.id;
    raise exception 'bad token accepted';
  exception when check_violation then null; end;
  begin
    update public.dssites set slug = 'Bad_Slug' where id = s2.id;
    raise exception 'bad slug accepted';
  exception when check_violation then null; end;

  -- versions: numbered, deduplicated, pruned, pin survives
  v := public.dssite_add_version(s1.id, gen_random_uuid(), 'h1', 'manual', '{"a":1}', null);
  assert v.n = 1, 'first version is 1';
  assert public.dssite_add_version(s1.id, gen_random_uuid(), 'h1', 'manual', '{"a":1}', null) is null, 'same content skipped';
  v := public.dssite_add_version(s1.id, gen_random_uuid(), 'h2', 'monitor', '{"a":2}', '{"headline":"x"}');
  assert v.n = 2 and v.change ->> 'headline' = 'x', 'second version carries the change';
  update public.dssites set pinned_version = 1 where id = s1.id;
  for i in 3..105 loop
    perform public.dssite_add_version(s1.id, gen_random_uuid(), 'h' || i, 'manual', '{"a":3}', null);
  end loop;
  select count(*) into cnt from public.dssite_versions where site_id = s1.id;
  assert cnt <= 101, 'old versions pruned';
  assert exists (select 1 from public.dssite_versions where site_id = s1.id and n = 1), 'pinned version kept';
  assert not exists (select 1 from public.dssite_versions where site_id = s1.id and n = 2), 'unpinned old version pruned';

  -- password attempts: counted first, five then a lock, success resets
  assert public.dssite_unlock_begin(s2.id) ->> 'state' = 'open', 'no password is open';
  update public.dssites set password_hash = 'scrypt$x' where id = s2.id;
  for i in 1..5 loop
    assert public.dssite_unlock_begin(s2.id) ->> 'state' = 'ok', 'attempt allowed';
  end loop;
  assert public.dssite_unlock_begin(s2.id) ->> 'state' = 'locked', 'sixth attempt locked';
  assert public.dssite_unlock_begin(s2.id) ->> 'state' = 'locked', 'stays locked';
  update public.dssites set locked_until = now() - interval '1 minute', fail_window_start = now() - interval '20 minutes' where id = s2.id;
  assert public.dssite_unlock_begin(s2.id) ->> 'state' = 'ok', 'lock expires';
  perform public.dssite_unlock_success(s2.id);
  assert (select fail_count from public.dssites where id = s2.id) = 0, 'success resets';
  update public.dssites set enabled = false where id = s2.id;
  assert public.dssite_unlock_begin(s2.id) ->> 'state' = 'missing', 'disabled site is missing';

  -- RLS: a member reads, a stranger does not, nobody reads the hash
  set local role authenticated;
  perform set_config('request.jwt.claim.sub', pro_u::text, true);
  assert (select count(*) from public.dssites) = 3, 'owner sees own sites';
  assert (select count(*) from public.dssite_versions) > 0, 'owner sees versions';
  perform set_config('request.jwt.claim.sub', other_u::text, true);
  assert (select count(*) from public.dssites) = 0, 'stranger sees none';
  assert (select count(*) from public.dssite_versions) = 0, 'stranger sees no versions';
  begin
    perform password_hash from public.dssites;
    raise exception 'password hash readable';
  exception when insufficient_privilege then null; end;
  begin
    perform public.create_dssite(other_u, other_p, 't', 'u', 'h', 'd_HHHHHHHHHHHHHHHHHHHHHH', 'v');
    raise exception 'browser can call create_dssite';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;

\echo dssites: all checks passed
