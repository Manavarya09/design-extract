-- Design Debt: hosted score history, report pages and the cleanup PR bot (Pro).
--
-- Runs after 20261110000000_plans_and_credits.sql (runs, credits) and
-- 20261110000100_vault.sql (projects). The API server writes everything with
-- the service role; users can read their own reports and PR records.
-- Connections hold an encrypted GitHub token (AES-GCM, key from the DEBT_SECRET
-- env var). No role except service_role can read that table.

-- ---- reports ------------------------------------------------------------------

create table public.debt_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  kind text not null check (kind in ('url', 'repo')),
  target text not null check (char_length(target) <= 2048),
  host text not null check (char_length(host) <= 255),     -- trend key: hostname or owner/repo
  score int check (score between 0 and 100),
  grade text check (char_length(grade) <= 2),
  summary jsonb not null check (pg_column_size(summary) <= 16384),
  report jsonb not null check (pg_column_size(report) <= 524288),
  run_id bigint references public.runs (id) on delete set null,
  created_at timestamptz not null default now()
);

create index debt_reports_user_host on public.debt_reports (user_id, host, created_at desc);
create index debt_reports_project on public.debt_reports (project_id, created_at desc) where project_id is not null;

alter table public.debt_reports enable row level security;
create policy "own debt reports" on public.debt_reports for select using (auth.uid() = user_id);

-- Lists and trend charts must not drag the full report along.
create view public.debt_report_list with (security_invoker = true) as
select id, user_id, project_id, kind, target, host, score, grade, summary, created_at
  from public.debt_reports;
revoke all on public.debt_report_list from public, anon;
grant select on public.debt_report_list to authenticated, service_role;

-- Store a report and keep history bounded: 60 per host and 300 per user.
create function public.save_debt_report(
  p_user uuid, p_project uuid, p_kind text, p_target text, p_host text,
  p_score int, p_grade text, p_summary jsonb, p_report jsonb, p_run bigint
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  if p_project is not null and not exists (select 1 from public.projects where id = p_project) then
    p_project := null;
  end if;
  insert into public.debt_reports (user_id, project_id, kind, target, host, score, grade, summary, report, run_id)
    values (p_user, p_project, p_kind, p_target, p_host, p_score, p_grade, p_summary, p_report, p_run)
    returning id into new_id;

  delete from public.debt_reports d
   where d.id in (
     select id from (
       select id, row_number() over (partition by host order by created_at desc, id) as n
         from public.debt_reports where user_id = p_user and host = p_host
     ) x where x.n > 60
   );
  delete from public.debt_reports d
   where d.id in (
     select id from public.debt_reports where user_id = p_user
      order by created_at desc, id offset 300
   );
  return new_id;
end;
$$;

-- ---- repo connections -------------------------------------------------------------

create table public.debt_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  repo text not null check (repo ~ '^[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}$'),
  token_enc text not null check (char_length(token_enc) <= 2048),
  token_hint text not null check (char_length(token_hint) = 4),
  default_branch text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  unique (user_id, repo)
);

-- Row security on with no policy: the table is closed to everyone but the
-- service role. The explicit revokes keep it that way if a default grant changes.
alter table public.debt_connections enable row level security;
revoke all on public.debt_connections from public, anon, authenticated;
grant select, insert, update, delete on public.debt_connections to service_role;

-- At most 10 connected repos per user.
create function public.connect_debt_repo(
  p_user uuid, p_repo text, p_token_enc text, p_hint text, p_branch text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 41));
  if not exists (select 1 from public.debt_connections where user_id = p_user and repo = p_repo)
     and (select count(*) from public.debt_connections where user_id = p_user) >= 10 then
    raise exception 'debt_connection_limit';
  end if;
  insert into public.debt_connections (user_id, repo, token_enc, token_hint, default_branch)
    values (p_user, p_repo, p_token_enc, p_hint, p_branch)
    on conflict (user_id, repo) do update
      set token_enc = excluded.token_enc, token_hint = excluded.token_hint,
          default_branch = excluded.default_branch, created_at = now()
    returning id into new_id;
  return new_id;
end;
$$;

-- ---- pull requests ------------------------------------------------------------------

create table public.debt_prs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  connection_id uuid references public.debt_connections (id) on delete set null,
  repo text not null,
  branch text not null,
  base text not null,
  pr_number int not null,
  pr_url text not null check (pr_url ~ '^https://github\.com/'),
  files_changed int not null,
  fixes int not null,
  score_before int check (score_before between 0 and 100),
  score_after int check (score_after between 0 and 100),
  report_id uuid references public.debt_reports (id) on delete set null,
  run_id bigint references public.runs (id) on delete set null,
  created_at timestamptz not null default now()
);

create index debt_prs_user on public.debt_prs (user_id, created_at desc);

alter table public.debt_prs enable row level security;
create policy "own debt prs" on public.debt_prs for select using (auth.uid() = user_id);

revoke execute on function
  public.save_debt_report(uuid, uuid, text, text, text, int, text, jsonb, jsonb, bigint),
  public.connect_debt_repo(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function
  public.save_debt_report(uuid, uuid, text, text, text, int, text, jsonb, jsonb, bigint),
  public.connect_debt_repo(uuid, text, text, text, text)
  to service_role;
