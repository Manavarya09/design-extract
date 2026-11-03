-- Market Intel: watchlists of competitors (and optionally your own site),
-- daily captures of their key pages, confirmed changes, and the Monday brief.
--
-- Applies after 20261111000200_workspaces.sql (workspaces, members,
-- workspace_plan_key, is_ws_member). Watchlists belong to a workspace, so a
-- Team or Agency workspace shares one competitor allowance; a personal
-- workspace uses its owner's plan.
--
-- Limits (keep in step with JOB_LIMITS in website/lib/plan.js and
-- website/lib/intel/plan.js; intel-plan.test.js reads this file):
--   free 0 competitors, pro 5, team 20, agency 100; checked every 24 hours.
-- Competitor watching is not paid in credits.
--
-- As everywhere else, the API server and the worker (service role) are the
-- only writers. Members of the workspace can read their rows (RLS). A brief
-- shared by link is served by the API, never through these policies.

-- ---- limits --------------------------------------------------------------------

create function public.intel_plan_limits(p_key text)
returns table (competitors int, check_hours int, watchlists int, lane int, white_label boolean)
language sql immutable as $$
  select t.competitors, t.check_hours, t.watchlists, t.lane, t.white_label from (values
    ('free',     0, null::int,  0, 0, false),
    ('pro',      5, 24,         2, 1, false),
    ('team',    20, 24,        10, 2, false),
    ('agency', 100, 24,        50, 3, true)
  ) as t(key, competitors, check_hours, watchlists, lane, white_label)
  where t.key = coalesce(p_key, 'free');
$$;

-- ---- tables ----------------------------------------------------------------------

create table public.intel_watchlists (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,      -- who made it; briefs are addressed to them
  name text not null check (char_length(name) between 1 and 60),
  brief_email boolean not null default true,
  brief_slack boolean not null default true,
  instant_alerts boolean not null default true,
  last_brief_week text,                                                     -- "2026-W46"
  created_at timestamptz not null default now()
);
create index intel_watchlists_ws on public.intel_watchlists (workspace_id);

