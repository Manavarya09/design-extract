-- Deep Crawl: a Pro background job that reads 50 to 200 pages of one site.
--
-- Runs after 20261110000000_plans_and_credits.sql (plans, effective_plan, runs,
-- claim_credits) and 20261110000100_vault.sql (projects, snapshots). The API
-- server creates jobs, the worker claims and finishes them (both service role);
-- users can read their own rows.
--
-- Also adds the plan features that decide who may start a Deep Crawl and which
-- priority lane a user's runs use. Plans added later that leave these NULL get
-- the defaults in plan_features(): any plan except 'free' counts as Pro or
-- higher.

-- ---- plan features ----------------------------------------------------------

alter table public.plans
  add column queue_priority int,        -- lane for interactive runs and jobs; higher goes first
  add column deep_crawl boolean,        -- may start a Deep Crawl
  add column timeout_factor numeric;    -- multiplier on run timeouts for heavy sites

update public.plans set queue_priority = 0, deep_crawl = false, timeout_factor = 1 where key = 'free';
update public.plans set queue_priority = 1, deep_crawl = true,  timeout_factor = 2 where key = 'pro';

create function public.plan_features(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
begin
  select * into p from public.profiles where id = p_user;
  if not found then
    select * into pl from public.plans where key = 'free';
  else
    select * into pl from public.plans where key = public.effective_plan(p);
  end if;
  return jsonb_build_object(
    'plan', pl.key,
    'queue_priority', coalesce(pl.queue_priority, case when pl.key = 'free' then 0 else 1 end),
    'deep_crawl', coalesce(pl.deep_crawl, pl.key <> 'free'),
    'timeout_factor', coalesce(pl.timeout_factor, case when pl.key = 'free' then 1 else 2 end)
  );
end;
$$;

-- ---- deep snapshots ---------------------------------------------------------

-- The merged result of a Deep Crawl is saved in the project as a snapshot with
-- source 'deep'.
alter table public.snapshots drop constraint if exists snapshots_source_check;
alter table public.snapshots
  add constraint snapshots_source_check check (source in ('manual', 'monitor', 'deep'));

-- ---- jobs ---------------------------------------------------------------------

create table public.deep_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null,
  max_pages int not null check (max_pages between 50 and 200),
  units int not null check (units >= 1),            -- credits taken when it was started
  run_id bigint references public.runs (id) on delete set null,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'done', 'failed', 'cancelled')),
  priority int not null default 0,                  -- lane, copied from the plan
  attempts int not null default 0,
  cancel_requested boolean not null default false,
  progress jsonb not null default '{}'::jsonb,      -- { phase, discovered, sampled, done, failed, current, ... }
  report jsonb check (report is null or pg_column_size(report) <= 2097152),
  snapshot_id uuid references public.snapshots (id) on delete set null,
  error text,
  lease_until timestamptz,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

-- One Deep Crawl at a time per user.
create unique index deep_jobs_one_active on public.deep_jobs (user_id) where status in ('queued', 'running');
create index deep_jobs_claim on public.deep_jobs (status, created_at);
create index deep_jobs_project on public.deep_jobs (project_id, created_at desc);

alter table public.deep_jobs enable row level security;
create policy "own deep jobs" on public.deep_jobs for select using (auth.uid() = user_id);

-- The list queries must not drag the report along.
create view public.deep_job_list with (security_invoker = true) as
select id, user_id, project_id, url, max_pages, units, status, progress, snapshot_id, error,
       created_at, started_at, finished_at
  from public.deep_jobs;
revoke all on public.deep_job_list from public, anon;
grant select on public.deep_job_list to authenticated, service_role;

