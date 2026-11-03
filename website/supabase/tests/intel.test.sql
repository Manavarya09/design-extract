-- Tests for 20261113000300_intel.sql. Run after every migration has been
-- applied, in order, to a throwaway Postgres with stand-ins for Supabase's
-- auth schema and roles (see workspaces.test.sql):
--
--   psql -v ON_ERROR_STOP=1 -q -f website/supabase/tests/intel.test.sql <db>
--
-- Prints "intel: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

do $$
declare
  pro uuid := gen_random_uuid();
  free uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
  ws uuid; ws_free uuid; wl uuid; wl2 uuid; c uuid; i int; claimed int; lim jsonb;
begin
  insert into auth.users (id, email) values (pro, 'pro@x.test'), (free, 'free@x.test'), (other, 'other@x.test');
  update public.profiles set subscription_status = 'active', paid_plan = 'pro' where id = pro;
  ws := public.ensure_personal_workspace(pro);
  ws_free := public.ensure_personal_workspace(free);

  -- Plan limits match JOB_LIMITS.
  assert (select competitors from public.intel_plan_limits('pro')) = 5, 'pro 5';
  assert (select competitors from public.intel_plan_limits('team')) = 20, 'team 20';
  assert (select competitors from public.intel_plan_limits('agency')) = 100, 'agency 100';
  assert (select competitors from public.intel_plan_limits('free')) = 0, 'free 0';
  assert (select white_label from public.intel_plan_limits('agency')), 'agency white label';

  -- Free cannot start; a non-member cannot write into someone's workspace.
  begin perform public.create_intel_watchlist(free, ws_free, 'Market'); assert false, 'free refused';
  exception when raise_exception then assert sqlerrm = 'pro_only', sqlerrm; end;
  begin perform public.create_intel_watchlist(other, ws, 'Market'); assert false, 'stranger refused';
  exception when raise_exception then assert sqlerrm = 'not_member', sqlerrm; end;

  wl := public.create_intel_watchlist(pro, ws, 'Dev tools');
  wl2 := public.create_intel_watchlist(pro, ws, 'Design tools');
  begin perform public.create_intel_watchlist(pro, ws, 'Third'); assert false, 'two watchlists on pro';
  exception when raise_exception then assert sqlerrm = 'watchlist_limit', sqlerrm; end;

  -- Your own site is free; five competitors across both watchlists, then the cap.
  perform public.add_intel_site(pro, wl, 'https://plane.test', 'plane.test', 'Plane', 'own');
  begin perform public.add_intel_site(pro, wl, 'https://plane2.test', 'plane2.test', 'Plane 2', 'own'); assert false, 'one own site';
  exception when raise_exception then assert sqlerrm = 'own_exists', sqlerrm; end;
  for i in 1..3 loop perform public.add_intel_site(pro, wl, format('https://r%s.test', i), format('r%s.test', i), null, 'competitor'); end loop;
  for i in 4..5 loop perform public.add_intel_site(pro, wl2, format('https://r%s.test', i), format('r%s.test', i), null, 'competitor'); end loop;
  begin perform public.add_intel_site(pro, wl2, 'https://r6.test', 'r6.test', null, 'competitor'); assert false, 'sixth competitor';
  exception when raise_exception then assert sqlerrm = 'competitor_limit', sqlerrm; end;
  begin perform public.add_intel_site(pro, wl, 'https://r1.test', 'R1.test', null, 'own'); assert false, 'duplicate host';
  exception when raise_exception then assert sqlerrm in ('duplicate', 'own_exists'), sqlerrm; end;

  lim := public.intel_limits(ws);
  assert lim->>'plan' = 'pro' and (lim->>'used')::int = 5 and (lim->>'competitors')::int = 5, lim::text;

  -- Claim: due rows get a lease, a second claim does not see them.
  select count(*) into claimed from public.claim_intel_jobs(4);
  assert claimed = 4, format('claimed %s', claimed);
  select count(*) into claimed from public.claim_intel_jobs(4);
  assert claimed = 2, format('second claim %s', claimed);
  select count(*) into claimed from public.claim_intel_jobs(4);
  assert claimed = 0, 'all leased';

  -- A lapsed plan stops the checks without deleting anything.
  update public.intel_competitors set lease_until = null where workspace_id = ws;
  update public.profiles set subscription_status = 'expired' where id = pro;
  select count(*) into claimed from public.claim_intel_jobs(4);
  assert claimed = 0, 'lapsed plan is not checked';
  update public.profiles set subscription_status = 'active' where id = pro;

  -- Briefs: one per watchlist per week; the dashboard columns exist.
  select id into c from public.intel_competitors where watchlist_id = wl limit 1;
  insert into public.intel_briefs (id, watchlist_id, workspace_id, user_id, week, title, url, change_count, data)
    values ('AAAAAAAAAAAAAAAAAAAAAA', wl, ws, pro, '2026-W46', 'What changed in your market this week', 'https://designlang.app/brief/AAAAAAAAAAAAAAAAAAAAAA', 4, '{}');
  begin
    insert into public.intel_briefs (id, watchlist_id, workspace_id, user_id, week, title, url, data)
      values ('BBBBBBBBBBBBBBBBBBBBBB', wl, ws, pro, '2026-W46', 't', 'u', '{}');
    assert false, 'second brief in a week';
  exception when unique_violation then null; end;
  begin
    insert into public.intel_briefs (id, watchlist_id, workspace_id, user_id, week, title, url, data) values ('../x', wl, ws, pro, '2026-W47', 't', 'u', '{}');
    assert false, 'bad id';
  exception when check_violation then null; end;

  -- Due briefs skip watchlists younger than six days.
  assert (select count(*) from public.intel_due_briefs('2026-W46')) = 0, 'too new';
  update public.intel_watchlists set created_at = now() - interval '8 days' where id in (wl, wl2);
  update public.intel_watchlists set last_brief_week = '2026-W46' where id = wl;
  assert (select count(*) from public.intel_due_briefs('2026-W46')) = 1, 'only the one without this week''s brief';

  -- RLS: members read, strangers see nothing, nobody writes from the browser.
  perform set_config('request.jwt.claim.sub', pro::text, true);
  set local role authenticated;
  assert (select count(*) from public.intel_competitors) = 6, 'member reads';
  assert (select count(*) from public.intel_briefs) = 1, 'member reads briefs';
  begin
    insert into public.intel_watchlists (workspace_id, user_id, name) values (ws, pro, 'x');
    assert false, 'no browser writes';
  exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claim.sub', other::text, true);
  set local role authenticated;
  assert (select count(*) from public.intel_competitors) = 0, 'stranger reads nothing';
  assert (select count(*) from public.intel_briefs) = 0, 'stranger sees no brief';
  assert (select count(*) from public.intel_captures) = 0, 'captures are API only';
  reset role;

  raise notice 'intel: all checks passed';
end $$;
