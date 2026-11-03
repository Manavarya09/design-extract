-- Plans, credits and usage metering for designlang.app.
--
-- Adds a plans table (limits live in rows, not in JS), a paid_plan on the
-- profile that the Dodo webhook sets, and claim_credits/release_credits, which
-- replace claim_run/release_run for the API. claim_run and release_run are
-- left in place and unused; a later migration drops them.
--
-- Decisions of 3 November 2026: Pro is $9/month or $90/year with 200 credits a
-- month, 10 projects and 10 monitors. Free accounts get 3 lifetime live runs.
-- There is no $5 cohort, so there is no pro_legacy plan.

create table public.plans (
  key text primary key,                      -- 'free' | 'pro'
  monthly_credits int,                       -- null = none (free uses lifetime)
  lifetime_credits int,                      -- free: 3
  max_projects int not null,
  max_snapshots_per_project int not null,
  max_monitors int not null,
  min_monitor_interval_hours int not null,
  screenshot_retention_days int not null
);

insert into public.plans values
  ('free', null, 3,    1,  5,   0,  0,  30),
  ('pro',  200,  null, 10, 100, 10, 24, 90);

alter table public.plans enable row level security;
create policy "plans are public" on public.plans for select using (true);

-- Set by the Dodo webhook from the subscription's product.
alter table public.profiles
  add column paid_plan text references public.plans (key),
  add column billing_interval text check (billing_interval in ('month', 'year'));

-- The plan a profile gets right now. Cancelled subscriptions keep the paid plan
-- until current_period_end (has_paid_access), then fall back to free.
create function public.effective_plan(p public.profiles) returns text
language sql stable as $$
  select case when public.has_paid_access(p) then coalesce(p.paid_plan, 'pro') else 'free' end;
$$;

-- Start of the current credit month, in UTC whatever the session time zone.
create function public.credit_period_start() returns timestamptz
language sql stable as $$
  select date_trunc('month', now() at time zone 'utc') at time zone 'utc';
$$;

alter table public.runs
  add column units int not null default 1 check (units >= 0),
  add column source text not null default 'web' check (source in ('web', 'monitor', 'api'));

-- Spend p_units credits in one locked step. Returns jsonb:
--   { billed: 'free' | 'paid' | 'denied' | 'quota', run_id, used, limit }
-- 'denied': free credits are gone (or a Free account asked for a monitor run).
-- 'quota':  a Pro account has spent this month's credits.
-- No run is recorded for 'denied' or 'quota'.
create function public.claim_credits(
  p_user uuid, p_tool text, p_url text, p_units int default 1, p_source text default 'web'
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
  used int;
  lim int;
  run bigint;
begin
  if p_units is null or p_units < 1 then
    raise exception 'p_units must be at least 1';
  end if;

  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  -- The row lock serialises two tabs and the worker for the same user.
  select * into p from public.profiles where id = p_user for update;
  select * into pl from public.plans where key = public.effective_plan(p);
  if pl.key is null then
    raise exception 'no plan row for %', public.effective_plan(p);
  end if;

  if public.has_paid_access(p) then
    lim := coalesce(pl.monthly_credits, 0);
    select coalesce(sum(units), 0) into used from public.runs
      where user_id = p_user and billed_as = 'paid' and created_at >= public.credit_period_start();
    if used + p_units > lim then
      return jsonb_build_object('billed', 'quota', 'used', used, 'limit', lim);
    end if;
    insert into public.runs (user_id, tool, url, billed_as, units, source)
      values (p_user, p_tool, p_url, 'paid', p_units, p_source) returning id into run;
    return jsonb_build_object('billed', 'paid', 'run_id', run, 'used', used + p_units, 'limit', lim);
  end if;

  lim := coalesce(pl.lifetime_credits, 0);
  if p_source <> 'web' or p.free_runs_used + p_units > lim then
    return jsonb_build_object('billed', 'denied', 'used', p.free_runs_used, 'limit', lim);
  end if;
  update public.profiles set free_runs_used = free_runs_used + p_units, updated_at = now()
    where id = p_user;
  insert into public.runs (user_id, tool, url, billed_as, units, source)
    values (p_user, p_tool, p_url, 'free', p_units, p_source) returning id into run;
  return jsonb_build_object('billed', 'free', 'run_id', run, 'used', p.free_runs_used + p_units, 'limit', lim);
end;
$$;

-- Give back exactly the credits one run took, by run id (not "newest matching
-- row", which could refund the wrong run when runs overlap).
create function public.release_credits(p_run_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.runs;
begin
  delete from public.runs where id = p_run_id returning * into r;
  if r.billed_as = 'free' then
    update public.profiles
      set free_runs_used = greatest(free_runs_used - r.units, 0), updated_at = now()
      where id = r.user_id;
  end if;
end;
$$;

revoke execute on function public.claim_credits(uuid, text, text, int, text), public.release_credits(bigint)
  from public, anon, authenticated;
grant execute on function public.claim_credits(uuid, text, text, int, text), public.release_credits(bigint)
  to service_role;

-- What the UI shows: credits left for the signed-in user. security_invoker
-- makes the view read profiles, runs and plans as the caller, so the existing
-- row-level policies decide what is visible (a user sees only their own row).
create view public.credit_status with (security_invoker = true) as
select
  p.id as user_id,
  pl.key as plan,
  public.has_paid_access(p) as monthly,
  p.billing_interval,
  case when public.has_paid_access(p) then coalesce(pl.monthly_credits, 0)
       else coalesce(pl.lifetime_credits, 0) end as credits_limit,
  case when public.has_paid_access(p) then
         coalesce((select sum(r.units) from public.runs r
                    where r.user_id = p.id and r.billed_as = 'paid'
                      and r.created_at >= public.credit_period_start()), 0)
       else p.free_runs_used end as credits_used,
  case when public.has_paid_access(p) then public.credit_period_start() + interval '1 month' end as resets_at,
  pl.max_projects,
  pl.max_monitors
from public.profiles p
join public.plans pl on pl.key = public.effective_plan(p);

revoke all on public.credit_status from public, anon;
grant select on public.credit_status to authenticated, service_role;

-- Webhook ids already applied, so a replayed Dodo delivery can't undo a later
-- change. The API server is the only writer; no policies means no user access.
create table public.webhook_events (
  id text primary key,
  received_at timestamptz not null default now()
);
alter table public.webhook_events enable row level security;
