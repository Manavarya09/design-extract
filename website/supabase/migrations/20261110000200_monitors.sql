-- Monitors, checks, alerts and the worker's housekeeping (Stream E).
--
-- Applies after 20261110000000_plans_and_credits.sql (plans, effective_plan,
-- claim_credits) and 20261110000100_vault.sql (projects, snapshots,
-- save_snapshot). As everywhere else, the API server and the worker are the
-- only writers (service role); users get select on their own rows.

create table public.monitors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  url text not null,
  interval_hours int not null check (interval_hours in (24, 72, 168)),
  min_severity text not null default 'minor' check (min_severity in ('major', 'minor')),
  notify_email boolean not null default true,
  webhook_url text,                                    -- stretch
  status text not null default 'active'
    check (status in ('active', 'paused', 'failing', 'quota')),
  next_run_at timestamptz not null default now(),
  last_checked_at timestamptz,
  last_snapshot_id uuid references public.snapshots (id) on delete set null,
  pending jsonb,                -- unconfirmed candidate: { at, changes[] }
  consecutive_failures int not null default 0,
  failing_since timestamptz,    -- first failure of the current streak; 14 days pauses
  last_error text,
  created_at timestamptz not null default now()
);
-- 'failing' monitors keep being retried, so they can recover on their own.
create index monitors_due on public.monitors (next_run_at) where status in ('active', 'failing');
create unique index monitors_user_project_url on public.monitors (user_id, project_id, url);
create index monitors_user on public.monitors (user_id);

create table public.monitor_checks (
  id bigint generated always as identity primary key,
  monitor_id uuid not null references public.monitors (id) on delete cascade,
  checked_at timestamptz not null default now(),
  outcome text not null check (outcome in ('unchanged', 'pending', 'changed', 'suppressed', 'failed')),
  drift_score numeric(5, 2),
  snapshot_id uuid references public.snapshots (id) on delete set null,
  -- Every change key this check saw, confirmed or not. The worker marks a key
  -- volatile when it shows up in 3 of the last 6 checks.
  change_keys text[] not null default '{}',
  note text                                            -- e.g. 'primary color flapped in 3 of last 6'
);
create index monitor_checks_m on public.monitor_checks (monitor_id, checked_at desc);

create table public.alerts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  monitor_id uuid not null references public.monitors (id) on delete cascade,
  from_snapshot uuid not null references public.snapshots (id) on delete cascade,
  to_snapshot uuid not null references public.snapshots (id) on delete cascade,
  severity text not null,
  summary jsonb not null,                              -- top changes, for the email and the UI
  emailed_at timestamptz,                              -- null = waiting for the daily digest
  created_at timestamptz not null default now()
);
create index alerts_waiting on public.alerts (user_id) where emailed_at is null;

