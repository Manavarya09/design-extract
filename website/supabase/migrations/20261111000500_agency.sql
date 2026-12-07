-- Agency features: white-label reports, bulk extraction, authenticated
-- crawling, and the public REST API with API keys.
--
-- Builds on 20261110000000_plans_and_credits.sql (plans, effective_plan,
-- claim_credits, release_credits, runs) and 20261110000100_vault.sql
-- (projects, snapshots). Another stream adds the 'team' and 'agency' rows to
-- public.plans; this file works whichever migration merges first:
--
--   * the feature columns are added with `if not exists`
--   * rows that already exist are updated below
--   * a BEFORE INSERT trigger fills the feature columns for a row inserted
--     later, so a plans insert that knows nothing about these columns still
--     lands with the right flags
--
-- The API server (service role) is the only reader and writer of every table
-- here. They have row level security on and no policies, so nothing reaches a
-- browser directly, not even the password hashes or key hashes.

-- ---------------------------------------------------------------------------
-- Plan features
-- ---------------------------------------------------------------------------

alter table public.plans
  add column if not exists white_label boolean not null default false,
  add column if not exists api_access boolean not null default false,
  add column if not exists bulk_access boolean not null default false,
  add column if not exists auth_crawl boolean not null default false,
  add column if not exists api_rate_per_min int not null default 0,
  add column if not exists bulk_max_urls int not null default 0;

-- The one place the per-plan values are written down.
create or replace function public.agency_plan_flags(p_key text)
returns table (white_label boolean, api_access boolean, bulk_access boolean,
               auth_crawl boolean, api_rate_per_min int, bulk_max_urls int)
language sql immutable as $$
  select t.white_label, t.api_access, t.bulk_access, t.auth_crawl, t.api_rate_per_min, t.bulk_max_urls from (values
    ('free',   false, false, false, false,   0,   0),
    ('pro',    false, true,  false, false,  10,   0),
    ('team',   false, true,  false, false,  30,   0),
    ('agency', true,  true,  true,  true,  120, 100)
  ) as t(key, white_label, api_access, bulk_access, auth_crawl, api_rate_per_min, bulk_max_urls)
  where t.key = p_key;
$$;

-- Rows that exist now.
update public.plans p set
  white_label = f.white_label, api_access = f.api_access, bulk_access = f.bulk_access,
  auth_crawl = f.auth_crawl, api_rate_per_min = f.api_rate_per_min, bulk_max_urls = f.bulk_max_urls
from public.plans q, lateral public.agency_plan_flags(q.key) f
where p.key = q.key;

-- Rows inserted later (the team/agency migration, in either order).
create or replace function public.plans_agency_flags() returns trigger
language plpgsql as $$
declare f record;
begin
  select * into f from public.agency_plan_flags(new.key);
  if found then
    new.white_label := f.white_label;
    new.api_access := f.api_access;
    new.bulk_access := f.bulk_access;
    new.auth_crawl := f.auth_crawl;
    new.api_rate_per_min := f.api_rate_per_min;
    new.bulk_max_urls := f.bulk_max_urls;
  end if;
  return new;
end;
$$;

drop trigger if exists plans_agency_flags on public.plans;
create trigger plans_agency_flags before insert on public.plans
  for each row execute function public.plans_agency_flags();

