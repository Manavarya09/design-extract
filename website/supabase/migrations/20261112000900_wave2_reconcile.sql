-- Reconcile the second wave of feature migrations.
--
-- Runs last. 000200 (kit) and 000400 (guidelines) both replaced
-- runs_tool_check; 000400 used a fixed list, so it dropped 'timemachine'
-- (added by 20261111000900) and 'kit'. Debt scans spend credits as 'debt' and
-- 'debt-pr', which no migration allowed. This sets the union of every tool any
-- code path passes to claim_credits(). Nothing here drops data.

alter table public.runs drop constraint if exists runs_tool_check;
alter table public.runs add constraint runs_tool_check
  check (tool in ('extract', 'motion', 'studio', 'assistant', 'timemachine', 'guidelines', 'kit', 'debt', 'debt-pr'));
