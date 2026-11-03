-- First-run onboarding, email preferences and email de-duplication.
--
-- onboarding:  the welcome flow's progress, written by the API server only
--              (see lib/onboarding.js for the shape).
-- email_prefs: { "usage_summary": false, "credit_warning": false } switches off
--              the optional emails. Transactional mail (welcome, billing,
--              out of credits) has no switch.
-- email_sent:  { "<kind>": "<period>" } so a once-a-month email goes out once.
--
-- Users can read their own row through the existing profile policy; nobody but
-- the service role can write these, because profiles has no update policy.

alter table public.profiles
  add column onboarding jsonb not null default '{}'::jsonb,
  add column email_prefs jsonb not null default '{}'::jsonb,
  add column email_sent jsonb not null default '{}'::jsonb;

-- Take the slot for (user, kind, period) in one locked step. Returns true for
-- the caller that got it, false when that period was already emailed.
create function public.claim_email_slot(p_user uuid, p_kind text, p_period text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  got int;
begin
  update public.profiles
     set email_sent = jsonb_set(email_sent, array[p_kind], to_jsonb(p_period), true)
   where id = p_user and email_sent ->> p_kind is distinct from p_period;
  get diagnostics got = row_count;
  return got > 0;
end;
$$;

-- Hand the slot back when the send failed, so the next run retries it.
create function public.release_email_slot(p_user uuid, p_kind text, p_period text) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set email_sent = email_sent - p_kind
   where id = p_user and email_sent ->> p_kind = p_period;
$$;

-- Credits spent per user, tool and source in [p_from, p_to), for the monthly
-- usage summary.
create function public.monthly_usage(p_from timestamptz, p_to timestamptz)
returns table (user_id uuid, tool text, source text, runs bigint, units bigint)
language sql stable security definer set search_path = '' as $$
  select r.user_id, r.tool, r.source, count(*), coalesce(sum(r.units), 0)::bigint
    from public.runs r
   where r.created_at >= p_from and r.created_at < p_to and r.billed_as = 'paid'
   group by r.user_id, r.tool, r.source;
$$;

-- Credits spent per day for one user in [p_from, p_to), UTC days, for the usage
-- page's chart. Tool and source are kept so the page can break them down.
create function public.daily_usage(p_user uuid, p_from timestamptz, p_to timestamptz)
returns table (day date, tool text, source text, runs bigint, units bigint)
language sql stable security definer set search_path = '' as $$
  select (r.created_at at time zone 'utc')::date, r.tool, r.source, count(*), coalesce(sum(r.units), 0)::bigint
    from public.runs r
   where r.user_id = p_user and r.created_at >= p_from and r.created_at < p_to
   group by 1, r.tool, r.source
   order by 1;
$$;

revoke execute on function
  public.claim_email_slot(uuid, text, text),
  public.release_email_slot(uuid, text, text),
  public.monthly_usage(timestamptz, timestamptz),
  public.daily_usage(uuid, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function
  public.claim_email_slot(uuid, text, text),
  public.release_email_slot(uuid, text, text),
  public.monthly_usage(timestamptz, timestamptz),
  public.daily_usage(uuid, timestamptz, timestamptz)
  to service_role;
