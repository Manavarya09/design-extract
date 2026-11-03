-- Re-theme ("your app in any site's design"): one row per run.
--
-- Re-themes are not paid in credits. Each plan has a monthly allowance
-- (JOB_LIMITS in website/lib/plan.js: pro 5, team 20, agency 60, free 0),
-- counted per workspace per calendar month (UTC), and only runs that opened a
-- pull request count. start_retheme() checks the allowance and inserts the
-- running row under one lock, so two runs started together cannot both take
-- the last one. A run that fails is marked 'failed' and never counts.
--
-- The dashboard (website/lib/dashboard/jobs.js) reads the newest row: title,
-- source_host, repo, pr_number, pr_url, status, brand_score, created_at.
-- The API server is the only writer (service role); members of the workspace
-- can read its rows.

create table public.retheme_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  connection_id uuid references public.debt_connections (id) on delete set null,
  source_url text not null check (char_length(source_url) <= 2048),
  source_host text not null check (char_length(source_host) <= 255),
  repo text not null check (repo ~ '^[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}$'),
  title text check (char_length(title) <= 200),
  status text not null default 'running' check (status in ('running', 'draft', 'open', 'merged', 'closed', 'failed')),
  options jsonb not null default '{}'::jsonb check (pg_column_size(options) <= 2048),
  branch text check (branch is null or branch like 'designlang/%'),
  pr_number int,
  pr_url text check (pr_url is null or pr_url ~ '^https://github\.com/'),
  verify_mode text check (verify_mode is null or verify_mode in ('app', 'static', 'kit')),
  brand_score int check (brand_score is null or brand_score between 0 and 100),
  brand_before int check (brand_before is null or brand_before between 0 and 100),
  cost_usd numeric(8, 4),
  result jsonb check (result is null or pg_column_size(result) <= 524288),
  media jsonb check (media is null or pg_column_size(media) <= 1572864),
  error text check (char_length(error) <= 120),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

-- One re-theme at a time per user.
create unique index retheme_jobs_one_running on public.retheme_jobs (user_id) where status = 'running';
create index retheme_jobs_user on public.retheme_jobs (user_id, created_at desc);
create index retheme_jobs_workspace_month on public.retheme_jobs (workspace_id, created_at desc) where pr_url is not null;

alter table public.retheme_jobs enable row level security;
create policy "workspace members read rethemes" on public.retheme_jobs for select using (public.is_ws_member(workspace_id));

-- Re-themes this month (UTC) for a workspace that opened a pull request.
create function public.retheme_used(p_workspace uuid, p_now timestamptz default now()) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.retheme_jobs
   where workspace_id = p_workspace and pr_url is not null and status <> 'failed'
     and created_at >= date_trunc('month', p_now at time zone 'utc') at time zone 'utc';
$$;

-- Take a slot: 'limit' when the allowance is used, 'busy' when this user has a
-- run going, else the new row id. p_limit comes from JOB_LIMITS for the
-- workspace's plan (the server reads the plan with plan_features()).
create function public.start_retheme(
  p_user uuid, p_workspace uuid, p_limit int, p_project uuid, p_connection uuid,
  p_source_url text, p_source_host text, p_repo text, p_options jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  used int;
  new_id uuid;
begin
  if public.member_role(p_workspace, p_user) is null then
    return jsonb_build_object('status', 'forbidden');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_workspace::text, 43));
  used := public.retheme_used(p_workspace);
  if p_limit is null or used >= p_limit then
    return jsonb_build_object('status', 'limit', 'used', used, 'limit', coalesce(p_limit, 0));
  end if;
  -- A run whose server died holds the slot; after 15 minutes it is failed.
  update public.retheme_jobs set status = 'failed', error = 'stale', finished_at = now()
   where user_id = p_user and status = 'running' and created_at < now() - interval '15 minutes';
  if exists (select 1 from public.retheme_jobs where user_id = p_user and status = 'running') then
    return jsonb_build_object('status', 'busy', 'used', used, 'limit', p_limit);
  end if;
  insert into public.retheme_jobs (user_id, workspace_id, project_id, connection_id, source_url, source_host, repo, options)
    values (p_user, p_workspace, p_project, p_connection, p_source_url, p_source_host, p_repo, coalesce(p_options, '{}'::jsonb))
    returning id into new_id;
  return jsonb_build_object('status', 'ok', 'id', new_id, 'used', used, 'limit', p_limit);
end;
$$;

revoke execute on function public.retheme_used(uuid, timestamptz), public.start_retheme(uuid, uuid, int, uuid, uuid, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.retheme_used(uuid, timestamptz), public.start_retheme(uuid, uuid, int, uuid, uuid, text, text, text, jsonb)
  to service_role;
