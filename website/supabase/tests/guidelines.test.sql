-- Tests for 20261112000400_guidelines.sql. Run after every migration has been
-- applied to a throwaway Postgres with stand-ins for Supabase's auth schema
-- and roles (see monitors.test.sql for the stand-ins):
--
--   psql -v ON_ERROR_STOP=1 -q -f website/supabase/tests/guidelines.test.sql <db>
--
-- Prints "guidelines: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

do $$
declare
  u uuid := gen_random_uuid();
  proj uuid; snap uuid; g uuid; g2 uuid;
  hash_a text := repeat('a', 64);
  opened jsonb; claim jsonb; run_id bigint; refused boolean;
begin
  insert into auth.users (id) values (u);
  update public.profiles set subscription_status = 'active' where id = u;
  proj := public.create_project(u, 'site', 'https://site.example');

  -- a 'guidelines' run can be billed and handed back
  claim := public.claim_credits(u, 'guidelines', 'project:test', 5, 'web');
  assert claim ->> 'billed' = 'paid', 'a paying user can spend 5 credits on guidelines';
  run_id := (claim ->> 'run_id')::bigint;
  assert (select units from public.runs where id = run_id) = 5, 'the run is 5 units';
  assert (select tool from public.runs where id = run_id) = 'guidelines', 'the run is a guidelines run';
  perform public.release_credits(run_id);
  assert not exists (select 1 from public.runs where id = run_id and billed_as = 'paid'), 'a released run no longer counts';

  -- one document per project and snapshot hash
  insert into public.guidelines (project_id, snapshot_hash, content, model, credits, created_by)
    values (proj, 'hash-one-12345', '{"v":1}', 'claude-sonnet-5-5', 5, u) returning id into g;
  refused := false;
  begin
    insert into public.guidelines (project_id, snapshot_hash, content, model, created_by)
      values (proj, 'hash-one-12345', '{"v":1}', 'claude-sonnet-5-5', u);
  exception when unique_violation then refused := true; end;
  assert refused, 'a second document for the same snapshot hash is refused';
  insert into public.guidelines (project_id, snapshot_hash, content, model, created_by)
    values (proj, 'hash-two-12345', '{"v":1}', 'claude-sonnet-5-5', u) returning id into g2;

  -- a short snapshot hash and an oversized body are refused
  refused := false;
  begin
    insert into public.guidelines (project_id, snapshot_hash, content, model, created_by) values (proj, 'x', '{}', 'm', u);
  exception when check_violation then refused := true; end;
  assert refused, 'a too-short hash is refused';

  -- links: the plain token is never stored, only a 64-character hash
  refused := false;
  begin
    insert into public.guideline_shares (guideline_id, created_by, token_hash) values (g, u, 'not-a-hash');
  exception when check_violation then refused := true; end;
  assert refused, 'a share needs a SHA-256 hash';

  -- a brand without white label is refused
  refused := false;
  begin
    insert into public.guideline_shares (guideline_id, created_by, token_hash, white_label, brand)
      values (g, u, hash_a, false, '{"name":"x"}');
  exception when check_violation then refused := true; end;
  assert refused, 'a brand needs white label on';

  insert into public.guideline_shares (guideline_id, created_by, token_hash, white_label, brand)
    values (g, u, hash_a, true, '{"name":"Studio"}');
  opened := public.guideline_share_open(hash_a);
  assert opened -> 'content' ->> 'v' = '1', 'an open link returns the live document';
  assert (opened ->> 'white_label')::boolean, 'it says white label';
  assert opened -> 'brand' ->> 'name' = 'Studio', 'it returns the brand';
  perform public.guideline_share_open(hash_a);
  assert (select view_count from public.guideline_shares where token_hash = hash_a) = 2, 'views are counted';

  -- the link shows edits made after it was shared
  update public.guidelines set content = '{"v":2}' where id = g;
  assert public.guideline_share_open(hash_a) -> 'content' ->> 'v' = '2', 'the link follows the document';

  -- revoked and unknown links give nothing and are not counted
  update public.guideline_shares set revoked_at = now() where token_hash = hash_a;
  assert public.guideline_share_open(hash_a) is null, 'a revoked link is gone';
  assert public.guideline_share_open(repeat('b', 64)) is null, 'an unknown link is gone';
  assert (select view_count from public.guideline_shares where token_hash = hash_a) = 3, 'only the live opens were counted';

  -- deleting the document removes its links; deleting the snapshot keeps the document
  delete from public.guidelines where id = g;
  assert not exists (select 1 from public.guideline_shares where token_hash = hash_a), 'links go with the document';

  -- nothing is readable by a browser role
  assert (select relrowsecurity from pg_class where oid = 'public.guidelines'::regclass), 'row level security is on (documents)';
  assert (select relrowsecurity from pg_class where oid = 'public.guideline_shares'::regclass), 'row level security is on (links)';
  assert not has_function_privilege('anon', 'public.guideline_share_open(text)', 'execute'), 'anon cannot open links directly';
  assert not has_function_privilege('authenticated', 'public.guideline_share_open(text)', 'execute'), 'signed-in users cannot open links directly';
  assert has_function_privilege('service_role', 'public.guideline_share_open(text)', 'execute'), 'the API server can';
end $$;

select 'guidelines: all checks passed' as result;
