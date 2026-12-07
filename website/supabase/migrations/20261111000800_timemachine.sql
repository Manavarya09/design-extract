-- Design Time Machine: how a site's design evolved, read from the Internet
-- Archive's Wayback Machine. A Pro background job.
--
-- Applies after 20261110000000_plans_and_credits.sql (claim_credits, plans),
-- 20261110000100_vault.sql (projects, snapshots, save_snapshot) and
-- 20261110000200_monitors.sql (the worker). As everywhere else the API server
-- and the worker are the only writers (service role); a user can read their
-- own rows.
--
-- A job reads up to 20 archived captures of one page, one per quarter or year.
-- Each capture becomes an ordinary Vault snapshot (source 'archive') in a
-- project of its own ("<host> history"), so the existing compare view works on
-- any two points. The timeline row keeps the small summary the history page
-- draws from: palette, type, scores, the diff to the previous capture and the
-- rebrand verdicts. Credits are 1 per capture, claimed up front; captures that
-- could not be read are refunded when the job finishes.

-- 'archive' joins 'manual' and 'monitor' as a snapshot source.
alter table public.snapshots drop constraint if exists snapshots_source_check;
alter table public.snapshots add constraint snapshots_source_check
  check (source in ('manual', 'monitor', 'archive'));

create table public.timemachine_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null,                       -- the page whose history is read
  host text not null,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'done', 'failed')),
  picks jsonb not null,                    -- [{ ts, original, date }] chosen up front, oldest first
  params jsonb not null default '{}'::jsonb, -- { max, cadence, from, to }
  credits int not null check (credits between 1 and 20),
  run_id bigint references public.runs (id) on delete set null,
  timeline jsonb not null default '[]'::jsonb, -- one entry per pick, filled in as the worker goes
  rebrands jsonb not null default '[]'::jsonb,
  summary jsonb,
  done_count int not null default 0,
  failed_count int not null default 0,
  lease_until timestamptz,                 -- a crashed worker's job comes back when this passes
  attempts int not null default 0,
  error text,
  share_token text unique,                 -- 22 chars of base64url; null = not shared
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
create index timemachine_jobs_user on public.timemachine_jobs (user_id, created_at desc);
create index timemachine_jobs_project on public.timemachine_jobs (project_id, created_at desc);
create index timemachine_jobs_due on public.timemachine_jobs (created_at) where status in ('queued', 'running');

alter table public.timemachine_jobs enable row level security;
create policy "own timemachine jobs" on public.timemachine_jobs for select using (auth.uid() = user_id);
-- No write policies. A public share page is served by the API after it checks share_token.

-- Start a job. One locked step: Pro only, one running job at a time, the
-- project for "<host> history" (created if needed, which can raise
-- 'project_limit'), and the credits (1 per capture). Returns jsonb:
--   { started: true, job_id, project_id, used, limit }
--   { started: false, reason: 'quota' | 'denied', used, limit }
-- Raises 'pro_only', 'job_running', 'bad_picks'.
create function public.create_timemachine_job(
  p_user uuid, p_url text, p_host text, p_picks jsonb, p_params jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  n int;
  proj uuid;
  claim jsonb;
  new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;   -- serialises this user's writes

  if not public.has_paid_access(p) then raise exception 'pro_only'; end if;
  if exists (select 1 from public.timemachine_jobs where user_id = p_user and status in ('queued', 'running')) then
    raise exception 'job_running';
  end if;
  n := coalesce(jsonb_array_length(p_picks), 0);
  if n < 2 or n > 20 then raise exception 'bad_picks'; end if;

  select id into proj from public.projects
    where user_id = p_user and lower(name) = lower(left(p_host || ' history', 80));
  if proj is null then
    proj := public.create_project(p_user, left(p_host || ' history', 80), 'https://' || p_host || '/');
  end if;

  claim := public.claim_credits(p_user, 'timemachine', left(p_url, 2048), n, 'web');
  if claim->>'billed' not in ('free', 'paid') then
    return jsonb_build_object('started', false, 'reason', claim->>'billed',
                              'used', claim->'used', 'limit', claim->'limit');
  end if;

  insert into public.timemachine_jobs (user_id, project_id, url, host, picks, params, credits, run_id)
    values (p_user, proj, p_url, p_host, p_picks, coalesce(p_params, '{}'::jsonb), n, (claim->>'run_id')::bigint)
    returning id into new_id;
  return jsonb_build_object('started', true, 'job_id', new_id, 'project_id', proj,
                            'used', claim->'used', 'limit', claim->'limit');
end;
$$;

-- Lease-based claim, like claim_due_monitors: one job, 15 minutes. The worker
-- renews the lease after each capture, so only a dead worker's job comes back.
-- A job that has been claimed 4 times is failed instead of looping forever.
create function public.claim_timemachine_job() returns setof public.timemachine_jobs
language plpgsql security definer set search_path = '' as $$
declare
  j public.timemachine_jobs;
begin
  update public.timemachine_jobs set status = 'failed', finished_at = now(),
         error = 'The worker stopped several times while reading this history.'
   where status = 'running' and lease_until < now() and attempts >= 4;

  select * into j from public.timemachine_jobs
   where (status = 'queued' or (status = 'running' and lease_until < now())) and attempts < 4
   order by created_at limit 1 for update skip locked;
  if not found then return; end if;

  update public.timemachine_jobs
     set status = 'running', attempts = attempts + 1, lease_until = now() + interval '15 minutes',
         started_at = coalesce(started_at, now())
   where id = j.id returning * into j;
  return next j;
end;
$$;

-- Give back credits for captures that could not be read. Never refunds more
-- than the run took.
create function public.refund_credits(p_run_id bigint, p_units int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.runs;
  give int;
begin
  select * into r from public.runs where id = p_run_id for update;
  if not found then return; end if;
  give := least(greatest(p_units, 0), r.units);
  if give = 0 then return; end if;
  update public.runs set units = units - give where id = p_run_id;
  if r.billed_as = 'free' then
    update public.profiles
      set free_runs_used = greatest(free_runs_used - give, 0), updated_at = now()
      where id = r.user_id;
  end if;
end;
$$;

revoke execute on function
  public.create_timemachine_job(uuid, text, text, jsonb, jsonb),
  public.claim_timemachine_job(),
  public.refund_credits(bigint, int)
  from public, anon, authenticated;
grant execute on function
  public.create_timemachine_job(uuid, text, text, jsonb, jsonb),
  public.claim_timemachine_job(),
  public.refund_credits(bigint, int)
  to service_role;
