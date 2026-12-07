-- Reconcile the feature migrations that were written in parallel.
--
-- Runs last. Every stream before it (dashboard 000100, workspaces 000200,
-- assistant 000300, integrations 000400, agency 000500, compete 000600/000610,
-- deepcrawl 000700, timemachine 000800) was written against the same base, so
-- where two of them touch the same constraint or function, this file sets the
-- combined result. Nothing here drops data.
--
--   1. Check constraints that more than one stream replaced: the union.
--   2. Plan feature columns: every row, Team and Agency included, has every flag.
--   3. Plan features and Deep Crawl follow the workspace a job is billed to.
--   4. Agency features, bulk batches and their billing follow workspaces.
--   5. Share links: project links get a workspace; editors share workspace items.
--   6. Token search and run history only show workspaces the user is in now.
--   7. Assistant history is trimmed per person, not per project.
--   8. Time Machine history projects live in the personal workspace.
--   9. Removing or demoting a member also revokes their report links and
--      stops their queued bulk and Deep Crawl jobs.

-- ---------------------------------------------------------------------------
-- 1. Constraints
-- ---------------------------------------------------------------------------

-- deepcrawl added 'deep', timemachine added 'archive' (each replacing the
-- other's list), and agency saves 'api' and 'bulk' snapshots without having
-- added them at all.
alter table public.snapshots drop constraint if exists snapshots_source_check;
alter table public.snapshots add constraint snapshots_source_check
  check (source in ('manual', 'monitor', 'deep', 'archive', 'api', 'bulk'));

-- assistant added 'assistant'; timemachine spends credits as 'timemachine'
-- but never added it.
alter table public.runs drop constraint if exists runs_tool_check;
alter table public.runs add constraint runs_tool_check
  check (tool in ('extract', 'motion', 'studio', 'assistant', 'timemachine'));

-- agency's bulk worker spends credits with source 'bulk', which the runs
-- table did not allow.
alter table public.runs drop constraint if exists runs_source_check;
alter table public.runs add constraint runs_source_check
  check (source in ('web', 'monitor', 'api', 'bulk'));

-- ---------------------------------------------------------------------------
-- 2. Plan feature columns
-- ---------------------------------------------------------------------------
--   key     seats | white_label api_access bulk_access auth_crawl rate/min bulk_max | lane deep timeout
--   free      1   |    no          no         no          no         0       0     |  0    no     1
--   pro       1   |    no          yes        no          no        10       0     |  1    yes    2
--   team      5   |    no          yes        no          no        30       0     |  2    yes    2
--   agency   15   |    yes         yes        yes         yes      120     100     |  3    yes    2
-- Seats come from 000200, the agency flags from 000500 (its table and trigger
-- stay the source for those). The Deep Crawl columns (000700) only knew free
-- and pro; Team and Agency get their own lanes above Pro.

update public.plans p set
  white_label = f.white_label, api_access = f.api_access, bulk_access = f.bulk_access,
  auth_crawl = f.auth_crawl, api_rate_per_min = f.api_rate_per_min, bulk_max_urls = f.bulk_max_urls
from public.plans q, lateral public.agency_plan_flags(q.key) f
where p.key = q.key;

update public.plans set queue_priority = 0, deep_crawl = false, timeout_factor = 1 where key = 'free';
update public.plans set queue_priority = 1, deep_crawl = true,  timeout_factor = 2 where key = 'pro';
update public.plans set queue_priority = 2, deep_crawl = true,  timeout_factor = 2 where key = 'team';
update public.plans set queue_priority = 3, deep_crawl = true,  timeout_factor = 2 where key = 'agency';

do $$
declare missing text;
begin
  select string_agg(key, ', ') into missing from public.plans
   where key in ('team', 'agency')
     and (queue_priority is null or deep_crawl is null or timeout_factor is null or seats is null
          or white_label is null or api_access is null or bulk_access is null or auth_crawl is null);
  if missing is not null then raise exception 'plan rows missing feature flags: %', missing; end if;
  if (select count(*) from public.plans where key in ('free', 'pro', 'team', 'agency')) <> 4 then
    raise exception 'expected the free, pro, team and agency plan rows';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Plan features per workspace, and a workspace-aware Deep Crawl
-- ---------------------------------------------------------------------------

drop function public.plan_features(uuid);

-- The user's own plan, or (with p_workspace, when they are a member) that
-- workspace's plan: the one a run billed there is charged against.
create function public.plan_features(p_user uuid, p_workspace uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
begin
  if p_workspace is not null and public.member_role(p_workspace, p_user) is not null then
    select * into pl from public.plans where key = public.workspace_plan_key(p_workspace);
  else
    select * into p from public.profiles where id = p_user;
    if not found then
      select * into pl from public.plans where key = 'free';
    else
      select * into pl from public.plans where key = public.effective_plan(p);
    end if;
  end if;
  if pl.key is null then select * into pl from public.plans where key = 'free'; end if;
  return jsonb_build_object(
    'plan', pl.key,
    'queue_priority', coalesce(pl.queue_priority, case when pl.key = 'free' then 0 else 1 end),
    'deep_crawl', coalesce(pl.deep_crawl, pl.key <> 'free'),
    'timeout_factor', coalesce(pl.timeout_factor, case when pl.key = 'free' then 1 else 2 end)
  );
end;
$$;

-- Same refusals as before, plus 'forbidden' for a viewer. The project may be
-- in any workspace the user is an editor of; its plan decides the lane and
-- whether Deep Crawl is allowed, and its project count the read-only rule.
create or replace function public.create_deep_job(
  p_user uuid, p_project uuid, p_url text, p_pages int, p_units int, p_run bigint
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  proj public.projects;
  role text;
  feat jsonb;
  new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  perform 1 from public.profiles where id = p_user for update;

  select * into proj from public.projects where id = p_project;
  role := case when proj.id is null then null else public.member_role(proj.workspace_id, p_user) end;
  if role is null then raise exception 'project_not_found'; end if;

  feat := public.plan_features(p_user, proj.workspace_id);
  if not (feat ->> 'deep_crawl')::boolean then
    raise exception 'deep_not_allowed';
  end if;
  if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;
  if not exists (
    select 1 from (
      select id from public.projects where workspace_id = proj.workspace_id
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

-- Members can see every Deep Crawl of their workspace's projects (the API
-- lists them per project); the old policy only showed the starter's own.
drop policy if exists "own deep jobs" on public.deep_jobs;
create policy "members read deep jobs" on public.deep_jobs for select using (
  exists (select 1 from public.projects pr where pr.id = project_id and public.is_ws_member(pr.workspace_id)));

-- ---------------------------------------------------------------------------
-- 4. Agency features follow workspaces
-- ---------------------------------------------------------------------------
-- Team and Agency are workspace plans (000200), but agency_features() (000500)
-- read only the user's own subscription, so nobody could ever reach the Agency
-- flags. A user now gets the best plan among the workspaces where they are an
-- editor or above, and that workspace is returned so the API bills it.

create function public.workspace_agency_features(p_ws uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare pl public.plans;
begin
  select * into pl from public.plans where key = coalesce(public.workspace_plan_key(p_ws), 'free');
  return jsonb_build_object(
    'plan', pl.key, 'workspace_id', p_ws,
    'white_label', coalesce(pl.white_label, false),
    'api_access', coalesce(pl.api_access, false),
    'bulk_access', coalesce(pl.bulk_access, false),
    'auth_crawl', coalesce(pl.auth_crawl, false),
    'api_rate_per_min', coalesce(pl.api_rate_per_min, 0),
    'bulk_max_urls', coalesce(pl.bulk_max_urls, 0)
  );
end;
$$;

create or replace function public.agency_features(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  personal uuid;
  best uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  personal := public.ensure_personal_workspace(p_user);
  select w.id into best
    from public.workspace_members m
    join public.workspaces w on w.id = m.workspace_id
    join public.plans pl on pl.key = public.workspace_plan_key(w.id)
   where m.user_id = p_user and public.role_rank(m.role) >= 2
   order by coalesce(pl.white_label, false) desc, coalesce(pl.auth_crawl, false) desc,
            coalesce(pl.bulk_access, false) desc, coalesce(pl.api_access, false) desc,
            coalesce(pl.api_rate_per_min, 0) desc, (w.kind = 'personal') desc, w.created_at, w.id
   limit 1;
  return public.workspace_agency_features(coalesce(best, personal));
end;
$$;

alter table public.bulk_batches add column if not exists workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.bulk_jobs    add column if not exists workspace_id uuid references public.workspaces (id) on delete cascade;
create index if not exists bulk_jobs_ws on public.bulk_jobs (workspace_id) where status in ('queued', 'running');

-- Same refusals as before. With a project, the batch goes in (and is billed
-- to) that project's workspace, which must give bulk on its plan and where the
-- user must be an editor. Without one, the workspace agency_features() picked.
create or replace function public.create_bulk_batch(
  p_user uuid, p_urls text[], p_hosts text[], p_project uuid, p_label text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare f jsonb; n int := coalesce(cardinality(p_urls), 0); queued int; bid uuid; ws uuid;
begin
  perform pg_advisory_xact_lock(hashtext('bulk:' || p_user::text));
  if p_project is not null then
    select workspace_id into ws from public.projects where id = p_project;
    if ws is null or not public.has_ws_role(ws, p_user, 'editor') then raise exception 'project_not_found'; end if;
    f := public.workspace_agency_features(ws);
  else
    f := public.agency_features(p_user);
    ws := (f->>'workspace_id')::uuid;
  end if;
  if not (f->>'bulk_access')::boolean then raise exception 'plan_required'; end if;
  if n < 1 or n > (f->>'bulk_max_urls')::int or n <> coalesce(cardinality(p_hosts), 0) then
    raise exception 'too_many';
  end if;
  select count(*) into queued from public.bulk_jobs where user_id = p_user and status in ('queued', 'running');
  if queued + n > 200 then raise exception 'queue_full'; end if;

  insert into public.bulk_batches (user_id, workspace_id, label, total) values (p_user, ws, p_label, n) returning id into bid;
  insert into public.bulk_jobs (batch_id, user_id, workspace_id, url, host, project_id)
    select bid, p_user, ws, u, h, p_project from unnest(p_urls, p_hosts) as t(u, h);
  return bid;
end;
$$;

revoke execute on function public.workspace_agency_features(uuid) from public, anon, authenticated;
grant execute on function public.workspace_agency_features(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 5. Share links
-- ---------------------------------------------------------------------------
-- 000100 added project links (a is null); 000200's insert trigger filled
-- shares.workspace_id from the snapshot only, so a project link could not be
-- made at all once workspace_id became not null.

create or replace function public.fill_workspace_id() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.workspace_id is not null then return new; end if;
  if tg_table_name = 'projects' then
    new.workspace_id := public.ensure_personal_workspace(new.user_id);
  elsif tg_table_name in ('snapshots', 'monitors', 'public_logs') then
    select workspace_id into new.workspace_id from public.projects where id = new.project_id;
  elsif tg_table_name = 'alerts' then
    select workspace_id into new.workspace_id from public.monitors where id = new.monitor_id;
  elsif tg_table_name = 'shares' then
    select workspace_id into new.workspace_id from public.snapshots where id = new.a;
    if new.workspace_id is null then
      select workspace_id into new.workspace_id from public.projects where id = new.project_id;
    end if;
  end if;
  return new;
end $$;

-- Editors and above may share what is in their workspace (000200's
-- 'share.create'); both sides of a compare must be in the same workspace.
-- The 50-live-links cap stays per person. Raises as before.
create or replace function public.create_share(
  p_user uuid, p_kind text, p_a uuid, p_b uuid, p_project uuid, p_token text, p_expires timestamptz
) returns public.shares
language plpgsql security definer set search_path = '' as $$
declare
  made public.shares;
  ws uuid;
  ws_b uuid;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'bad_token';
  end if;
  if p_expires is not null and (p_expires <= now() or p_expires > now() + interval '366 days') then
    raise exception 'bad_expiry';
  end if;

  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  perform 1 from public.profiles where id = p_user for update;

  if p_kind = 'snapshot' then
    if p_a is null or p_b is not null or p_project is not null then raise exception 'not_found'; end if;
    select workspace_id into ws from public.snapshots where id = p_a;
  elsif p_kind = 'compare' then
    if p_a is null or p_b is null or p_project is not null then raise exception 'not_found'; end if;
    select workspace_id into ws from public.snapshots where id = p_a;
    select workspace_id into ws_b from public.snapshots where id = p_b;
    if ws_b is distinct from ws then raise exception 'not_found'; end if;
  elsif p_kind = 'project' then
    if p_project is null or p_a is not null or p_b is not null then raise exception 'not_found'; end if;
    select workspace_id into ws from public.projects where id = p_project;
  else
    raise exception 'not_found';
  end if;
  if ws is null or not public.has_ws_role(ws, p_user, 'editor') then
    raise exception 'not_found';
  end if;

  if (select count(*) from public.shares
       where user_id = p_user and revoked_at is null and (expires_at is null or expires_at > now())) >= 50 then
    raise exception 'share_limit';
  end if;

  insert into public.shares (token, user_id, workspace_id, kind, a, b, project_id, expires_at)
    values (p_token, p_user, ws, p_kind, p_a, p_b, p_project, p_expires)
    returning * into made;
  return made;
end;
$$;

-- The maker revokes their own link; admins and the owner revoke any in their workspace.
create or replace function public.revoke_share(p_user uuid, p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  hit int;
begin
  update public.shares set revoked_at = coalesce(revoked_at, now())
    where token = p_token and (user_id = p_user or public.has_ws_role(workspace_id, p_user, 'admin'));
  get diagnostics hit = row_count;
  return hit > 0;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Token search and run history: current memberships only
-- ---------------------------------------------------------------------------
-- 000100 searched by snapshots.user_id, which after 000200 means "who made
-- it": a person removed from a workspace could still search what they had
-- saved there, and could not search their teammates' work.

create index if not exists snapshots_ws_page_created on public.snapshots (workspace_id, project_id, url, created_at desc);

create or replace function public.search_tokens(
  p_user uuid, p_hexes text[], p_fonts text[], p_max_de float8 default 0, p_limit int default 100
) returns table (
  project_id uuid, project_name text, snapshot_id uuid, url text, kind text,
  term text, value text, distance float8, share float8, snapshot_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  with latest as (
    select distinct on (s.project_id, s.url) s.id, s.project_id, s.url, s.data, s.created_at
    from public.snapshots s
    where s.workspace_id in (select m.workspace_id from public.workspace_members m where m.user_id = p_user)
    order by s.project_id, s.url, s.created_at desc, s.id
  ),
  wanted_hex as (
    select distinct lower(h) as hex from unnest(coalesce(p_hexes, '{}')) h where public.hex_to_oklab(h) is not null
  ),
  wanted_font as (
    select distinct lower(btrim(f)) as font from unnest(coalesce(p_fonts, '{}')) f where btrim(f) <> ''
  ),
  snap_colors as (
    select l.id, c.hex, max(c.share) as share
    from latest l
    cross join lateral (
      select lower(e ->> 'hex') as hex, (e ->> 'share')::float8 as share
        from jsonb_array_elements(case when jsonb_typeof(l.data -> 'colors') = 'array' then l.data -> 'colors' else '[]'::jsonb end) e
      union all
      select lower(r.value), null::float8
        from jsonb_each_text(case when jsonb_typeof(l.data -> 'roles') = 'object' then l.data -> 'roles' else '{}'::jsonb end) r
        where r.key in ('primary', 'secondary', 'accent', 'text', 'background', 'surface')
    ) c
    where c.hex ~ '^#[0-9a-f]{6}$'
    group by l.id, c.hex
  ),
  snap_fonts as (
    select l.id, lower(btrim(f.family)) as family
    from latest l
    cross join lateral (
      select e ->> 'family' as family
        from jsonb_array_elements(case when jsonb_typeof(l.data -> 'fonts') = 'array' then l.data -> 'fonts' else '[]'::jsonb end) e
      union
      select l.data -> 'roles' ->> 'fontHeading'
      union
      select l.data -> 'roles' ->> 'fontBody'
    ) f
    where f.family is not null
  ),
  hits as (
    select sc.id, 'color'::text as kind, w.hex as term, sc.hex as value,
           public.color_delta_e(sc.hex, w.hex) as distance, sc.share
    from snap_colors sc
    join wanted_hex w on public.color_delta_e(sc.hex, w.hex) <= greatest(p_max_de, 0)
    union all
    select sf.id, 'font', w.font, sf.family, 0::float8, null::float8
    from snap_fonts sf
    join wanted_font w on w.font = sf.family
  )
  select l.project_id, p.name, l.id, l.url, h.kind, h.term, h.value, h.distance, h.share, l.created_at
  from hits h
  join latest l on l.id = h.id
  join public.projects p on p.id = l.project_id
  order by h.distance, h.share desc nulls last, p.name, l.url, h.term
  limit greatest(1, least(coalesce(p_limit, 100), 500));
$$;

-- The user's own runs; the snapshot and project beside each only while the
-- user is still in that workspace.
create or replace function public.run_history(p_user uuid, p_limit int default 30, p_before bigint default null)
returns table (
  id bigint, tool text, url text, billed_as text, units int, source text, created_at timestamptz,
  snapshot_id uuid, project_id uuid, project_name text
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.tool, r.url, r.billed_as, r.units, r.source, r.created_at, s.id, s.project_id, p.name
  from public.runs r
  left join lateral (
    select sn.id, sn.project_id from public.snapshots sn
     where sn.run_id = r.id
       and sn.workspace_id in (select m.workspace_id from public.workspace_members m where m.user_id = p_user)
     order by sn.created_at limit 1
  ) s on true
  left join public.projects p on p.id = s.project_id
  where r.user_id = p_user and (p_before is null or r.id < p_before)
  order by r.id desc
  limit greatest(1, least(coalesce(p_limit, 30), 100));
$$;

-- ---------------------------------------------------------------------------
-- 7. Assistant history: bounded per person
-- ---------------------------------------------------------------------------
-- Projects are shared now, so trimming per project let one member's chat
-- push out another's.

create or replace function public.trim_assistant_history(p_project uuid, p_keep int default 200) returns void
language sql security definer set search_path = '' as $$
  delete from public.assistant_messages a
  using (
    select id, row_number() over (partition by user_id order by id desc) as rn
      from public.assistant_messages where project_id = p_project
  ) r
  where a.id = r.id and r.rn > greatest(p_keep, 1);
$$;

-- Members read their own assistant messages only while still in the workspace.
drop policy if exists "own assistant messages" on public.assistant_messages;
create policy "own assistant messages" on public.assistant_messages for select using (
  auth.uid() = user_id
  and exists (select 1 from public.projects pr where pr.id = project_id and public.is_ws_member(pr.workspace_id)));

-- ---------------------------------------------------------------------------
-- 8. Time Machine: its history project is personal
-- ---------------------------------------------------------------------------
-- It is billed to the user's own credits, so the "<host> history" project is
-- looked up and made in their personal workspace, never a team one.

create or replace function public.create_timemachine_job(
  p_user uuid, p_url text, p_host text, p_picks jsonb, p_params jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  n int;
  ws uuid;
  proj uuid;
  claim jsonb;
  new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;

  if not public.has_paid_access(p) then raise exception 'pro_only'; end if;
  if exists (select 1 from public.timemachine_jobs where user_id = p_user and status in ('queued', 'running')) then
    raise exception 'job_running';
  end if;
  n := coalesce(jsonb_array_length(p_picks), 0);
  if n < 2 or n > 20 then raise exception 'bad_picks'; end if;

  ws := public.ensure_personal_workspace(p_user);
  select id into proj from public.projects
    where workspace_id = ws and lower(name) = lower(left(p_host || ' history', 80));
  if proj is null then
    proj := public.create_project(p_user, left(p_host || ' history', 80), 'https://' || p_host || '/', ws);
  end if;

  claim := public.claim_credits(p_user, 'timemachine', left(p_url, 2048), n, 'web', ws);
  if claim->>'billed' not in ('free', 'paid') then
    return jsonb_build_object('started', false, 'reason', claim->>'billed',
                              'used', claim->'used', 'limit', claim->'limit');
  end if;

  insert into public.timemachine_jobs (user_id, project_id, url, host, picks, params, credits, run_id)
    values (p_user, proj, p_url, p_host, p_picks, coalesce(p_params, '{}'::jsonb), n, (claim->>'run_id')::bigint)
    returning id into new_id;
  return jsonb_build_object('started', true, 'job_id', new_id, 'project_id', proj,
                            'used', claim->'used', 'limit', claim->'limit');
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Pruning a member's access
-- ---------------------------------------------------------------------------
-- 000200 revokes invites and context keys below admin and deletes share links
-- below editor. The later streams added more capabilities a person keeps after
-- they lose the role: report links (000500), queued bulk jobs (000500) and
-- queued Deep Crawls (000700). Credits taken for a queued Deep Crawl go back.

create or replace function public.prune_member_access(p_ws uuid, p_target uuid, p_new_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare r int := public.role_rank(p_new_role); j record;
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
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Grants for the functions whose signature changed
-- ---------------------------------------------------------------------------

revoke execute on function public.plan_features(uuid, uuid) from public, anon, authenticated;
grant execute on function public.plan_features(uuid, uuid) to service_role;
