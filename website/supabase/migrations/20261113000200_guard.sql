-- Brand Guard: one brand per workspace, enforced in AI editors (MCP), on pull
-- requests (a GitHub App check run) and on the live site (monitor snapshots).
--
-- Runs after the workspaces, vault, systems and monitors migrations. The API
-- server and the worker are the only writers (service role). Members of a
-- workspace can read its brand, repos, checks and site scores; nobody but the
-- service role can read installations, usage or webhook deliveries.

-- ---- the brand ---------------------------------------------------------------

create table public.guard_brands (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  snapshot_id uuid references public.snapshots (id) on delete set null,
  system_id uuid references public.systems (id) on delete set null,
  -- Validated by lib/guard/rules.js (sanitizeRules) before every write.
  rules jsonb not null check (pg_column_size(rules) <= 65536),
  strictness text not null default 'warn' check (strictness in ('warn', 'block')),
  alert_threshold int not null default 80 check (alert_threshold between 0 and 100),
  alert_slack boolean not null default true,
  alert_email boolean not null default true,
  site_score int check (site_score between 0 and 100),
  site_scored_at timestamptz,
  last_alert_at timestamptz,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index guard_brands_project on public.guard_brands (project_id) where project_id is not null;

alter table public.guard_brands enable row level security;
create policy "members read the brand" on public.guard_brands for select using (public.is_ws_member(workspace_id));

-- ---- GitHub App installations and repos ----------------------------------------

-- Filled by the installation webhook (signature-verified). workspace_id is set
-- when a workspace admin claims it from the install callback.
create table public.guard_installations (
  installation_id bigint primary key,
  workspace_id uuid references public.workspaces (id) on delete set null,
  account_login text not null check (char_length(account_login) <= 100),
  account_type text check (account_type in ('User', 'Organization')),
  sender_id bigint,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  claimed_by uuid references auth.users (id) on delete set null
);
create index guard_installations_ws on public.guard_installations (workspace_id) where workspace_id is not null;

alter table public.guard_installations enable row level security;
revoke all on public.guard_installations from public, anon, authenticated;
grant select, insert, update, delete on public.guard_installations to service_role;

create table public.guard_repos (
  id uuid primary key default gen_random_uuid(),
  installation_id bigint not null references public.guard_installations (installation_id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  repo_id bigint not null,
  full_name text not null check (full_name ~ '^[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}$'),
  enabled boolean not null default true,
  strictness text check (strictness in ('warn', 'block')),     -- null: the brand's setting
  created_at timestamptz not null default now(),
  unique (installation_id, repo_id)
);
create index guard_repos_ws on public.guard_repos (workspace_id);

alter table public.guard_repos enable row level security;
create policy "members read guarded repos" on public.guard_repos for select using (public.is_ws_member(workspace_id));

-- ---- PR checks and live-site scores ------------------------------------------------

create table public.guard_checks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  repo text not null check (char_length(repo) <= 140),
  pr_number int not null check (pr_number > 0),
  head_sha text not null check (head_sha ~ '^[0-9a-f]{40}$'),
  check_run_id bigint,
  kind text not null default 'check' check (kind in ('check', 'fix')),
  conclusion text check (conclusion in ('success', 'neutral', 'failure', 'action_required', 'skipped')),
  score int check (score between 0 and 100),
  errors int not null default 0,
  warnings int not null default 0,
  fixable int not null default 0,
  flagged int generated always as (errors + warnings) stored,   -- read by the dashboard brand card
  files int not null default 0,
  -- Top off-brand values: [{ value, kind, count, paths[] }], bounded.
  findings jsonb not null default '[]'::jsonb check (pg_column_size(findings) <= 16384),
  billed boolean not null default false,
  created_at timestamptz not null default now()
);
create index guard_checks_ws_time on public.guard_checks (workspace_id, created_at desc);
create index guard_checks_pr on public.guard_checks (workspace_id, repo, pr_number, head_sha);

alter table public.guard_checks enable row level security;
create policy "members read checks" on public.guard_checks for select using (public.is_ws_member(workspace_id));

create table public.guard_site_scores (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  snapshot_id uuid references public.snapshots (id) on delete set null,
  url text not null check (char_length(url) <= 2048),
  score int not null check (score between 0 and 100),
  off_brand jsonb not null default '[]'::jsonb check (pg_column_size(off_brand) <= 8192),
  created_at timestamptz not null default now()
);
create index guard_site_scores_ws_time on public.guard_site_scores (workspace_id, created_at desc);

alter table public.guard_site_scores enable row level security;
create policy "members read site scores" on public.guard_site_scores for select using (public.is_ws_member(workspace_id));

-- ---- the monthly PR check allowance -------------------------------------------------------
-- PR checks are not paid in credits. Each plan includes a monthly allowance
-- (JOB_LIMITS.prChecks in lib/plan.js), per workspace per UTC month.

create table public.guard_limits (
  plan_key text primary key references public.plans (key),
  monthly_checks int not null check (monthly_checks >= 0)
);
insert into public.guard_limits (plan_key, monthly_checks)
select key, case key when 'pro' then 300 when 'pro_legacy' then 300 when 'team' then 1500 when 'agency' then 5000 else 0 end
  from public.plans
on conflict (plan_key) do nothing;
alter table public.guard_limits enable row level security;
create policy "guard limits are public" on public.guard_limits for select using (true);

create table public.guard_usage (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  month date not null,
  checks int not null default 0,
  primary key (workspace_id, month)
);
alter table public.guard_usage enable row level security;
revoke all on public.guard_usage from public, anon, authenticated;
grant select, insert, update, delete on public.guard_usage to service_role;

-- Spend one PR check for a workspace. A re-run on the same head commit of the
-- same PR is free, so "Re-run" never costs twice. Returns jsonb:
--   { ok: true,  billed, used, limit, plan }
--   { ok: false, reason: 'not_included' | 'cap', used, limit, plan }
create function public.claim_guard_check(p_ws uuid, p_repo text, p_pr int, p_sha text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  plan text := coalesce(public.workspace_plan_key(p_ws), 'free');
  cap int;
  used int;
  m date := date_trunc('month', now())::date;
begin
  select monthly_checks into cap from public.guard_limits where plan_key = plan;
  cap := coalesce(cap, 0);
  -- One workspace's claims run one at a time, so two webhooks cannot both take the last check.
  perform pg_advisory_xact_lock(hashtextextended(p_ws::text, 77));
  select coalesce(checks, 0) into used from public.guard_usage where workspace_id = p_ws and month = m;
  used := coalesce(used, 0);

  if exists (select 1 from public.guard_checks
              where workspace_id = p_ws and repo = p_repo and pr_number = p_pr and head_sha = p_sha and billed) then
    return jsonb_build_object('ok', true, 'billed', false, 'used', used, 'limit', cap, 'plan', plan);
  end if;
  if cap = 0 then
    return jsonb_build_object('ok', false, 'reason', 'not_included', 'used', used, 'limit', cap, 'plan', plan);
  end if;
  if used >= cap then
    return jsonb_build_object('ok', false, 'reason', 'cap', 'used', used, 'limit', cap, 'plan', plan);
  end if;
  insert into public.guard_usage (workspace_id, month, checks) values (p_ws, m, 1)
    on conflict (workspace_id, month) do update set checks = public.guard_usage.checks + 1;
  return jsonb_build_object('ok', true, 'billed', true, 'used', used + 1, 'limit', cap, 'plan', plan);
end $$;

create function public.guard_usage_for(p_ws uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare plan text := coalesce(public.workspace_plan_key(p_ws), 'free'); cap int; used int;
begin
  select monthly_checks into cap from public.guard_limits where plan_key = plan;
  select checks into used from public.guard_usage where workspace_id = p_ws and month = date_trunc('month', now())::date;
  return jsonb_build_object('used', coalesce(used, 0), 'limit', coalesce(cap, 0), 'plan', plan,
                            'resets', (date_trunc('month', now()) + interval '1 month')::date);
end $$;

-- ---- webhook replay protection -----------------------------------------------------------

create table public.guard_deliveries (
  delivery_id text primary key check (delivery_id ~ '^[A-Za-z0-9-]{8,64}$'),
  created_at timestamptz not null default now()
);
alter table public.guard_deliveries enable row level security;
revoke all on public.guard_deliveries from public, anon, authenticated;
grant select, insert, delete on public.guard_deliveries to service_role;

-- True the first time a delivery id is seen; false for a replay. Old ids are pruned.
create function public.record_guard_delivery(p_id text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.guard_deliveries where created_at < now() - interval '7 days';
  insert into public.guard_deliveries (delivery_id) values (p_id) on conflict do nothing;
  return found;
end $$;

revoke execute on function
  public.claim_guard_check(uuid, text, int, text),
  public.guard_usage_for(uuid),
  public.record_guard_delivery(text)
  from public, anon, authenticated;
grant execute on function
  public.claim_guard_check(uuid, text, int, text),
  public.guard_usage_for(uuid),
  public.record_guard_delivery(text)
  to service_role;
