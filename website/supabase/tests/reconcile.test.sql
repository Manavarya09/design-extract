-- Tests for 20261111000900_reconcile.sql. Run after every migration has been
-- applied, in order, to a throwaway Postgres with stand-ins for Supabase's
-- auth schema and roles (the same stand-ins workspaces.test.sql creates):
--
--   psql -v ON_ERROR_STOP=1 -q -f website/supabase/tests/reconcile.test.sql <db>
--
-- Prints "reconcile: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

do $$
declare
  owner_u uuid := gen_random_uuid();   -- owns an Agency workspace, Free personally
  editor_u uuid := gen_random_uuid();  -- editor there, Free personally
  viewer_u uuid := gen_random_uuid();  -- viewer there
  pro_u uuid := gen_random_uuid();     -- Pro personally
  ws uuid; pws uuid; proj uuid; pro_proj uuid; snap uuid; snap2 uuid; job uuid;
  f jsonb; c jsonb; s public.shares; refused text; bid uuid; rep uuid; n int;
begin
  insert into auth.users (id) values (owner_u), (editor_u), (viewer_u), (pro_u);
  update public.profiles set subscription_status = 'active' where id = pro_u;

  -- 1. constraints: the union of every stream's values
  assert (select pg_get_constraintdef(oid) from pg_constraint where conname = 'snapshots_source_check')
    like all (array['%manual%', '%monitor%', '%deep%', '%archive%', '%api%', '%bulk%']), 'snapshot sources';
  assert (select pg_get_constraintdef(oid) from pg_constraint where conname = 'runs_tool_check')
    like all (array['%extract%', '%motion%', '%studio%', '%assistant%', '%timemachine%']), 'run tools';
  assert (select pg_get_constraintdef(oid) from pg_constraint where conname = 'runs_source_check')
    like all (array['%web%', '%monitor%', '%api%', '%bulk%']), 'run sources';

  -- 2. plan rows: Team and Agency have every flag
  assert (select seats from public.plans where key = 'agency') = 15, 'agency seats';
  assert (select white_label and bulk_access and auth_crawl and api_access and deep_crawl from public.plans where key = 'agency'), 'agency flags';
  assert (select api_access and deep_crawl and not white_label from public.plans where key = 'team'), 'team flags';
  assert (select queue_priority from public.plans where key = 'agency') > (select queue_priority from public.plans where key = 'pro'), 'agency lane above pro';

  -- An active Agency workspace with an editor and a viewer
  ws := public.create_team_workspace(owner_u, 'Studio');
  update public.workspaces set subscription_status = 'active', paid_plan = 'agency' where id = ws;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws, editor_u, 'editor'), (ws, viewer_u, 'viewer');
  proj := public.create_project(owner_u, 'client', 'https://client.example', ws);
  pro_proj := public.create_project(pro_u, 'mine', 'https://mine.example');

  -- every source saves now
  snap := public.save_snapshot(owner_u, proj, 'https://client.example/', 'deep', 'x', '{"colors":[{"hex":"#112233","share":0.5}]}', 'h1', null);
  snap2 := public.save_snapshot(owner_u, proj, 'https://client.example/a', 'archive', 'x', '{"v":2}', 'h2', null);
  perform public.save_snapshot(editor_u, proj, 'https://client.example/b', 'bulk', 'x', '{"v":3}', 'h3', null);
  perform public.save_snapshot(editor_u, proj, 'https://client.example/c', 'api', 'x', '{"v":4}', 'h4', null);
  c := public.claim_credits(editor_u, 'extract', 'https://client.example', 1, 'bulk', ws);
  assert c->>'billed' = 'paid', 'bulk run billed to the agency pool';
  assert (select workspace_id from public.runs where id = (c->>'run_id')::bigint) = ws, 'run carries the workspace';

  -- 3. plan features and Deep Crawl follow the workspace
  assert (public.plan_features(editor_u) ->> 'deep_crawl')::boolean = false, 'editor is free personally';
  assert (public.plan_features(editor_u, ws) ->> 'plan') = 'agency', 'workspace plan';
  assert (public.plan_features(viewer_u, gen_random_uuid()) ->> 'plan') = 'free', 'not a member: own plan';
  job := public.create_deep_job(editor_u, proj, 'https://client.example', 50, 5, null);
  assert (select priority from public.deep_jobs where id = job) = 3, 'agency lane';
  refused := null;
  begin perform public.create_deep_job(viewer_u, proj, 'https://client.example', 50, 5, null);
  exception when others then refused := sqlerrm; end;
  assert refused = 'forbidden', 'viewer cannot deep crawl: ' || coalesce(refused, 'allowed');
  refused := null;
  begin perform public.create_deep_job(pro_u, proj, 'https://client.example', 50, 5, null);
  exception when others then refused := sqlerrm; end;
  assert refused = 'project_not_found', 'outsider refused';

  -- 4. agency features come from the workspace, and bulk bills it
  f := public.agency_features(editor_u);
  assert (f->>'white_label')::boolean and (f->>'workspace_id')::uuid = ws, 'editor gets agency features from the workspace';
  f := public.agency_features(viewer_u);
  assert not (f->>'bulk_access')::boolean, 'viewer does not';
  f := public.agency_features(pro_u);
  assert (f->>'plan') = 'pro' and (f->>'api_access')::boolean, 'pro keeps the api';
  bid := public.create_bulk_batch(editor_u, array['https://client.example/x'], array['client.example'], proj, null);
  assert (select workspace_id from public.bulk_jobs where batch_id = bid) = ws, 'bulk job in the workspace';
  refused := null;
  begin perform public.create_bulk_batch(pro_u, array['https://mine.example/'], array['mine.example'], pro_proj, null);
  exception when others then refused := sqlerrm; end;
  assert refused = 'plan_required', 'pro has no bulk';

  -- 5. share links: project links work, editors share teammates' snapshots, viewers cannot
  s := public.create_share(editor_u, 'project', null, null, proj, 'PPPPPPPPPPPPPPPPPPPPPP', null);
  assert s.workspace_id = ws, 'project link has the workspace';
  s := public.create_share(editor_u, 'snapshot', snap, null, null, 'SSSSSSSSSSSSSSSSSSSSSS', null);
  assert s.user_id = editor_u, 'editor shared the owner''s snapshot';
  refused := null;
  begin perform public.create_share(viewer_u, 'snapshot', snap, null, null, 'VVVVVVVVVVVVVVVVVVVVVV', null);
  exception when others then refused := sqlerrm; end;
  assert refused = 'not_found', 'viewer cannot share';
  refused := null;
  begin perform public.create_share(pro_u, 'compare', snap, snap2, null, 'CCCCCCCCCCCCCCCCCCCCCC', null);
  exception when others then refused := sqlerrm; end;
  assert refused = 'not_found', 'outsider cannot share';
  assert public.revoke_share(owner_u, 'SSSSSSSSSSSSSSSSSSSSSS'), 'owner (admin) revokes a member''s link';

  -- 6. token search: teammates' work is found, and stops being found after removal
  select count(*) into n from public.search_tokens(editor_u, array['#112233'], null, 0, 100);
  assert n = 1, 'editor finds the owner''s colour';
  insert into public.reports (user_id, project_id, title, brand, data) values (editor_u, proj, 'r', '{}', '{}') returning id into rep;
  insert into public.report_links (report_id, user_id, token_hash, password_hash, expires_at)
    values (rep, editor_u, repeat('a', 64), 'x', now() + interval '1 day');
  perform public.remove_member(owner_u, ws, editor_u);
  select count(*) into n from public.search_tokens(editor_u, array['#112233'], null, 0, 100);
  assert n = 0, 'removed member no longer finds it';
  assert (select count(*) from public.run_history(editor_u, 30, null) where snapshot_id is not null) = 0, 'history hides the old workspace';

  -- 9. removal also revoked the report link, skipped bulk, cancelled the queued crawl
  assert (select revoked_at is not null from public.report_links where report_id = rep), 'report link revoked';
  assert (select bool_and(status = 'skipped') from public.bulk_jobs where batch_id = bid), 'bulk skipped';
  assert (select status from public.deep_jobs where id = job) = 'cancelled', 'deep crawl cancelled';

  -- 7. assistant history is trimmed per person
  insert into public.assistant_messages (project_id, user_id, role, content)
    select proj, owner_u, 'user', 'o' || g from generate_series(1, 3) g;
  insert into public.assistant_messages (project_id, user_id, role, content)
    select proj, viewer_u, 'user', 'v' || g from generate_series(1, 5) g;
  perform public.trim_assistant_history(proj, 2);
  assert (select count(*) from public.assistant_messages where user_id = owner_u) = 2, 'owner keeps 2';
  assert (select count(*) from public.assistant_messages where user_id = viewer_u) = 2, 'viewer keeps 2';

  -- 8. Time Machine: the history project is personal, the run is 'timemachine'
  pws := public.ensure_personal_workspace(pro_u);
  c := public.create_timemachine_job(pro_u, 'https://mine.example/', 'mine.example',
         '[{"ts":"2020"},{"ts":"2021"}]', '{}');
  assert (c->>'started')::boolean, 'time machine started: ' || c::text;
  assert (select workspace_id from public.projects where id = (c->>'project_id')::uuid) = pws, 'history project is personal';
  assert exists (select 1 from public.runs where user_id = pro_u and tool = 'timemachine'), 'timemachine run recorded';
end $$;

select 'reconcile: all checks passed' as result;