-- Start a job. Raises 'deep_not_allowed' (plan), 'project_not_found',
-- 'project_readonly' (beyond the plan's project count) and 'deep_busy' (the
-- user already has one queued or running). The caller has already taken the
-- credits (p_run, p_units) and gives them back when this raises.
create function public.create_deep_job(
  p_user uuid, p_project uuid, p_url text, p_pages int, p_units int, p_run bigint
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  feat jsonb;
  new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;
  feat := public.plan_features(p_user);
  if not (feat ->> 'deep_crawl')::boolean then
    raise exception 'deep_not_allowed';
  end if;
  if not exists (select 1 from public.projects where id = p_project and user_id = p_user) then
    raise exception 'project_not_found';
  end if;
  if not exists (
    select 1 from (
      select id from public.projects where user_id = p_user
      order by created_at, id
      limit (select pl.max_projects from public.plans pl where pl.key = feat ->> 'plan')
    ) allowed where allowed.id = p_project
  ) then
    raise exception 'project_readonly';
  end if;
  if exists (select 1 from public.deep_jobs where user_id = p_user and status in ('queued', 'running')) then
    raise exception 'deep_busy';
  end if;
  insert into public.deep_jobs (user_id, project_id, url, max_pages, units, run_id, priority)
    values (p_user, p_project, p_url, p_pages, p_units, p_run, (feat ->> 'queue_priority')::int)
    returning id into new_id;
  return new_id;
end;
$$;

-- Hand the worker the next job. Higher lanes go first, but each lane step is
-- worth only ten minutes of waiting, so an older job in a lower lane is never
-- starved. A job whose worker died (lease over) is picked up again, once.
create function public.claim_deep_job(p_lease_minutes int default 45) returns setof public.deep_jobs
language sql security definer set search_path = '' as $$
  update public.deep_jobs j
     set status = 'running',
         attempts = j.attempts + 1,
         started_at = coalesce(j.started_at, now()),
         lease_until = now() + make_interval(mins => p_lease_minutes),
         progress = case when j.status = 'queued' then j.progress else j.progress || '{"retry": true}'::jsonb end
   where j.id = (
     select id from public.deep_jobs
      where (status = 'queued' and not cancel_requested)
         or (status = 'running' and lease_until < now() and attempts < 2 and not cancel_requested)
      order by created_at - make_interval(mins => priority * 10)
      limit 1
      for update skip locked)
  returning j.*;
$$;

-- The worker's heartbeat: store progress, extend the lease, and learn whether
-- the user asked to cancel. Returns the cancel flag.
create function public.touch_deep_job(p_id uuid, p_progress jsonb, p_lease_minutes int default 45) returns boolean
language sql security definer set search_path = '' as $$
  update public.deep_jobs
     set progress = p_progress, lease_until = now() + make_interval(mins => p_lease_minutes)
   where id = p_id and status = 'running'
  returning cancel_requested;
$$;

-- Jobs whose worker died twice are failed. Returns them so the worker can give
-- their credits back.
create function public.fail_stale_deep_jobs() returns table (id uuid, run_id bigint)
language sql security definer set search_path = '' as $$
  update public.deep_jobs
     set status = 'failed', error = 'The worker stopped while this job was running.', finished_at = now()
   where status = 'running' and lease_until < now() and attempts >= 2
  returning deep_jobs.id, deep_jobs.run_id;
$$;

-- Where a queued job stands: 1 is next up. Null when it is not queued.
create function public.deep_queue_position(p_id uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int + 1 from public.deep_jobs o
           where o.status = 'queued'
             and (o.created_at - make_interval(mins => o.priority * 10)) < (j.created_at - make_interval(mins => j.priority * 10)))
    from public.deep_jobs j where j.id = p_id and j.status = 'queued';
$$;

-- A job crawled fewer pages than it reserved: keep the charge to what it used.
-- Only ever lowers the units of a run (and never below 1).
create function public.shrink_run_units(p_run_id bigint, p_units int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.runs;
  cut int;
begin
  select * into r from public.runs where id = p_run_id for update;
  if not found or p_units >= r.units then return; end if;
  p_units := greatest(p_units, 1);
  cut := r.units - p_units;
  update public.runs set units = p_units where id = p_run_id;
  if r.billed_as = 'free' then
    update public.profiles set free_runs_used = greatest(free_runs_used - cut, 0), updated_at = now() where id = r.user_id;
  end if;
end;
$$;

revoke execute on function
  public.plan_features(uuid),
  public.create_deep_job(uuid, uuid, text, int, int, bigint),
  public.claim_deep_job(int),
  public.touch_deep_job(uuid, jsonb, int),
  public.fail_stale_deep_jobs(),
  public.deep_queue_position(uuid),
  public.shrink_run_units(bigint, int)
  from public, anon, authenticated;
grant execute on function
  public.plan_features(uuid),
  public.create_deep_job(uuid, uuid, text, int, int, bigint),
  public.claim_deep_job(int),
  public.touch_deep_job(uuid, jsonb, int),
  public.fail_stale_deep_jobs(),
  public.deep_queue_position(uuid),
  public.shrink_run_units(bigint, int)
  to service_role;