create table public.intel_competitors (
  id uuid primary key default gen_random_uuid(),
  watchlist_id uuid not null references public.intel_watchlists (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  url text not null check (url ~ '^https?://[^/]+$'),                       -- the origin
  host text not null,
  name text not null check (char_length(name) between 1 and 60),
  role text not null default 'competitor' check (role in ('competitor', 'own')),
  pages jsonb not null default '[]'::jsonb,                                 -- [{ kind, url, source }], at most 8
  pages_at timestamptz,
  sitemap_paths jsonb,                                                      -- last sitemap read, for the diff
  status text not null default 'active' check (status in ('active', 'failing', 'paused', 'blocked')),
  next_run_at timestamptz not null default now(),
  lease_until timestamptz,
  consecutive_failures int not null default 0,
  last_checked_at timestamptz,
  last_error text,
  baseline_capture uuid,
  pending jsonb,                                                            -- confirm.js state
  history jsonb not null default '[]'::jsonb,                               -- last 6 watch values, for volatility
  created_at timestamptz not null default now()
);
create unique index intel_competitors_host on public.intel_competitors (watchlist_id, host);
create unique index intel_competitors_one_own on public.intel_competitors (watchlist_id) where role = 'own';
create index intel_competitors_due on public.intel_competitors (next_run_at) where status in ('active', 'failing');
create index intel_competitors_ws on public.intel_competitors (workspace_id);

create table public.intel_captures (
  id uuid primary key default gen_random_uuid(),
  competitor_id uuid not null references public.intel_competitors (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  kind text not null default 'scheduled' check (kind in ('scheduled', 'confirm')),
  data jsonb not null,
  shots text[] not null default '{}',                                       -- page kinds with a screenshot on disk
  captured_at timestamptz not null default now()
);
create index intel_captures_competitor on public.intel_captures (competitor_id, captured_at desc);

create table public.intel_changes (
  id uuid primary key default gen_random_uuid(),
  competitor_id uuid not null references public.intel_competitors (id) on delete cascade,
  watchlist_id uuid not null references public.intel_watchlists (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  key text not null,
  category text not null check (category in ('design', 'content', 'pricing', 'tech', 'launch')),
  kind text not null,
  severity text not null check (severity in ('high', 'medium', 'low')),
  confidence numeric(4, 2) not null check (confidence between 0 and 1),
  importance int not null default 0,
  page text,
  url text,
  from_value jsonb,
  to_value jsonb,
  facts jsonb not null default '{}'::jsonb,
  region jsonb,
  confirmations int not null default 0,
  before_capture uuid references public.intel_captures (id) on delete set null,
  after_capture uuid references public.intel_captures (id) on delete set null,
  shots jsonb not null default '{}'::jsonb,                                 -- { before: bool, after: bool }
  detected_at timestamptz not null,
  confirmed_at timestamptz not null default now(),
  alerted_at timestamptz
);
create index intel_changes_watchlist on public.intel_changes (watchlist_id, confirmed_at desc);
create index intel_changes_competitor on public.intel_changes (competitor_id, confirmed_at desc);

-- The dashboard's "this week's brief" card reads title, url, change_count and
-- created_at by user_id (website/lib/dashboard/jobs.js).
create table public.intel_briefs (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{22}$'),                  -- unguessable, also the share link
  watchlist_id uuid not null references public.intel_watchlists (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  week text not null,
  title text not null,
  url text not null,
  change_count int not null default 0,
  data jsonb not null,
  public boolean not null default false,                                    -- readable by anyone with the link
  cost_usd numeric(10, 6) not null default 0,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  model text,
  emailed_at timestamptz,
  slacked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index intel_briefs_week on public.intel_briefs (watchlist_id, week);
create index intel_briefs_user on public.intel_briefs (user_id, created_at desc);

-- ---- row level security --------------------------------------------------------

alter table public.intel_watchlists  enable row level security;
alter table public.intel_competitors enable row level security;
alter table public.intel_captures    enable row level security;
alter table public.intel_changes     enable row level security;
alter table public.intel_briefs      enable row level security;
create policy "members read watchlists"  on public.intel_watchlists  for select using (public.is_ws_member(workspace_id));
create policy "members read competitors" on public.intel_competitors for select using (public.is_ws_member(workspace_id));
create policy "members read changes"     on public.intel_changes     for select using (public.is_ws_member(workspace_id));
create policy "members read briefs"      on public.intel_briefs      for select using (public.is_ws_member(workspace_id));
-- intel_captures has no policy: raw captures are only read through the API.
-- No insert, update or delete policies anywhere: every write goes through the API or the worker.

-- ---- functions -------------------------------------------------------------------

-- The workspace's allowance and what it uses.
create function public.intel_limits(p_ws uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare k text := public.workspace_plan_key(p_ws); l record;
begin
  select * into l from public.intel_plan_limits(k);
  return jsonb_build_object(
    'plan', coalesce(k, 'free'),
    'competitors', l.competitors,
    'used', (select count(*) from public.intel_competitors where workspace_id = p_ws and role = 'competitor'),
    'check_hours', l.check_hours,
    'watchlists', l.watchlists,
    'watchlists_used', (select count(*) from public.intel_watchlists where workspace_id = p_ws),
    'lane', l.lane,
    'white_label', l.white_label);
end $$;

-- Raises 'not_member', 'pro_only', 'watchlist_limit', 'bad_name'.
create function public.create_intel_watchlist(p_user uuid, p_ws uuid, p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare nm text := trim(coalesce(p_name, '')); l record; new_id uuid;
begin
  if not public.has_ws_role(p_ws, p_user, 'editor') then raise exception 'not_member'; end if;
  if char_length(nm) not between 1 and 60 then raise exception 'bad_name'; end if;
  perform 1 from public.workspaces w where w.id = p_ws for update;            -- serialise this workspace's writes
  select * into l from public.intel_plan_limits(public.workspace_plan_key(p_ws));
  if l.competitors = 0 then raise exception 'pro_only'; end if;
  if (select count(*) from public.intel_watchlists where workspace_id = p_ws) >= l.watchlists then raise exception 'watchlist_limit'; end if;
  insert into public.intel_watchlists (workspace_id, user_id, name) values (p_ws, p_user, nm) returning intel_watchlists.id into new_id;
  return new_id;
end $$;

-- Add a site. Your own site is free (one per watchlist); competitors count
-- against the workspace's allowance. Raises 'not_member', 'watchlist_not_found',
-- 'pro_only', 'competitor_limit', 'own_exists', 'duplicate'.
create function public.add_intel_site(p_user uuid, p_watchlist uuid, p_url text, p_host text, p_name text, p_role text default 'competitor')
returns uuid language plpgsql security definer set search_path = '' as $$
declare w public.intel_watchlists; l record; new_id uuid;
begin
  select * into w from public.intel_watchlists where intel_watchlists.id = p_watchlist;
  if not found then raise exception 'watchlist_not_found'; end if;
  if not public.has_ws_role(w.workspace_id, p_user, 'editor') then raise exception 'not_member'; end if;
  perform 1 from public.workspaces where workspaces.id = w.workspace_id for update;
  select * into l from public.intel_plan_limits(public.workspace_plan_key(w.workspace_id));
  if l.competitors = 0 then raise exception 'pro_only'; end if;
  if p_role = 'own' then
    if exists (select 1 from public.intel_competitors where watchlist_id = p_watchlist and role = 'own') then raise exception 'own_exists'; end if;
  elsif (select count(*) from public.intel_competitors where workspace_id = w.workspace_id and role = 'competitor') >= l.competitors then
    raise exception 'competitor_limit';
  end if;
  if exists (select 1 from public.intel_competitors where watchlist_id = p_watchlist and host = lower(p_host)) then raise exception 'duplicate'; end if;
  insert into public.intel_competitors (watchlist_id, workspace_id, url, host, name, role)
    values (p_watchlist, w.workspace_id, p_url, lower(p_host), left(coalesce(nullif(trim(p_name), ''), lower(p_host)), 60), coalesce(p_role, 'competitor'))
    returning intel_competitors.id into new_id;
  return new_id;
end $$;

-- Is this site inside its workspace's allowance? Your own site always is.
-- After a downgrade only the oldest N competitors (N = the new plan's
-- allowance) are checked and briefed; the rest stay saved and come back on
-- an upgrade.
create function public.intel_within_cap(p_competitor uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when c.role = 'own' then l.competitors > 0
    else (select count(*) from public.intel_competitors x
           where x.workspace_id = c.workspace_id and x.role = 'competitor'
             and (x.created_at, x.id) < (c.created_at, c.id)) < l.competitors
  end
  from public.intel_competitors c
  cross join lateral public.intel_plan_limits(public.workspace_plan_key(c.workspace_id)) l
  where c.id = p_competitor;
$$;

-- The worker's claim: due competitors whose workspace still has Market Intel,
-- higher plan lanes first, but a lane step is only worth ten minutes of
-- waiting so nobody is starved. A 20 minute lease; a crashed run is claimed again.
create function public.claim_intel_jobs(p_limit int default 1) returns setof public.intel_competitors
language sql security definer set search_path = '' as $$
  update public.intel_competitors c
     set lease_until = now() + interval '20 minutes'
   where c.id in (
     select q.id from public.intel_competitors q
       cross join lateral public.intel_plan_limits(public.workspace_plan_key(q.workspace_id)) l
      where q.status in ('active', 'failing')
        and q.next_run_at <= now()
        and (q.lease_until is null or q.lease_until < now())
        and l.competitors > 0
        and public.intel_within_cap(q.id)
      order by q.next_run_at - make_interval(mins => l.lane * 10)
      limit greatest(1, least(p_limit, 4))
      for update of q skip locked)
  returning c.*;
$$;

-- Watchlists whose brief for p_week has not gone out and that are at least
-- six days old (a first brief needs a week of checks).
-- Only while the workspace still has Market Intel, and only for a watchlist
-- whose owner is still a member (prune_member_access hands an ex-member's
-- watchlists to the workspace owner; this is the second line of defence).
create function public.intel_due_briefs(p_week text, p_limit int default 50) returns setof public.intel_watchlists
language sql stable security definer set search_path = '' as $$
  select w.* from public.intel_watchlists w
   cross join lateral public.intel_plan_limits(public.workspace_plan_key(w.workspace_id)) l
   where w.last_brief_week is distinct from p_week
     and w.created_at < now() - interval '6 days'
     and l.competitors > 0
     and public.has_ws_role(w.workspace_id, w.user_id, 'viewer')
   order by w.created_at
   limit p_limit;
$$;

-- Captures older than 120 days that no baseline or change points at; one per
-- competitor per month is kept for the history.
create function public.prune_intel_captures() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  with keep as (
    select distinct on (competitor_id, date_trunc('month', captured_at)) id
      from public.intel_captures order by competitor_id, date_trunc('month', captured_at), captured_at desc
  )
  delete from public.intel_captures c
   where c.captured_at < now() - interval '120 days'
     and c.id not in (select id from keep)
     and c.id not in (select baseline_capture from public.intel_competitors where baseline_capture is not null)
     and not exists (select 1 from public.intel_changes x where x.before_capture = c.id or x.after_capture = c.id);
  get diagnostics n = row_count;
  return n;
end $$;

-- Leaving a workspace (or being removed): watchlists and their briefs pass to
-- the workspace owner, so the team keeps its watch, and every share link the
-- leaver turned on is switched off. Same body as 20261111000900_reconcile.sql
-- plus the intel lines at the end.
create or replace function public.prune_member_access(p_ws uuid, p_target uuid, p_new_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare r int := public.role_rank(p_new_role); j record; owner uuid;
begin
  if r < 3 then
    update public.workspace_invites set revoked_at = now()
      where workspace_id = p_ws and invited_by = p_target and accepted_at is null and revoked_at is null;
    update public.context_keys k set revoked_at = now()
      from public.projects pr
      where k.project_id = pr.id and pr.workspace_id = p_ws and k.user_id = p_target and k.revoked_at is null;
  end if;
  if r < 2 then
    delete from public.shares where workspace_id = p_ws and user_id = p_target;
    update public.report_links l set revoked_at = now()
      from public.reports rp join public.projects pr on pr.id = rp.project_id
      where l.report_id = rp.id and pr.workspace_id = p_ws and rp.user_id = p_target and l.revoked_at is null;
    update public.bulk_jobs set status = 'skipped', error = 'Their access to the workspace changed.',
           error_code = 'cancelled', finished_at = now()
      where workspace_id = p_ws and user_id = p_target and status = 'queued';
    for j in
      select d.id, d.run_id from public.deep_jobs d join public.projects pr on pr.id = d.project_id
       where pr.workspace_id = p_ws and d.user_id = p_target and d.status = 'queued'
       for update of d
    loop
      update public.deep_jobs set status = 'cancelled', finished_at = now(), run_id = null where id = j.id;
      if j.run_id is not null then perform public.release_credits(j.run_id); end if;
    end loop;
    -- Market Intel: a viewer can no longer share; someone who left owns nothing here.
    update public.intel_briefs set public = false where workspace_id = p_ws and user_id = p_target and public;
  end if;
  if r < 1 then
    select owner_id into owner from public.workspaces where id = p_ws;
    if owner is not null and owner <> p_target then
      update public.intel_watchlists set user_id = owner where workspace_id = p_ws and user_id = p_target;
      update public.intel_briefs set user_id = owner where workspace_id = p_ws and user_id = p_target;
    else
      update public.intel_watchlists set brief_email = false, brief_slack = false, instant_alerts = false
        where workspace_id = p_ws and user_id = p_target;
    end if;
  end if;
end $$;
revoke execute on function public.prune_member_access(uuid, uuid, text) from public, anon, authenticated;

revoke execute on function
  public.intel_within_cap(uuid),
  public.intel_limits(uuid),
  public.create_intel_watchlist(uuid, uuid, text),
  public.add_intel_site(uuid, uuid, text, text, text, text),
  public.claim_intel_jobs(int),
  public.intel_due_briefs(text, int),
  public.prune_intel_captures()
  from public, anon, authenticated;
grant execute on function
  public.intel_within_cap(uuid),
  public.intel_limits(uuid),
  public.create_intel_watchlist(uuid, uuid, text),
  public.add_intel_site(uuid, uuid, text, text, text, text),
  public.claim_intel_jobs(int),
  public.intel_due_briefs(text, int),
  public.prune_intel_captures()
  to service_role;
