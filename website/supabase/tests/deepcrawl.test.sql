-- Tests for 20261111000700_deepcrawl.sql. Run after every migration has been
-- applied to a throwaway Postgres with stand-ins for Supabase's auth schema
-- and roles (see monitors.test.sql for the stand-ins):
--
--   psql -v ON_ERROR_STOP=1 -q -f website/supabase/tests/deepcrawl.test.sql <db>
--
-- Prints "deepcrawl: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

do $$
declare
  free_u uuid := gen_random_uuid();
  pro_u uuid := gen_random_uuid();
  pro2_u uuid := gen_random_uuid();
  free_proj uuid; pro_proj uuid; pro2_proj uuid;
  job1 uuid; job2 uuid; got public.deep_jobs; claim jsonb; refused boolean;
  run_id bigint; pos int; stale record;
begin
  insert into auth.users (id) values (free_u), (pro_u), (pro2_u);
  update public.profiles set subscription_status = 'active' where id in (pro_u, pro2_u);
  free_proj := public.create_project(free_u, 'free site', 'https://free.example');
  pro_proj := public.create_project(pro_u, 'pro site', 'https://pro.example');
  pro2_proj := public.create_project(pro2_u, 'pro2 site', 'https://pro2.example');

  -- plan features
  assert (public.plan_features(free_u) ->> 'deep_crawl')::boolean = false, 'free cannot deep crawl';
  assert (public.plan_features(pro_u) ->> 'queue_priority')::int = 1, 'pro lane is 1';
  assert (public.plan_features(pro_u) ->> 'timeout_factor')::numeric = 2, 'pro timeouts doubled';

  -- free is refused
  refused := false;
  begin
    perform public.create_deep_job(free_u, free_proj, 'https://free.example', 50, 5, null);
  exception when others then refused := sqlerrm = 'deep_not_allowed'; end;
  assert refused, 'free user refused';

  -- another user's project is refused
  refused := false;
  begin
    perform public.create_deep_job(pro_u, free_proj, 'https://free.example', 50, 5, null);
  exception when others then refused := sqlerrm = 'project_not_found'; end;
  assert refused, 'foreign project refused';

  -- credits are taken by the caller, one run per job
  claim := public.claim_credits(pro_u, 'extract', 'https://pro.example', 5, 'web');
  assert claim ->> 'billed' = 'paid', 'paid claim';
  run_id := (claim ->> 'run_id')::bigint;
  job1 := public.create_deep_job(pro_u, pro_proj, 'https://pro.example', 50, 5, run_id);

  -- one active job per user
  refused := false;
  begin
    perform public.create_deep_job(pro_u, pro_proj, 'https://pro.example', 50, 5, null);
  exception when others then refused := sqlerrm = 'deep_busy'; end;
  assert refused, 'second active job refused';

  job2 := public.create_deep_job(pro2_u, pro2_proj, 'https://pro2.example', 100, 10, null);
  update public.deep_jobs set created_at = now() + interval '1 second' where id = job2; -- now() is fixed inside one transaction
  assert public.deep_queue_position(job1) = 1, 'first in line';
  assert public.deep_queue_position(job2) = 2, 'second in line';

  -- claiming takes the oldest job and leases it
  select * into got from public.claim_deep_job(45);
  assert got.id = job1 and got.status = 'running' and got.attempts = 1, 'oldest claimed';
  assert public.deep_queue_position(job1) is null, 'running job has no position';
  assert public.deep_queue_position(job2) = 1, 'next job moves up';
  select * into got from public.claim_deep_job(45);
  assert got.id = job2, 'second claimed';
  assert not exists (select 1 from public.claim_deep_job(45)), 'nothing left to claim';

  -- heartbeat returns the cancel flag
  assert public.touch_deep_job(job1, '{"done": 3}', 45) = false, 'not cancelled';
  update public.deep_jobs set cancel_requested = true where id = job1;
  assert public.touch_deep_job(job1, '{"done": 4}', 45) = true, 'cancel seen';

  -- partial charge: 50 pages reserved 5 credits, 23 pages used 3
  perform public.shrink_run_units(run_id, 3);
  assert (select units from public.runs where id = run_id) = 3, 'run shrunk';
  perform public.shrink_run_units(run_id, 9);
  assert (select units from public.runs where id = run_id) = 3, 'never raised';
  perform public.shrink_run_units(run_id, 0);
  assert (select units from public.runs where id = run_id) = 1, 'never below one';

  -- a dead worker: reclaimed once, then failed
  update public.deep_jobs set status = 'running', cancel_requested = false, lease_until = now() - interval '1 minute', attempts = 1 where id = job1;
  select * into got from public.claim_deep_job(45);
  assert got.id = job1 and got.attempts = 2, 'stale job reclaimed once';
  update public.deep_jobs set lease_until = now() - interval '1 minute' where id = job1;
  assert not exists (select 1 from public.claim_deep_job(45) where id = job1), 'not reclaimed a third time';
  select * into stale from public.fail_stale_deep_jobs() where id = job1;
  assert stale.run_id = run_id, 'stale job reported with its run';
  assert (select status from public.deep_jobs where id = job1) = 'failed', 'stale job failed';

  -- lanes: a higher-lane job overtakes a recent lower-lane one, an old one still wins
  update public.deep_jobs set status = 'done' where id = job2;
  update public.deep_jobs set status = 'done' where id = job1;
  declare lo uuid; hi uuid; w public.deep_jobs; begin
    insert into public.deep_jobs (user_id, project_id, url, max_pages, units, priority, created_at)
      values (free_u, free_proj, 'https://free.example', 50, 5, 0, now() - interval '2 minutes') returning id into lo;
    insert into public.deep_jobs (user_id, project_id, url, max_pages, units, priority)
      values (pro_u, pro_proj, 'https://pro.example', 50, 5, 1) returning id into hi;
    select * into w from public.claim_deep_job(45);
    assert w.id = hi, 'a lane-1 job overtakes a lane-0 job from 2 minutes ago';
    update public.deep_jobs set status = 'done' where id = hi;
    update public.deep_jobs set status = 'queued', created_at = now() - interval '30 minutes' where id = lo;
    insert into public.deep_jobs (user_id, project_id, url, max_pages, units, priority)
      values (pro2_u, pro2_proj, 'https://pro2.example', 50, 5, 1) returning id into hi;
    select * into w from public.claim_deep_job(45);
    assert w.id = lo, 'a lane-0 job waiting 30 minutes beats a fresh lane-1 job (aging)';
  end;

  -- deep snapshots are allowed
  perform public.save_snapshot(pro_u, pro_proj, 'https://pro.example', 'deep', 'x', '{"v":1}'::jsonb, 'h', null);
end $$;

select 'deepcrawl: all checks passed' as result;
