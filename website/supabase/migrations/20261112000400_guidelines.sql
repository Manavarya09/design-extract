-- AI brand guidelines writer: one document per project and snapshot, and the
-- public links that show it.
--
-- Builds on 20261110000100_vault.sql (projects, snapshots), the workspace
-- migration (claim_credits, runs.workspace_id) and 20261111000500_agency.sql
-- (white-label brand). Credits are spent through claim_credits() as a
-- 'guidelines' run and handed back with release_credits() when a document
-- cannot be written.
--
-- The API server (service role) is the only reader and writer. Both tables
-- have row level security on and no policies, so nothing reaches a browser
-- directly. Link tokens are never stored: only their SHA-256.

alter table public.runs drop constraint if exists runs_tool_check;
alter table public.runs
  add constraint runs_tool_check check (tool in ('extract', 'motion', 'studio', 'assistant', 'guidelines'));

-- The document. Cached per project and snapshot content hash, so reading an
-- unchanged site again returns it for free.
create table public.guidelines (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  snapshot_id uuid references public.snapshots (id) on delete set null,
  snapshot_hash text not null check (char_length(snapshot_hash) between 8 and 128),
  -- Chapters, blocks with their citations, and the fact ledger they cite, so
  -- a shared page needs no snapshot.
  content jsonb not null check (pg_column_size(content) <= 262144),
  model text not null check (char_length(model) <= 60),
  credits int not null default 0 check (credits >= 0),
  cost_usd numeric(8, 4) not null default 0 check (cost_usd >= 0),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, snapshot_hash)
);
create index guidelines_project on public.guidelines (project_id, created_at desc);
alter table public.guidelines enable row level security;

-- Public links. Anyone holding the token can read the document until the link
-- is revoked. white_label says whether the agency brand in `brand` is used
-- instead of the designlang styling; it is only ever set on a plan that has it.
create table public.guideline_shares (
  id uuid primary key default gen_random_uuid(),
  guideline_id uuid not null references public.guidelines (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  white_label boolean not null default false,
  brand jsonb,
  label text check (label is null or char_length(label) <= 60),
  view_count int not null default 0,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (white_label or brand is null)
);
create index guideline_shares_guideline on public.guideline_shares (guideline_id);
alter table public.guideline_shares enable row level security;

-- Open a link: count the view and return the live document, or null for a
-- link that is unknown or revoked.
create function public.guideline_share_open(p_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.guideline_shares;
begin
  update public.guideline_shares
     set view_count = view_count + 1, last_viewed_at = now()
   where token_hash = p_hash and revoked_at is null
   returning * into s;
  if not found then return null; end if;
  return (
    select jsonb_build_object('content', g.content, 'white_label', s.white_label, 'brand', s.brand,
                              'updated_at', g.updated_at)
      from public.guidelines g where g.id = s.guideline_id
  );
end;
$$;

revoke execute on function public.guideline_share_open(text) from public, anon, authenticated;
grant execute on function public.guideline_share_open(text) to service_role;
