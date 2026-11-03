-- Tests for 20261112000900_wave2_reconcile.sql. Run after every migration has
-- been applied, in order, to a throwaway Postgres with stand-ins for Supabase's
-- auth schema and roles (see workspaces.test.sql):
--
--   psql -v ON_ERROR_STOP=1 -q -f website/supabase/tests/wave2_reconcile.test.sql <db>
--
-- Prints "wave2_reconcile: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

do $$
declare
  u uuid := gen_random_uuid();
  t text;
begin
  insert into auth.users (id) values (u);
  -- Every tool any code path passes to claim_credits() is allowed: the
  -- earlier lists (assistant, timemachine, guidelines, kit) and the debt tools.
  assert (select pg_get_constraintdef(oid) from pg_constraint where conname = 'runs_tool_check')
    like all (array['%extract%', '%motion%', '%studio%', '%assistant%', '%timemachine%', '%guidelines%', '%kit%', '%debt%', '%debt-pr%']), 'run tools';
  for t in select unnest(array['extract', 'motion', 'studio', 'assistant', 'timemachine', 'guidelines', 'kit', 'debt', 'debt-pr']) loop
    insert into public.runs (user_id, tool, url, billed_as, units, source) values (u, t, 'https://x.test', 'free', 1, 'web');
  end loop;
  assert (select count(*) from public.runs where user_id = u) = 9, 'nine tools insert';
  begin
    insert into public.runs (user_id, tool, url, billed_as, units, source) values (u, 'nope', 'https://x.test', 'free', 1, 'web');
    assert false, 'an unknown tool is refused';
  exception when check_violation then null;
  end;
  raise notice 'wave2_reconcile: all checks passed';
end $$;
