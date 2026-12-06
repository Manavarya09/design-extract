-- Awards: owners claim their site's page on the measured design awards.
--
-- Applies after 20261103000000_accounts_and_billing.sql (auth.users,
-- profiles). Not applied to any live database yet.
--
-- An owner proves control of a domain (a meta tag on the home page or a DNS
-- TXT record carrying verify_token) and can then hide or remove the site's
-- page, set the kind of site and ask for a new reading. A claim never changes
-- a score: scores come only from readings (website/lib/awards/score.js).
--
-- As everywhere else, the API server (service role) is the only writer. A
-- user can read their own rows (RLS). The public never reads these tables:
-- GET /api/awards/state answers "claimed, hidden or removed" for one host.

create table public.award_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- Bare host, lower case, no "www." (normalizeHost in website/lib/awards/claims.js).
  host text not null check (host ~ '^[a-z0-9-]+(\.[a-z0-9-]+)+$' and char_length(host) <= 253),
  verify_token text not null check (verify_token ~ '^[0-9a-f]{32}$'),
  verified_at timestamptz,
  verified_via text check (verified_via in ('meta', 'dns')),
  -- public: on the board. hidden: off the board, can come back.
  -- removed: off the board and not read again; only staff can undo it.
  visibility text not null default 'public' check (visibility in ('public', 'hidden', 'removed')),
  -- The kind of site, confirmed by the owner (KINDS in website/lib/awards/categories.js).
  kind text check (kind in ('saas', 'devtools', 'ai', 'fintech', 'design', 'consumer', 'agency',
                            'portfolio', 'shop', 'restaurant', 'docs', 'nonprofit', 'media', 'other')),
  -- Set when someone else proved control of the host and this owner's proof was
  -- confirmed missing. The claim can move when it is confirmed missing again
  -- 7 to 14 days later (verifyClaim).
  proof_missing_since timestamptz,
  created_at timestamptz not null default now(),
  constraint award_claims_one_per_user unique (user_id, host),
  constraint award_claims_proof check ((verified_at is null) = (verified_via is null)),
  -- Hiding, removing and naming the kind are the owner's to do, so they need proof.
  constraint award_claims_owner_only check (verified_at is not null or (visibility = 'public' and kind is null))
);
-- One verified owner per host. Two people may hold unverified claims at once;
-- the first to prove control wins. The other can take over only after the
-- owner's proof has been confirmed missing for 7 days (verifyClaim).
create unique index award_claims_one_owner on public.award_claims (host) where verified_at is not null;
create index award_claims_user on public.award_claims (user_id);

-- A request for a new reading, made by the verified owner. The worker picks
-- queued rows up; the API enforces one request per claim every seven days.
create table public.award_reread_requests (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.award_claims (id) on delete cascade,
  host text not null,
  requested_by uuid not null references auth.users (id) on delete cascade,
  requested_at timestamptz not null default now(),
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'refused', 'failed')),
  finished_at timestamptz,
  note text
);
create index award_reread_claim on public.award_reread_requests (claim_id, requested_at desc);
create index award_reread_queue on public.award_reread_requests (requested_at) where status = 'queued';

-- Every scored (or refused) reading of a site, so a new reading adds a row
-- and "most improved" can compare two readings under one method version.
-- The first board is built from the gallery files; this table is where
-- readings made after launch are kept.
create table public.award_reads (
  id uuid primary key default gen_random_uuid(),
  host text not null,
  read_at timestamptz not null,
  method_version text not null,
  scored boolean not null,
  refusal text check (refusal in ('blocked', 'thin', 'incomplete', 'no-score')),
  overall numeric(4, 1) check (overall between 0 and 100),
  -- { craft id: { score, evidence[] } } as scoreReading() returns it.
  crafts jsonb check (crafts is null or pg_column_size(crafts) <= 32768),
  elements int,
  -- Where the reading file is stored, so every number can be checked.
  reading_ref text,
  created_at timestamptz not null default now(),
  constraint award_reads_scored check (scored = (overall is not null) and scored = (refusal is null)),
  constraint award_reads_once unique (host, read_at)
);
create index award_reads_host on public.award_reads (host, read_at desc);

alter table public.award_claims          enable row level security;
alter table public.award_reread_requests enable row level security;
alter table public.award_reads           enable row level security;
create policy "own award claims" on public.award_claims for select using (auth.uid() = user_id);
create policy "own reread requests" on public.award_reread_requests for select using (auth.uid() = requested_by);
-- award_reads has no policies: the API serves scores; only the service role reads the table.