-- What this user's plan allows. The API reads it for every gated call.
create or replace function public.agency_features(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user;
  select * into pl from public.plans where key = public.effective_plan(p);
  return jsonb_build_object(
    'plan', pl.key,
    'white_label', coalesce(pl.white_label, false),
    'api_access', coalesce(pl.api_access, false),
    'bulk_access', coalesce(pl.bulk_access, false),
    'auth_crawl', coalesce(pl.auth_crawl, false),
    'api_rate_per_min', coalesce(pl.api_rate_per_min, 0),
    'bulk_max_urls', coalesce(pl.bulk_max_urls, 0)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- White-label brand
-- ---------------------------------------------------------------------------

create table public.agency_brands (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  -- A small raster logo as a data URI, so reports and PDFs never fetch a URL.
  logo text check (logo is null or (char_length(logo) <= 220000 and logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$')),
  primary_color text not null default '#1b1d3a' check (primary_color ~ '^#[0-9a-f]{6}$'),
  accent_color text not null default '#8a4fe0' check (accent_color ~ '^#[0-9a-f]{6}$'),
  footer text check (footer is null or char_length(footer) <= 200),
  show_credit boolean not null default false,        -- "Made with designlang" line
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Client reports and their password-protected links
-- ---------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  client_name text check (client_name is null or char_length(client_name) <= 80),
  brand jsonb not null,    -- the brand as it was when the report was made
  data jsonb not null check (pg_column_size(data) <= 262144),
  created_at timestamptz not null default now()
);
create index reports_user_created on public.reports (user_id, created_at desc);
create index reports_project on public.reports (project_id);

create table public.report_links (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- SHA-256 of the 32-byte random token. The token is shown once.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  password_hash text not null,                  -- scrypt, see lib/agency/password.js
  label text check (label is null or char_length(label) <= 60),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  fail_count int not null default 0,
  fail_window_start timestamptz,
  locked_until timestamptz,
  view_count int not null default 0,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index report_links_report on public.report_links (report_id);

-- Start a password attempt. The attempt is counted BEFORE the password is
-- checked, under a row lock, so a burst of parallel guesses cannot all slip in
-- ahead of the counter. Five attempts per 15 minutes, then a 15 minute lock.
-- Returns { state: 'missing' | 'gone' | 'locked' | 'ok', ... }.
create function public.report_link_begin(p_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.report_links;
begin
  select * into l from public.report_links where token_hash = p_hash for update;
  if not found then return jsonb_build_object('state', 'missing'); end if;
  if l.revoked_at is not null or l.expires_at <= now() then
    return jsonb_build_object('state', 'gone');
  end if;
  if l.locked_until is not null and l.locked_until > now() then
    return jsonb_build_object('state', 'locked', 'until', l.locked_until);
  end if;

  if l.fail_window_start is null or l.fail_window_start < now() - interval '15 minutes' then
    l.fail_count := 0;
    l.fail_window_start := now();
  end if;
  if l.fail_count >= 5 then
    update public.report_links set locked_until = now() + interval '15 minutes',
      fail_count = l.fail_count, fail_window_start = l.fail_window_start where id = l.id;
    return jsonb_build_object('state', 'locked', 'until', now() + interval '15 minutes');
  end if;
  update public.report_links set fail_count = l.fail_count + 1, fail_window_start = l.fail_window_start,
    locked_until = null where id = l.id;
  return jsonb_build_object('state', 'ok', 'id', l.id, 'report_id', l.report_id,
    'password_hash', l.password_hash, 'expires_at', l.expires_at);
end;
$$;

-- The right password: give the attempt back and count the view.
create function public.report_link_success(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.report_links
     set fail_count = 0, fail_window_start = null, locked_until = null,
         view_count = view_count + 1, last_viewed_at = now()
   where id = p_id;
$$;

-- The report behind a link that is still live (used for the PDF and for a
-- cookie-authenticated reload). Returns null for a dead link.
create function public.report_for_link(p_hash text) returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('link_id', l.id, 'expires_at', l.expires_at, 'title', r.title,
                            'client_name', r.client_name, 'brand', r.brand, 'data', r.data,
                            'created_at', r.created_at)
    from public.report_links l join public.reports r on r.id = l.report_id
   where l.token_hash = p_hash and l.revoked_at is null and l.expires_at > now();
$$;

-- ---------------------------------------------------------------------------
-- API keys
-- ---------------------------------------------------------------------------

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),   -- SHA-256 of the whole key
  key_prefix text not null check (char_length(key_prefix) <= 12),      -- display only
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index api_keys_user on public.api_keys (user_id) where revoked_at is null;

-- Raises 'plan_required' and 'key_limit' (10 live keys).
create function public.create_api_key(p_user uuid, p_label text, p_hash text, p_prefix text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare f jsonb; n int; kid uuid;
begin
  perform pg_advisory_xact_lock(hashtext('api_keys:' || p_user::text));
  f := public.agency_features(p_user);
  if not (f->>'api_access')::boolean then raise exception 'plan_required'; end if;
  select count(*) into n from public.api_keys where user_id = p_user and revoked_at is null;
  if n >= 10 then raise exception 'key_limit'; end if;
  insert into public.api_keys (user_id, label, key_hash, key_prefix)
    values (p_user, p_label, p_hash, p_prefix) returning id into kid;
  return kid;
end;
$$;

create function public.revoke_api_key(p_user uuid, p_key uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.api_keys set revoked_at = now() where id = p_key and user_id = p_user and revoked_at is null;
  return found;
end;
$$;

-- Authenticate by the hash of the key. Returns
--   { ok: true, key_id, user_id, plan, api_access, api_rate_per_min }
--   { ok: false, reason: 'invalid' | 'revoked' }
-- last_used_at moves at most once a minute, to keep writes down.
create function public.use_api_key(p_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.api_keys; f jsonb;
begin
  select * into k from public.api_keys where key_hash = p_hash;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if k.revoked_at is not null then return jsonb_build_object('ok', false, 'reason', 'revoked'); end if;
  if k.last_used_at is null or k.last_used_at < now() - interval '1 minute' then
    update public.api_keys set last_used_at = now() where id = k.id;
  end if;
  f := public.agency_features(k.user_id);
  return jsonb_build_object('ok', true, 'key_id', k.id, 'user_id', k.user_id, 'plan', f->>'plan',
    'api_access', (f->>'api_access')::boolean, 'api_rate_per_min', (f->>'api_rate_per_min')::int);
end;
$$;

-- ---------------------------------------------------------------------------
-- Authenticated crawling: one encrypted credential per project
-- ---------------------------------------------------------------------------

create table public.project_auth (
  project_id uuid primary key references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  host text not null,                          -- the only host the credential is ever sent to
  kind text not null check (kind in ('basic', 'cookie', 'header')),
  secret text not null,                        -- AES-256-GCM, see lib/agency/crypto.js
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Bulk extraction: batches of URLs that the worker runs one by one
-- ---------------------------------------------------------------------------

create table public.bulk_batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text check (label is null or char_length(label) <= 80),
  total int not null check (total between 1 and 100),
  created_at timestamptz not null default now()
);
create index bulk_batches_user on public.bulk_batches (user_id, created_at desc);

create table public.bulk_jobs (
  id bigint generated always as identity primary key,
  batch_id uuid not null references public.bulk_batches (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null,
  host text not null,
  project_id uuid references public.projects (id) on delete set null,   -- save into this project; null = find or make one
  status text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed', 'skipped')),
  error text,
  error_code text,
  run_id bigint references public.runs (id) on delete set null,
  snapshot_id uuid references public.snapshots (id) on delete set null,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  lease_until timestamptz
);
create index bulk_jobs_batch on public.bulk_jobs (batch_id, id);
create index bulk_jobs_queue on public.bulk_jobs (created_at, id) where status in ('queued', 'running');

alter table public.agency_brands enable row level security;
alter table public.reports       enable row level security;
alter table public.report_links  enable row level security;
alter table public.api_keys      enable row level security;
alter table public.project_auth  enable row level security;
alter table public.bulk_batches  enable row level security;
alter table public.bulk_jobs     enable row level security;

-- Raises 'plan_required', 'too_many', 'queue_full', 'project_not_found'.
-- No credits are spent here: each URL spends one when the worker runs it, and
-- gives it back if the read fails.
create function public.create_bulk_batch(
  p_user uuid, p_urls text[], p_hosts text[], p_project uuid, p_label text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare f jsonb; n int := coalesce(cardinality(p_urls), 0); queued int; bid uuid;
begin
  perform pg_advisory_xact_lock(hashtext('bulk:' || p_user::text));
  f := public.agency_features(p_user);
  if not (f->>'bulk_access')::boolean then raise exception 'plan_required'; end if;
  if n < 1 or n > (f->>'bulk_max_urls')::int or n <> coalesce(cardinality(p_hosts), 0) then
    raise exception 'too_many';
  end if;
  if p_project is not null and not exists (select 1 from public.projects where id = p_project and user_id = p_user) then
    raise exception 'project_not_found';
  end if;
  select count(*) into queued from public.bulk_jobs where user_id = p_user and status in ('queued', 'running');
  if queued + n > 200 then raise exception 'queue_full'; end if;

  insert into public.bulk_batches (user_id, label, total) values (p_user, p_label, n) returning id into bid;
  insert into public.bulk_jobs (batch_id, user_id, url, host, project_id)
    select bid, p_user, u, h, p_project from unnest(p_urls, p_hosts) as t(u, h);
  return bid;
end;
$$;

-- Skip what has not started. Returns how many jobs were skipped.
create function public.cancel_bulk_batch(p_user uuid, p_batch uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.bulk_jobs set status = 'skipped', error = 'Cancelled before it started.', error_code = 'cancelled',
         finished_at = now()
   where batch_id = p_batch and user_id = p_user and status = 'queued';
  get diagnostics n = row_count;
  return n;
end;
$$;

-- The worker's claim. Jobs that were running when a worker died are failed
-- and their credits handed back first. Then up to p_limit queued jobs are
-- leased for 15 minutes, never two at once for the same host (a polite crawl).
create function public.claim_bulk_jobs(p_limit int) returns setof public.bulk_jobs
language plpgsql security definer set search_path = '' as $$
declare stale record; j public.bulk_jobs; taken int := 0;
begin
  for stale in
    update public.bulk_jobs set status = 'failed', error = 'The worker restarted while this was running.',
           error_code = 'interrupted', finished_at = now()
     where status = 'running' and lease_until < now()
    returning id, run_id, snapshot_id
  loop
    if stale.run_id is not null and stale.snapshot_id is null then
      perform public.release_credits(stale.run_id);
    end if;
  end loop;

  for j in
    select * from public.bulk_jobs where status = 'queued' order by created_at, id for update skip locked
  loop
    exit when taken >= p_limit;
    if exists (select 1 from public.bulk_jobs r where r.status = 'running' and r.host = j.host) then
      continue;
    end if;
    update public.bulk_jobs set status = 'running', started_at = now(), attempts = attempts + 1,
           lease_until = now() + interval '15 minutes'
     where id = j.id returning * into j;
    taken := taken + 1;
    return next j;
  end loop;
  return;
end;
$$;

revoke execute on function
  public.agency_features(uuid),
  public.report_link_begin(text), public.report_link_success(uuid), public.report_for_link(text),
  public.create_api_key(uuid, text, text, text), public.revoke_api_key(uuid, uuid), public.use_api_key(text),
  public.create_bulk_batch(uuid, text[], text[], uuid, text), public.cancel_bulk_batch(uuid, uuid),
  public.claim_bulk_jobs(int)
  from public, anon, authenticated;
grant execute on function
  public.agency_features(uuid),
  public.report_link_begin(text), public.report_link_success(uuid), public.report_for_link(text),
  public.create_api_key(uuid, text, text, text), public.revoke_api_key(uuid, uuid), public.use_api_key(text),
  public.create_bulk_batch(uuid, text[], text[], uuid, text), public.cancel_bulk_batch(uuid, uuid),
  public.claim_bulk_jobs(int)
  to service_role;
