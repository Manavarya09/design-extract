-- Tests for the Competitor Watch migration (20261111000600_compete.sql).
--
-- Runs against a throwaway Postgres that already has every migration applied
-- in order (with auth.users, auth.uid() and the anon/authenticated/service_role
-- roles stubbed, since Supabase provides those):
--
--   createdb compete_test
--   psql -q -f stubs.sql compete_test            # auth schema, roles
--   for f in website/supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -q -f $f compete_test; done
--   psql -v ON_ERROR_STOP=1 -q -f website/supabase/tests/compete.test.sql compete_test
--
-- It prints "compete: all checks passed" or stops on the first failure.

create function pg_temp.expect_error(sql text, msg text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error "%" from: %', msg, sql;
exception when others then
  if sqlerrm <> msg then raise exception 'expected "%" but got "%" from: %', msg, sqlerrm, sql; end if;
end $$;

do $$
declare
  pro uuid := gen_random_uuid(); free uuid := gen_random_uuid(); other uuid := gen_random_uuid();
  g uuid; g2 uuid; extra uuid; s uuid; sites jsonb; n int; mon public.monitors;
  six jsonb;
begin
  insert into auth.users (id) values (pro), (free), (other);
  insert into public.profiles (id) values (pro), (free), (other) on conflict (id) do nothing;
  update public.profiles set subscription_status = 'active', paid_plan = 'pro', current_period_end = now() + interval '30 days'
    where id in (pro, other);

  sites := '[{"url":"https://mine.test/","role":"mine"},{"url":"https://a.test/","role":"competitor"},{"url":"https://b.test/","role":"competitor"}]';

  -- Free accounts cannot watch (monitors are Pro), and nothing is left behind.
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'Mine', %L::jsonb)$q$, free, sites), 'monitor_limit');
  assert (select count(*) from public.projects where user_id = free) = 0, 'a refused group leaves no project';

  -- Input checks.
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, '  ', %L::jsonb)$q$, pro, sites), 'bad_name');
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'X', '[{"url":"https://a.test/","role":"mine"}]')$q$, pro), 'bad_sites');
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'X', '[{"url":"https://a.test/","role":"competitor"},{"url":"https://b.test/","role":"competitor"}]')$q$, pro), 'bad_sites');
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'X', '[{"url":"https://a.test/","role":"mine"},{"url":"https://a.test/","role":"competitor"}]')$q$, pro), 'bad_sites');
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'X', '[{"url":"https://a.test/","role":"mine"},{"url":"https://b.test/","role":"boss"}]')$q$, pro), 'bad_sites');
  six := '[{"url":"https://1.test/","role":"mine"},{"url":"https://2.test/","role":"competitor"},{"url":"https://3.test/","role":"competitor"},{"url":"https://4.test/","role":"competitor"},{"url":"https://5.test/","role":"competitor"},{"url":"https://6.test/","role":"competitor"}]';
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'X', %L::jsonb)$q$, pro, six), 'bad_sites');

  -- A Pro account creates a group: one project, a weekly monitor per site, emails off.
  g := public.create_compete_group(pro, 'Mine', sites);
  assert (select count(*) from public.compete_sites where group_id = g) = 3, 'three sites';
  assert (select count(*) from public.projects where user_id = pro and name = 'Watch: Mine') = 1, 'one project per group';
  assert (select count(*) from public.monitors where user_id = pro) = 3, 'one monitor per site';
  assert (select bool_and(interval_hours = 168 and not notify_email and next_run_at <= now()) from public.monitors where user_id = pro),
    'monitors are weekly, silent, and due now';
  assert (select count(*) from public.compete_sites where group_id = g and role = 'mine') = 1, 'one mine';

  -- Names are unique per user, case-insensitively.
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'mine', '[{"url":"https://x.test/","role":"mine"},{"url":"https://y.test/","role":"competitor"}]')$q$, pro), 'duplicate key value violates unique constraint "projects_user_name"');

  -- Add up to the fifth site, then refuse a sixth, a second "mine" and a duplicate.
  extra := public.add_compete_site(pro, g, 'https://c.test/', 'competitor');
  perform public.add_compete_site(pro, g, 'https://d.test/', 'competitor');
  perform pg_temp.expect_error(format($q$select public.add_compete_site(%L, %L, 'https://e.test/', 'competitor')$q$, pro, g), 'bad_sites');
  perform public.remove_compete_site(pro, extra);
  perform pg_temp.expect_error(format($q$select public.add_compete_site(%L, %L, 'https://mine2.test/', 'mine')$q$, pro, g), 'bad_sites');
  perform pg_temp.expect_error(format($q$select public.add_compete_site(%L, %L, 'https://a.test/', 'competitor')$q$, pro, g), 'bad_sites');
  -- Someone else's group looks like no group.
  perform pg_temp.expect_error(format($q$select public.add_compete_site(%L, %L, 'https://z.test/', 'competitor')$q$, other, g), 'group_not_found');

  -- Removing a site stops its monitor; "mine" cannot be removed.
  assert (select count(*) from public.monitors where user_id = pro) = 4, 'removed site took its monitor with it';
  select id into s from public.compete_sites where group_id = g and role = 'mine';
  perform pg_temp.expect_error(format($q$select public.remove_compete_site(%L, %L)$q$, pro, s), 'bad_sites');
  perform pg_temp.expect_error(format($q$select public.remove_compete_site(%L, %L)$q$, other, s), 'site_not_found');

  -- Three groups at most.
  g2 := public.create_compete_group(pro, 'Second', '[{"url":"https://m2.test/","role":"mine"},{"url":"https://c2.test/","role":"competitor"}]');
  perform public.create_compete_group(pro, 'Third', '[{"url":"https://m3.test/","role":"mine"},{"url":"https://c3.test/","role":"competitor"}]');
  perform pg_temp.expect_error(format($q$select public.create_compete_group(%L, 'Fourth', '[{"url":"https://m4.test/","role":"mine"},{"url":"https://c4.test/","role":"competitor"}]')$q$, pro), 'group_limit');

  -- Digest scheduling: a new group waits a week; an old one is due until stamped.
  assert not exists (select 1 from public.compete_due_digests(10) where id = g), 'a new group is not due';
  update public.compete_groups set created_at = now() - interval '8 days' where id = g;
  assert exists (select 1 from public.compete_due_digests(10) where id = g), 'an 8-day-old group is due';
  update public.compete_groups set last_digest_at = now() where id = g;
  assert not exists (select 1 from public.compete_due_digests(10) where id = g), 'stamped groups are not due';
  update public.compete_groups set last_digest_at = now() - interval '7 days' where id = g;
  assert exists (select 1 from public.compete_due_digests(10) where id = g), 'due again after a week';
  update public.compete_groups set digest_enabled = false where id = g;
  assert not exists (select 1 from public.compete_due_digests(10) where id = g), 'switched off groups are not due';

  -- Deleting a group removes its project, sites and monitors; someone else cannot.
  assert not public.delete_compete_group(other, g2), 'only the owner can delete';
  assert public.delete_compete_group(pro, g2), 'owner deletes';
  assert (select count(*) from public.compete_sites where group_id = g2) = 0, 'sites gone';
  assert (select count(*) from public.monitors where url like 'https://m2.test%' or url like 'https://c2.test%') = 0, 'monitors gone';
  assert (select count(*) from public.projects where name = 'Watch: Second') = 0, 'project gone';

  -- Deleting the project from the Vault takes the group with it.
  delete from public.projects where name = 'Watch: Third';
  assert (select count(*) from public.compete_groups where name = 'Third') = 0, 'group follows its project';

  -- Row level security: users read only their own rows; nobody writes through the API roles.
  assert (select relrowsecurity from pg_class where oid = 'public.compete_groups'::regclass), 'rls on groups';
  assert (select relrowsecurity from pg_class where oid = 'public.compete_sites'::regclass), 'rls on sites';
  assert (select count(*) from pg_policies where tablename in ('compete_groups', 'compete_sites') and cmd <> 'SELECT') = 0, 'select policies only';
  assert not has_function_privilege('authenticated', 'public.create_compete_group(uuid,text,jsonb)', 'execute'), 'authenticated cannot call writers';
  assert not has_function_privilege('anon', 'public.delete_compete_group(uuid,uuid)', 'execute'), 'anon cannot call writers';
  assert has_function_privilege('service_role', 'public.create_compete_group(uuid,text,jsonb)', 'execute'), 'service role can';
end $$;

\echo compete: all checks passed