-- One row per background job: { key, value } such as the date of the last
-- digest or the count of emails sent today. Worker only.
create table public.worker_state (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.monitors       enable row level security;
alter table public.monitor_checks enable row level security;
alter table public.alerts         enable row level security;
alter table public.worker_state   enable row level security;
create policy "own monitors" on public.monitors for select using (auth.uid() = user_id);
create policy "own alerts"   on public.alerts   for select using (auth.uid() = user_id);
create policy "own checks"   on public.monitor_checks for select using (
  exists (select 1 from public.monitors m where m.id = monitor_id and m.user_id = auth.uid()));
-- worker_state has no policies: only the service role can touch it.

-- Lease-based claim: a crashed worker's monitor comes back after 30 minutes.
-- FOR UPDATE SKIP LOCKED lets two workers (or a restart overlapping the old
-- process) pick different rows and never the same one.
create function public.claim_due_monitors(p_limit int) returns setof public.monitors
language sql security definer set search_path = '' as $$
  update public.monitors set next_run_at = now() + interval '30 minutes'
   where id in (select id from public.monitors
                 where status in ('active', 'failing') and next_run_at <= now()
                 order by next_run_at limit p_limit for update skip locked)
  returning *;
$$;
revoke execute on function public.claim_due_monitors(int) from public, anon, authenticated;
grant  execute on function public.claim_due_monitors(int) to service_role;

-- What the monitors page needs to know about the caller's plan.
create function public.monitor_limits(p_user uuid)
returns table (plan text, max_monitors int, min_interval_hours int, monitors int)
language sql stable security definer set search_path = '' as $$
  select pl.key, pl.max_monitors, pl.min_monitor_interval_hours,
         (select count(*)::int from public.monitors m where m.user_id = p_user)
    from public.profiles p
    join public.plans pl on pl.key = public.effective_plan(p)
   where p.id = p_user;
$$;
revoke execute on function public.monitor_limits(uuid) from public, anon, authenticated;
grant  execute on function public.monitor_limits(uuid) to service_role;

-- Enforces max_monitors and min_monitor_interval_hours under a lock on the
-- profile, so two tabs cannot overshoot. Raises 'monitor_limit',
-- 'interval_too_short', 'bad_interval', 'project_not_found'.
create function public.create_monitor(p_user uuid, p_project uuid, p_url text,
                                      p_interval_hours int, p_min_severity text default 'minor')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles; pl public.plans; n int; new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;
  select * into pl from public.plans where key = public.effective_plan(p);

  if pl.max_monitors <= 0 then raise exception 'monitor_limit'; end if;
  if p_interval_hours not in (24, 72, 168) then raise exception 'bad_interval'; end if;
  if p_interval_hours < pl.min_monitor_interval_hours then raise exception 'interval_too_short'; end if;
  if not exists (select 1 from public.projects where id = p_project and user_id = p_user) then
    raise exception 'project_not_found';
  end if;
  -- Every monitor counts, paused ones too, so pausing and re-adding cannot
  -- grow the list past the plan (this also covers the running count).
  select count(*) into n from public.monitors where user_id = p_user;
  if n >= pl.max_monitors then raise exception 'monitor_limit'; end if;

  insert into public.monitors (user_id, project_id, url, interval_hours, min_severity)
    values (p_user, p_project, p_url, p_interval_hours, coalesce(p_min_severity, 'minor'))
    returning id into new_id;
  return new_id;
end $$;
revoke execute on function public.create_monitor(uuid, uuid, text, int, text) from public, anon, authenticated;
grant  execute on function public.create_monitor(uuid, uuid, text, int, text) to service_role;

-- Pause, resume or retune a monitor. Resuming needs a plan that still allows
-- monitors (a downgraded account cannot turn them back on). Null arguments
-- leave a field as it is. Raises 'monitor_not_found', plus the errors above.
create function public.update_monitor(p_user uuid, p_id uuid,
                                      p_status text default null, p_interval_hours int default null,
                                      p_min_severity text default null, p_notify_email boolean default null)
returns public.monitors language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles; pl public.plans; m public.monitors; n int;
begin
  select * into p from public.profiles where id = p_user for update;
  select * into m from public.monitors where id = p_id and user_id = p_user for update;
  if m.id is null then raise exception 'monitor_not_found'; end if;
  select * into pl from public.plans where key = public.effective_plan(p);

  if p_status is not null and p_status not in ('active', 'paused') then raise exception 'bad_status'; end if;
  if p_interval_hours is not null and p_interval_hours not in (24, 72, 168) then raise exception 'bad_interval'; end if;
  -- Turning a monitor on (from paused, failing-paused or quota) is checked
  -- like creating one: the plan must allow monitors, the interval must still
  -- meet the plan minimum, and the other running monitors must leave room.
  if p_status = 'active' and m.status <> 'active' then
    if pl.max_monitors <= 0 then raise exception 'monitor_limit'; end if;
    select count(*) into n from public.monitors
      where user_id = p_user and id <> p_id and status in ('active', 'failing');
    if n >= pl.max_monitors then raise exception 'monitor_limit'; end if;
  end if;
  if (p_interval_hours is not null or (p_status = 'active' and m.status <> 'active'))
     and coalesce(p_interval_hours, m.interval_hours) < pl.min_monitor_interval_hours then
    raise exception 'interval_too_short';
  end if;

  update public.monitors set
    interval_hours = coalesce(p_interval_hours, interval_hours),
    min_severity   = coalesce(p_min_severity, min_severity),
    notify_email   = coalesce(p_notify_email, notify_email),
    status         = coalesce(p_status, status),
    -- Coming back to life: a clean slate and an immediate check.
    next_run_at    = case when p_status = 'active' and status <> 'active' then now() else next_run_at end,
    consecutive_failures = case when p_status = 'active' and status <> 'active' then 0 else consecutive_failures end,
    failing_since  = case when p_status = 'active' and status <> 'active' then null else failing_since end,
    pending        = case when p_status is not null and p_status <> status then null else pending end,
    last_error     = case when p_status = 'active' and status <> 'active' then null else last_error end
   where id = p_id
   returning * into m;
  return m;
end $$;
revoke execute on function public.update_monitor(uuid, uuid, text, int, text, boolean) from public, anon, authenticated;
grant  execute on function public.update_monitor(uuid, uuid, text, int, text, boolean) to service_role;

-- Housekeeping for the worker's nightly job.
create function public.prune_monitor_checks() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.monitor_checks where checked_at < now() - interval '90 days';
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.prune_monitor_checks() from public, anon, authenticated;
grant  execute on function public.prune_monitor_checks() to service_role;

-- Size of the database, for the 350 MB warning (Supabase free tier is 500 MB).
create function public.db_size_bytes() returns bigint
language sql stable security definer set search_path = '' as $$
  select pg_database_size(current_database());
$$;
revoke execute on function public.db_size_bytes() from public, anon, authenticated;
grant  execute on function public.db_size_bytes() to service_role;

-- Snapshots whose screenshot is past its owner's retention (30 days Free, 90
-- days Pro). Pinned snapshots are kept. The sweeper deletes the files.
create function public.expired_screenshot_ids(p_limit int default 500) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select s.id
    from public.snapshots s
    join public.profiles p on p.id = s.user_id
    join public.plans pl on pl.key = public.effective_plan(p)
   where s.has_screenshot and not s.pinned
     and s.created_at < now() - make_interval(days => pl.screenshot_retention_days)
   limit p_limit;
$$;
revoke execute on function public.expired_screenshot_ids(int) from public, anon, authenticated;
grant  execute on function public.expired_screenshot_ids(int) to service_role;
