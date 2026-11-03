-- Verified Clone: a generated UI kit per run, and a 'kit' tool value so a run can
-- be spent through claim_credits() like any other live run (10 credits).
--
-- The API server is the only writer (service role). Members of the project's
-- workspace can read the kits of that workspace.

-- Add 'kit' to the allowed run tools without dropping any value another
-- migration has added since: the current list is read back and extended.
do $$
declare
  def text;
  vals text[];
begin
  select pg_get_constraintdef(oid) into def
    from pg_constraint
   where conrelid = 'public.runs'::regclass and conname = 'runs_tool_check';
  select array_agg(distinct m[1]) into vals from regexp_matches(coalesce(def, ''), '''([a-z_]+)''', 'g') as m;
  vals := array(
    select distinct v from unnest(coalesce(vals, array[]::text[]) || array['extract', 'motion', 'studio', 'assistant', 'kit']) as v
  );
  alter table public.runs drop constraint if exists runs_tool_check;
  execute format(
    'alter table public.runs add constraint runs_tool_check check (tool in (%s))',
    (select string_agg(quote_literal(v), ', ') from unnest(vals) as v)
  );
end;
$$;

create table public.kits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  snapshot_id uuid references public.snapshots (id) on delete set null,
  url text not null,
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  credits int not null check (credits >= 0),          -- taken when the run started, returned if it failed
  run_id bigint,                                       -- the credit claim, so a stale run can be refunded
  overall int check (overall between 0 and 100),       -- mean measured fidelity of the components that were compared
  cost_usd numeric(8, 4),                              -- model spend of the run
  model text,
  result jsonb check (result is null or pg_column_size(result) <= 1048576),   -- definitions, scores, rounds
  media jsonb check (media is null or pg_column_size(media) <= 1572864),      -- small source/render/diff images
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

-- One kit building at a time per user.
create unique index kits_one_running on public.kits (user_id) where status = 'running';
create index kits_project on public.kits (project_id, created_at desc);

alter table public.kits enable row level security;
create policy "workspace members read kits" on public.kits for select using (public.is_ws_member(workspace_id));
