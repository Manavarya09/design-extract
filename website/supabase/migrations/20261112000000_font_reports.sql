-- Font intelligence: saved reports (Pro).
--
-- Runs after 20261111000200_workspaces.sql (workspaces) and
-- 20261110000100_vault.sql (projects). The API server writes and reads this table
-- with the service role after checking the caller's role in the project's
-- workspace; a signed-in user can also read the rows they made.
--
-- A report holds names, numbers and CSS about the fonts a site loads. It never
-- holds a font file.

create table public.font_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  url text not null,
  host text not null,
  summary jsonb not null default '{}'::jsonb,
  report jsonb not null check (pg_column_size(report) <= 1048576),
  created_at timestamptz not null default clock_timestamp()  -- not now(): saves in one transaction must still order
);

create index font_reports_project on public.font_reports (project_id, created_at desc);
create index font_reports_user on public.font_reports (user_id, created_at desc);

alter table public.font_reports enable row level security;
create policy "own font reports" on public.font_reports for select using (auth.uid() = user_id);

-- The list queries must not drag the report along.
create view public.font_report_list with (security_invoker = true) as
select id, user_id, project_id, workspace_id, url, host, summary, created_at
  from public.font_reports;
revoke all on public.font_report_list from public, anon;
grant select on public.font_report_list to authenticated, service_role;

-- Save a report and keep only the newest p_keep for its project (or, for a report
-- with no project, for the user and host).
create function public.save_font_report(
  p_user uuid, p_project uuid, p_workspace uuid, p_url text, p_host text,
  p_summary jsonb, p_report jsonb, p_keep int default 10
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  insert into public.font_reports (user_id, project_id, workspace_id, url, host, summary, report)
  values (p_user, p_project, p_workspace, p_url, p_host, coalesce(p_summary, '{}'::jsonb), p_report)
  returning id into new_id;

  delete from public.font_reports
   where id in (
     select id from public.font_reports
      where (p_project is not null and project_id = p_project)
         or (p_project is null and project_id is null and user_id = p_user and host = p_host)
      order by created_at desc, id
      offset greatest(p_keep, 1)
   );
  return new_id;
end;
$$;

revoke execute on function public.save_font_report(uuid, uuid, uuid, text, text, jsonb, jsonb, int) from public, anon, authenticated;
grant execute on function public.save_font_report(uuid, uuid, uuid, text, text, jsonb, jsonb, int) to service_role;
