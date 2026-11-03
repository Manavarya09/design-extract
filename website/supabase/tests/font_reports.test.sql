-- Tests for 20261112000000_font_reports.sql. Run after every migration has been
-- applied to a throwaway Postgres with stand-ins for Supabase's auth schema
-- and roles (see monitors.test.sql for the stand-ins):
--
--   psql -v ON_ERROR_STOP=1 -q -f website/supabase/tests/font_reports.test.sql <db>
--
-- Prints "font_reports: all checks passed" or stops on the first failure.

\set ON_ERROR_STOP on

do $$
declare
  u1 uuid := gen_random_uuid();
  u2 uuid := gen_random_uuid();
  proj uuid; other_proj uuid; ws uuid;
  first_id uuid; last_id uuid; n int; i int; too_big boolean := false;
begin
  insert into auth.users (id) values (u1), (u2);
  proj := public.create_project(u1, 'fonts site', 'https://fonts.example');
  other_proj := public.create_project(u2, 'other site', 'https://other.example');
  select workspace_id into ws from public.projects where id = proj;

  -- saving and listing
  first_id := public.save_font_report(u1, proj, ws, 'https://fonts.example/', 'fonts.example', '{"families":2}', '{"fonts":[]}');
  assert first_id is not null, 'save returns an id';
  assert (select count(*) from public.font_report_list where project_id = proj) = 1, 'listed';
  assert (select summary ->> 'families' from public.font_report_list where id = first_id) = '2', 'summary kept';

  -- the list view has no report column
  assert not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'font_report_list' and column_name = 'report'
  ), 'list view leaves the report out';

  -- only the newest 3 are kept per project
  for i in 1..5 loop
    last_id := public.save_font_report(u1, proj, ws, 'https://fonts.example/', 'fonts.example', '{}', jsonb_build_object('n', i), 3);
  end loop;
  select count(*) into n from public.font_reports where project_id = proj;
  assert n = 3, format('keeps 3, has %s', n);
  assert exists (select 1 from public.font_reports where id = last_id), 'newest survives';
  assert not exists (select 1 from public.font_reports where id = first_id), 'oldest is pruned';

  -- pruning one project leaves another alone
  perform public.save_font_report(u2, other_proj, null, 'https://other.example/', 'other.example', '{}', '{}', 1);
  assert (select count(*) from public.font_reports where project_id = other_proj) = 1, 'other project untouched';

  -- reports without a project are kept per user and host
  for i in 1..4 loop
    perform public.save_font_report(u1, null, null, 'https://a.example/', 'a.example', '{}', '{}', 2);
  end loop;
  perform public.save_font_report(u1, null, null, 'https://b.example/', 'b.example', '{}', '{}', 2);
  assert (select count(*) from public.font_reports where user_id = u1 and project_id is null and host = 'a.example') = 2, 'per host cap';
  assert (select count(*) from public.font_reports where user_id = u1 and project_id is null and host = 'b.example') = 1, 'other host untouched';

  -- oversized reports are refused
  begin
    perform public.save_font_report(u1, proj, ws, 'https://fonts.example/', 'fonts.example', '{}', jsonb_build_object('big', repeat('x', 1100000)));
  exception when check_violation then
    too_big := true;
  end;
  assert too_big, 'a report over 1 MB is refused';

  -- deleting the project removes its reports
  delete from public.projects where id = other_proj;
  assert (select count(*) from public.font_reports where project_id = other_proj) = 0, 'cascade on project delete';

  raise notice 'font_reports: all checks passed';
end;
$$;
