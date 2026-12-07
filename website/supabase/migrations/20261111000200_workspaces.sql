-- Workspaces, roles, invites, comments, baselines and the Team and Agency plans.
--
-- Runs after every earlier migration (accounts, plans_and_credits, vault,
-- monitors, public_changelog, context). The API server stays the only writer
-- (service role); users get select through row-level security.
--
-- THE MODEL
--   * Every user has one personal workspace (kind 'personal'). It is billed by
--     the user's own subscription (Free or Pro), exactly as before.
--   * A team workspace (kind 'team') has members with a role and its own Dodo
--     subscription (Team or Agency). Credits are pooled per workspace.
--   * projects, snapshots, monitors, alerts, public_logs and shares carry a
--     workspace_id. user_id stays: it is who made the row. Every existing
--     insert still works, because a trigger fills workspace_id (from the
--     project, or the user's personal workspace for a new project).
--   * Roles, lowest to highest: viewer < editor < admin < owner.
--       viewer  reads everything in the workspace
--       editor  + saves snapshots, spends credits, manages monitors, comments,
--                 sets baselines, makes share links
--       admin   + publishes changelogs, manages context keys, invites and
--                 removes people below them, renames the workspace
--       owner   + billing, transfers ownership, deletes the workspace
--
-- RLS CHANGES, TABLE BY TABLE (policy names are the earlier ones, replaced)
--   profiles             unchanged: own row only. Teammates' emails reach the
--                        UI through workspace_overview(), never through RLS.
--   runs                 "read own runs" -> own runs, plus every run billed to
--                        a workspace for its admins and owner.
--   plans                unchanged: public.
--   webhook_events       unchanged: no policies, service role only.
--   projects             "own projects"  -> any member of the workspace.
--   snapshots            "own snapshots" -> any member.
--   shares               "own shares"    -> editor and above (a share link is
--                        a capability, so viewers do not list them).
--   monitors             "own monitors"  -> any member.
--   monitor_checks       "own checks"     -> any member of the monitor's workspace.
--   alerts               "own alerts"    -> any member.
--   worker_state         unchanged: no policies.
--   public_logs          "own logs"      -> any member (they can see what is
--                        published; changing it is admin and above in the API).
--   public_log_entries   "own log entries" -> any member of the log's workspace.
--   context_limits       unchanged: public. Team and Agency rows added.
--   context_keys         unchanged: no policies. Only the hash is secret, and
--                        it never reaches a browser. Admin and above in the API.
--   context_usage        unchanged: no policies.
--   credit_status (view) personal credits only (runs billed to a workspace
--                        are counted in the workspace pool, not the user's).
--   NEW workspaces, workspace_members, workspace_invites, comments.
-- Nothing has insert, update or delete policies: every write goes through the
-- API with the service role, which calls the role-checked functions below.

-- ---------------------------------------------------------------------------
-- 1. Plans: seats, and the Team and Agency rows
-- ---------------------------------------------------------------------------

alter table public.plans add column seats int not null default 1 check (seats >= 1);

--   key      monthly  lifetime projects snaps monitors interval shots  seats
insert into public.plans
  (key,      monthly_credits, lifetime_credits, max_projects, max_snapshots_per_project, max_monitors, min_monitor_interval_hours, screenshot_retention_days, seats)
values
  ('team',   1000, null,  50, 200,  25, 24, 180,  5),
  ('agency', 3500, null, 200, 500, 100, 24, 365, 15)
on conflict (key) do update set
  monthly_credits = excluded.monthly_credits, max_projects = excluded.max_projects,
  max_snapshots_per_project = excluded.max_snapshots_per_project, max_monitors = excluded.max_monitors,
  min_monitor_interval_hours = excluded.min_monitor_interval_hours,
  screenshot_retention_days = excluded.screenshot_retention_days, seats = excluded.seats;

-- The Brand Context limits follow the plan; without these rows a Team project
-- could not mint a key at all.
insert into public.context_limits (plan_key, max_keys_per_project, monthly_calls, follow_latest, daily_checks) values
  ('team',   10, 100000, true, null),
  ('agency', 20, 400000, true, null)
on conflict (plan_key) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Workspaces, members, invites
-- ---------------------------------------------------------------------------

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('personal', 'team')),
  name text not null check (char_length(name) between 1 and 60),
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- The team subscription, set by the Dodo webhook. A personal workspace is
  -- billed through its owner's profile and leaves these empty.
  paid_plan text references public.plans (key),
  billing_interval text check (billing_interval in ('month', 'year')),
  subscription_status text,
  subscription_id text,
  dodo_customer_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspaces_personal_unbilled check (kind = 'team' or (paid_plan is null and subscription_id is null))
);
create unique index workspaces_one_personal on public.workspaces (owner_id) where kind = 'personal';
create index workspaces_owner on public.workspaces (owner_id);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'editor', 'viewer')),
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_members_user on public.workspace_members (user_id);
-- Exactly one owner per workspace.
create unique index workspace_members_one_owner on public.workspace_members (workspace_id) where role = 'owner';

create table public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  role text not null check (role in ('admin', 'editor', 'viewer')),
  -- SHA-256 of the emailed token. The token itself is never stored.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz
);
create index workspace_invites_ws on public.workspace_invites (workspace_id);
create unique index workspace_invites_one_pending on public.workspace_invites (workspace_id, email)
  where accepted_at is null and revoked_at is null;

-- ---------------------------------------------------------------------------
-- 3. Role helpers
-- ---------------------------------------------------------------------------

create function public.role_rank(r text) returns int
language sql immutable as $$
  select case r when 'owner' then 4 when 'admin' then 3 when 'editor' then 2 when 'viewer' then 1 else 0 end;
$$;

-- The user's role in a workspace, or null.
create function public.member_role(p_ws uuid, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.workspace_members where workspace_id = p_ws and user_id = p_user;
$$;

create function public.has_ws_role(p_ws uuid, p_user uuid, p_min text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.role_rank(public.member_role(p_ws, p_user)) >= greatest(public.role_rank(p_min), 1);
$$;

-- For policies: is the signed-in user in this workspace at p_min or above?
-- Security definer so the check can read workspace_members without recursing
-- into that table's own policy.
create function public.is_ws_member(p_ws uuid, p_min text default 'viewer') returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.has_ws_role(p_ws, auth.uid(), p_min), false);
$$;

-- The user's personal workspace; made on first use.
create function public.ensure_personal_workspace(p_user uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare ws uuid;
begin
  select id into ws from public.workspaces where owner_id = p_user and kind = 'personal';
  if ws is null then
    insert into public.workspaces (kind, name, owner_id) values ('personal', 'Personal', p_user)
      on conflict (owner_id) where kind = 'personal' do nothing
      returning id into ws;
    if ws is null then
      select id into ws from public.workspaces where owner_id = p_user and kind = 'personal';
    end if;
  end if;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws, p_user, 'owner')
    on conflict do nothing;
  return ws;
end $$;

-- A team workspace's subscription grants access like a profile's does.
create function public.workspace_has_paid_access(w public.workspaces) returns boolean
language sql stable as $$
  select coalesce(
    w.subscription_status = 'active'
      or (w.subscription_status = 'cancelled' and w.current_period_end > now()),
    false);
$$;

-- The plan a workspace gets right now: its owner's plan for a personal one,
-- its own subscription for a team (Free limits when that has lapsed).
create function public.workspace_plan_key(p_ws uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare w public.workspaces; pr public.profiles;
begin
  select * into w from public.workspaces where id = p_ws;
  if w.id is null then return null; end if;
  if w.kind = 'personal' then
    select * into pr from public.profiles where id = w.owner_id;
    if pr.id is null then return 'free'; end if;
    return public.effective_plan(pr);
  end if;
  return case when public.workspace_has_paid_access(w) then coalesce(w.paid_plan, 'team') else 'free' end;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Backfill: a personal workspace for every user, then the rows they own
-- ---------------------------------------------------------------------------

insert into public.workspaces (kind, name, owner_id)
  select 'personal', 'Personal', u.id from auth.users u
  on conflict (owner_id) where kind = 'personal' do nothing;
insert into public.workspace_members (workspace_id, user_id, role)
  select w.id, w.owner_id, 'owner' from public.workspaces w where w.kind = 'personal'
  on conflict do nothing;

-- New sign-ups get a profile and a personal workspace.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  perform public.ensure_personal_workspace(new.id);
  return new;
end;
$$;

-- Add workspace_id, fill it from the owner, then require it.
alter table public.projects      add column workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.snapshots     add column workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.monitors      add column workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.alerts        add column workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.public_logs   add column workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.shares        add column workspace_id uuid references public.workspaces (id) on delete cascade;
-- Set only on runs billed to a team's pooled credits; null means the user's own.
alter table public.runs          add column workspace_id uuid references public.workspaces (id) on delete set null;

update public.projects p set workspace_id = w.id
  from public.workspaces w where w.owner_id = p.user_id and w.kind = 'personal';
update public.snapshots s set workspace_id = p.workspace_id from public.projects p where p.id = s.project_id;
update public.monitors m set workspace_id = p.workspace_id from public.projects p where p.id = m.project_id;
update public.alerts a set workspace_id = m.workspace_id from public.monitors m where m.id = a.monitor_id;
update public.public_logs l set workspace_id = p.workspace_id from public.projects p where p.id = l.project_id;
update public.shares s set workspace_id = sn.workspace_id from public.snapshots sn where sn.id = s.a;
-- Project links (20261111000100_dashboard.sql, when it is present) have no snapshot.
do $$ begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'shares' and column_name = 'project_id') then
    execute 'update public.shares s set workspace_id = p.workspace_id from public.projects p
              where p.id = s.project_id and s.workspace_id is null';
  end if;
end $$;

alter table public.projects    alter column workspace_id set not null;
alter table public.snapshots   alter column workspace_id set not null;
alter table public.monitors    alter column workspace_id set not null;
alter table public.alerts      alter column workspace_id set not null;
alter table public.public_logs alter column workspace_id set not null;
alter table public.shares      alter column workspace_id set not null;

create index projects_ws    on public.projects (workspace_id, created_at);
create index snapshots_ws   on public.snapshots (workspace_id);
create index monitors_ws    on public.monitors (workspace_id);
create index alerts_ws      on public.alerts (workspace_id);
create index public_logs_ws on public.public_logs (workspace_id);
create index shares_ws      on public.shares (workspace_id);
create index runs_ws_created on public.runs (workspace_id, created_at desc) where workspace_id is not null;

-- Names and monitor targets are unique per workspace now, not per user. The
-- index names are kept: the API maps a violation of them to a friendly error.
drop index public.projects_user_name;
create unique index projects_user_name on public.projects (workspace_id, lower(name));
drop index public.monitors_user_project_url;
create unique index monitors_user_project_url on public.monitors (project_id, url);

-- user_id now means "who made it". Deleting a person must not delete a team's
-- work, so those rows keep existing with no author. A personal workspace is
-- still removed with its owner (workspaces.owner_id cascades).
alter table public.projects    drop constraint projects_user_id_fkey,    alter column user_id drop not null,
  add constraint projects_user_id_fkey    foreign key (user_id) references auth.users (id) on delete set null;
alter table public.snapshots   drop constraint snapshots_user_id_fkey,   alter column user_id drop not null,
  add constraint snapshots_user_id_fkey   foreign key (user_id) references auth.users (id) on delete set null;
alter table public.monitors    drop constraint monitors_user_id_fkey,    alter column user_id drop not null,
  add constraint monitors_user_id_fkey    foreign key (user_id) references auth.users (id) on delete set null;
alter table public.alerts      drop constraint alerts_user_id_fkey,      alter column user_id drop not null,
  add constraint alerts_user_id_fkey      foreign key (user_id) references auth.users (id) on delete set null;
alter table public.public_logs drop constraint public_logs_user_id_fkey, alter column user_id drop not null,
  add constraint public_logs_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;
alter table public.shares      drop constraint shares_user_id_fkey,      alter column user_id drop not null,
  add constraint shares_user_id_fkey      foreign key (user_id) references auth.users (id) on delete set null;
alter table public.context_keys drop constraint context_keys_user_id_fkey, alter column user_id drop not null,
  add constraint context_keys_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;
alter table public.runs        drop constraint runs_user_id_fkey,        alter column user_id drop not null,
  add constraint runs_user_id_fkey        foreign key (user_id) references auth.users (id) on delete set null;

-- user_id may now become null (its author's account was deleted), and a
-- snapshot never changes workspace; everything else stays immutable.
create or replace function public.snapshots_immutable() returns trigger
language plpgsql as $$
begin
  if new.data is distinct from old.data
     or new.url is distinct from old.url
     or new.created_at is distinct from old.created_at
     or new.project_id is distinct from old.project_id
     or new.workspace_id is distinct from old.workspace_id
     or (new.user_id is distinct from old.user_id and new.user_id is not null)
     or new.content_hash is distinct from old.content_hash
     or new.schema_v is distinct from old.schema_v
     or new.source is distinct from old.source then
    raise exception 'snapshots are immutable';
  end if;
  return new;
end;
$$;

-- Fill workspace_id on insert so code written before workspaces keeps working.
create function public.fill_workspace_id() returns trigger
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
  end if;
  return new;
end $$;

create trigger projects_fill_ws    before insert on public.projects    for each row execute function public.fill_workspace_id();
create trigger snapshots_fill_ws   before insert on public.snapshots   for each row execute function public.fill_workspace_id();
create trigger monitors_fill_ws    before insert on public.monitors    for each row execute function public.fill_workspace_id();
create trigger alerts_fill_ws      before insert on public.alerts      for each row execute function public.fill_workspace_id();
create trigger public_logs_fill_ws before insert on public.public_logs for each row execute function public.fill_workspace_id();
create trigger shares_fill_ws      before insert on public.shares      for each row execute function public.fill_workspace_id();

-- A project never moves workspace: the copies on its snapshots would go stale.
create function public.project_workspace_fixed() returns trigger
language plpgsql as $$
begin
  if new.workspace_id is distinct from old.workspace_id then
    raise exception 'a project cannot change workspace';
  end if;
  return new;
end $$;
create trigger projects_ws_fixed before update on public.projects
  for each row execute function public.project_workspace_fixed();

-- ---------------------------------------------------------------------------
-- 5. Row-level security
-- ---------------------------------------------------------------------------

alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;

-- Subscription ids and the invite token hash are not for browsers.
revoke all on public.workspaces from anon, authenticated;
grant select (id, kind, name, owner_id, paid_plan, billing_interval, subscription_status, current_period_end, created_at)
  on public.workspaces to authenticated;
revoke all on public.workspace_invites from anon, authenticated;
grant select (id, workspace_id, email, role, invited_by, expires_at, created_at, accepted_at, revoked_at)
  on public.workspace_invites to authenticated;

create policy "members read workspace" on public.workspaces
  for select using (public.is_ws_member(id));
create policy "members read members" on public.workspace_members
  for select using (public.is_ws_member(workspace_id));
create policy "admins read invites" on public.workspace_invites
  for select using (public.is_ws_member(workspace_id, 'admin'));

drop policy "read own runs" on public.runs;
create policy "read own runs" on public.runs for select using (
  auth.uid() = user_id
  or (workspace_id is not null and public.is_ws_member(workspace_id, 'admin')));

drop policy "own projects" on public.projects;
create policy "members read projects" on public.projects for select using (public.is_ws_member(workspace_id));
drop policy "own snapshots" on public.snapshots;
create policy "members read snapshots" on public.snapshots for select using (public.is_ws_member(workspace_id));
drop policy "own shares" on public.shares;
create policy "editors read shares" on public.shares for select using (public.is_ws_member(workspace_id, 'editor'));

drop policy "own monitors" on public.monitors;
create policy "members read monitors" on public.monitors for select using (public.is_ws_member(workspace_id));
drop policy "own alerts" on public.alerts;
create policy "members read alerts" on public.alerts for select using (public.is_ws_member(workspace_id));
drop policy "own checks" on public.monitor_checks;
create policy "members read checks" on public.monitor_checks for select using (
  exists (select 1 from public.monitors m where m.id = monitor_id and public.is_ws_member(m.workspace_id)));

drop policy "own logs" on public.public_logs;
create policy "members read logs" on public.public_logs for select using (public.is_ws_member(workspace_id));
drop policy "own log entries" on public.public_log_entries;
create policy "members read log entries" on public.public_log_entries for select using (
  exists (select 1 from public.public_logs l where l.id = log_id and public.is_ws_member(l.workspace_id)));

-- Personal credits only: runs billed to a team's pool are not the user's own.
create or replace view public.credit_status with (security_invoker = true) as
select
  p.id as user_id,
  pl.key as plan,
  public.has_paid_access(p) as monthly,
  p.billing_interval,
  case when public.has_paid_access(p) then coalesce(pl.monthly_credits, 0)
       else coalesce(pl.lifetime_credits, 0) end as credits_limit,
  case when public.has_paid_access(p) then
         coalesce((select sum(r.units) from public.runs r
                    where r.user_id = p.id and r.billed_as = 'paid' and r.workspace_id is null
                      and r.created_at >= public.credit_period_start()), 0)
       else p.free_runs_used end as credits_used,
  case when public.has_paid_access(p) then public.credit_period_start() + interval '1 month' end as resets_at,
  pl.max_projects,
  pl.max_monitors
from public.profiles p
join public.plans pl on pl.key = public.effective_plan(p);

-- ---------------------------------------------------------------------------
-- 6. Baselines and comments
-- ---------------------------------------------------------------------------

-- The baseline of a page is the snapshot its monitor diffs against. It is kept
-- in step with monitors.last_snapshot_id by a trigger, so the worker moving the
-- reference after a confirmed change and a person rolling back both show up.
alter table public.snapshots add column is_baseline boolean not null default false;
create unique index snapshots_one_baseline on public.snapshots (project_id, url) where is_baseline;

update public.snapshots s set is_baseline = true
  from (select distinct on (project_id, url) last_snapshot_id as id from public.monitors
         where last_snapshot_id is not null order by project_id, url, created_at desc) m
 where s.id = m.id;

create function public.sync_baseline() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.last_snapshot_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.last_snapshot_id is not distinct from old.last_snapshot_id then return new; end if;
  update public.snapshots set is_baseline = false
    where project_id = new.project_id and url = new.url and is_baseline and id <> new.last_snapshot_id;
  update public.snapshots set is_baseline = true where id = new.last_snapshot_id and not is_baseline;
  return new;
end $$;
create trigger monitors_sync_baseline after insert or update of last_snapshot_id on public.monitors
  for each row execute function public.sync_baseline();

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  snapshot_id uuid not null references public.snapshots (id) on delete cascade,
  -- What the comment is about: the whole snapshot, one token (target_key like
  -- 'colors.role.primary') or one component (target_key like 'button').
  target_kind text not null default 'snapshot' check (target_kind in ('snapshot', 'token', 'component')),
  target_key text check (char_length(target_key) between 1 and 200),
  parent_id uuid references public.comments (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  mentions uuid[] not null default '{}' check (cardinality(mentions) <= 10),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  constraint comments_target_key check ((target_kind = 'snapshot') = (target_key is null))
);
create index comments_snapshot on public.comments (snapshot_id, created_at);
create index comments_project on public.comments (project_id, created_at desc);
create index comments_parent on public.comments (parent_id) where parent_id is not null;

alter table public.comments enable row level security;
create policy "members read comments" on public.comments for select using (public.is_ws_member(workspace_id));

-- ---------------------------------------------------------------------------
-- 7. Plan-aware versions of the existing functions
-- ---------------------------------------------------------------------------
-- Same names and arguments as before, with an optional workspace added where
-- the caller can choose one. A call that names none behaves as it used to: it
-- acts in the user's personal workspace. Functions whose argument list changed
-- are dropped first, so a call never matches two of them.

drop function public.claim_credits(uuid, text, text, int, text);
drop function public.create_project(uuid, text, text);
drop function public.vault_limits(uuid);
drop function public.monitor_limits(uuid);

-- Spend p_units credits. For a personal workspace (the default) this is the
-- old rule: the user's free runs, or their Pro month. For a team workspace the
-- pool belongs to the workspace: one month of the Team or Agency allowance,
-- spent by any editor or above (monitors spend it without a person).
-- Returns { billed: 'free' | 'paid' | 'denied' | 'quota' | 'forbidden', run_id, used, limit }.
create function public.claim_credits(
  p_user uuid, p_tool text, p_url text, p_units int default 1, p_source text default 'web',
  p_workspace uuid default null, p_monitor uuid default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  pl public.plans;
  w public.workspaces;
  mon public.monitors;
  used int;
  lim int;
  run bigint;
begin
  if p_units is null or p_units < 1 then
    raise exception 'p_units must be at least 1';
  end if;

  -- A scheduled check is billed to the workspace its monitor belongs to, found
  -- here from the monitor id. Nothing the caller passes (user or workspace) can
  -- move the charge to another account, and a monitor run with no valid monitor
  -- id is refused.
  if p_source = 'monitor' then
    select * into mon from public.monitors where id = p_monitor;
    if mon.id is null then return jsonb_build_object('billed', 'forbidden'); end if;
    if p_workspace is not null and p_workspace <> mon.workspace_id then
      return jsonb_build_object('billed', 'forbidden');
    end if;
    p_workspace := mon.workspace_id;
    p_user := mon.user_id;
  elsif p_monitor is not null then
    return jsonb_build_object('billed', 'forbidden');
  end if;

  if p_workspace is not null then
    select * into w from public.workspaces where id = p_workspace;
    if w.id is null then return jsonb_build_object('billed', 'forbidden'); end if;
  end if;

  if w.id is not null and w.kind = 'team' then
    -- The row lock serialises everyone spending this pool.
    select * into w from public.workspaces where id = p_workspace for update;
    if p_source <> 'monitor' and not public.has_ws_role(p_workspace, p_user, 'editor') then
      return jsonb_build_object('billed', 'forbidden');
    end if;
    if not public.workspace_has_paid_access(w) then
      return jsonb_build_object('billed', 'denied', 'used', 0, 'limit', 0);
    end if;
    select * into pl from public.plans where key = coalesce(w.paid_plan, 'team');
    lim := coalesce(pl.monthly_credits, 0);
    select coalesce(sum(units), 0) into used from public.runs
      where workspace_id = p_workspace and billed_as = 'paid' and created_at >= public.credit_period_start();
    if used + p_units > lim then
      return jsonb_build_object('billed', 'quota', 'used', used, 'limit', lim);
    end if;
    insert into public.runs (user_id, workspace_id, tool, url, billed_as, units, source)
      values (p_user, p_workspace, p_tool, p_url, 'paid', p_units, p_source) returning id into run;
    return jsonb_build_object('billed', 'paid', 'run_id', run, 'used', used + p_units, 'limit', lim);
  end if;

  -- A personal workspace is its owner's own account.
  if w.id is not null and w.owner_id <> p_user and p_source <> 'monitor' then
    return jsonb_build_object('billed', 'forbidden');
  end if;
  if w.id is not null then p_user := w.owner_id; end if;
  if p_user is null then return jsonb_build_object('billed', 'forbidden'); end if;

  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;
  select * into pl from public.plans where key = public.effective_plan(p);
  if pl.key is null then
    raise exception 'no plan row for %', public.effective_plan(p);
  end if;

  if public.has_paid_access(p) then
    lim := coalesce(pl.monthly_credits, 0);
    select coalesce(sum(units), 0) into used from public.runs
      where user_id = p_user and billed_as = 'paid' and workspace_id is null
        and created_at >= public.credit_period_start();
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

-- Add a project to a workspace (the user's personal one by default). Raises
-- 'forbidden' (a viewer), 'project_not_found' (not a member) and 'project_limit'.
create function public.create_project(p_user uuid, p_name text, p_root_url text, p_workspace uuid default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  ws uuid;
  pl public.plans;
  role text;
  new_id uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  ws := coalesce(p_workspace, public.ensure_personal_workspace(p_user));
  perform 1 from public.workspaces where id = ws for update;
  if not found then raise exception 'project_not_found'; end if;
  role := public.member_role(ws, p_user);
  if role is null then raise exception 'project_not_found'; end if;
  if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;

  select * into pl from public.plans where key = public.workspace_plan_key(ws);
  if (select count(*) from public.projects where workspace_id = ws) >= pl.max_projects then
    raise exception 'project_limit';
  end if;

  insert into public.projects (user_id, workspace_id, name, root_url)
    values (p_user, ws, p_name, p_root_url) returning id into new_id;
  return new_id;
end;
$$;

-- What this workspace's plan allows, and how much is used.
create function public.vault_limits(p_user uuid, p_workspace uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ws uuid; pl public.plans;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  if p_workspace is not null and public.member_role(p_workspace, p_user) is null then
    raise exception 'workspace_not_found';
  end if;
  ws := coalesce(p_workspace, public.ensure_personal_workspace(p_user));
  select * into pl from public.plans where key = public.workspace_plan_key(ws);
  return jsonb_build_object(
    'plan', pl.key,
    'workspace', ws,
    'max_projects', pl.max_projects,
    'max_snapshots_per_project', pl.max_snapshots_per_project,
    'screenshot_retention_days', pl.screenshot_retention_days,
    'projects', (select count(*) from public.projects where workspace_id = ws)
  );
end;
$$;

-- The one snapshot writer. p_user is the person saving (or the monitor's
-- creator, for source 'monitor', which needs no role).
--   * 'project_not_found'  no such project, or the user is not in its workspace
--   * 'forbidden'          the user is a viewer
--   * 'project_readonly'   after a downgrade, projects beyond the plan's count are read-only
--   * 'project_full'       at its limit and every snapshot is pinned or a baseline
create or replace function public.save_snapshot(
  p_user uuid, p_project uuid, p_url text, p_source text, p_engine text,
  p_data jsonb, p_hash text, p_run bigint
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  pl public.plans;
  proj public.projects;
  role text;
  new_id uuid;
  oldest uuid;
begin
  select * into proj from public.projects where id = p_project;
  if proj.id is null then raise exception 'project_not_found'; end if;
  perform 1 from public.workspaces where id = proj.workspace_id for update;
  select * into proj from public.projects where id = p_project for update;

  if p_source <> 'monitor' then
    role := public.member_role(proj.workspace_id, p_user);
    if role is null then raise exception 'project_not_found'; end if;
    if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;
  end if;

  select * into pl from public.plans where key = public.workspace_plan_key(proj.workspace_id);

  -- Only the oldest max_projects projects stay writable after a downgrade.
  if not exists (
    select 1 from (
      select id from public.projects where workspace_id = proj.workspace_id
      order by created_at, id limit pl.max_projects
    ) allowed where allowed.id = p_project
  ) then
    raise exception 'project_readonly';
  end if;

  while (select count(*) from public.snapshots where project_id = p_project) >= pl.max_snapshots_per_project loop
    select id into oldest from public.snapshots
      where project_id = p_project and not pinned and not is_baseline
      order by created_at, id limit 1;
    if oldest is null then
      raise exception 'project_full';
    end if;
    delete from public.snapshots where id = oldest;
  end loop;

  insert into public.snapshots (project_id, user_id, workspace_id, url, source, engine_version, data, content_hash, run_id)
    values (p_project, p_user, proj.workspace_id, p_url, p_source, p_engine, p_data, p_hash, p_run)
    returning id into new_id;
  return new_id;
end;
$$;

-- Make a snapshot the baseline of its page: the monitor on that page diffs
-- against it from now on (a rollback). Without a monitor it only gets the mark.
-- Raises 'snapshot_not_found' and 'forbidden'.
create function public.set_baseline(p_user uuid, p_snapshot uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.snapshots; role text; n int;
begin
  select * into s from public.snapshots where id = p_snapshot;
  if s.id is null then raise exception 'snapshot_not_found'; end if;
  role := public.member_role(s.workspace_id, p_user);
  if role is null then raise exception 'snapshot_not_found'; end if;
  if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;
  perform 1 from public.workspaces where id = s.workspace_id for update;

  update public.monitors set last_snapshot_id = s.id, pending = null
    where project_id = s.project_id and url = s.url;
  get diagnostics n = row_count;
  update public.snapshots set is_baseline = false
    where project_id = s.project_id and url = s.url and is_baseline and id <> s.id;
  update public.snapshots set is_baseline = true where id = s.id;
  return jsonb_build_object('snapshot_id', s.id, 'monitors_updated', n);
end $$;

-- ---- monitors ----

create function public.monitor_limits(p_user uuid, p_workspace uuid default null)
returns table (plan text, max_monitors int, min_interval_hours int, monitors int)
language plpgsql stable security definer set search_path = '' as $$
declare ws uuid;
begin
  if p_workspace is not null and public.member_role(p_workspace, p_user) is null then
    raise exception 'workspace_not_found';
  end if;
  ws := coalesce(p_workspace, (select id from public.workspaces where owner_id = p_user and kind = 'personal'));
  return query
    select pl.key, pl.max_monitors, pl.min_monitor_interval_hours,
           (select count(*)::int from public.monitors m where m.workspace_id = ws)
      from public.plans pl where pl.key = coalesce(public.workspace_plan_key(ws), 'free');
end $$;

create or replace function public.create_monitor(p_user uuid, p_project uuid, p_url text,
                                      p_interval_hours int, p_min_severity text default 'minor')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  proj public.projects; pl public.plans; n int; new_id uuid; role text;
begin
  select * into proj from public.projects where id = p_project;
  if proj.id is null then raise exception 'project_not_found'; end if;
  perform 1 from public.workspaces where id = proj.workspace_id for update;
  role := public.member_role(proj.workspace_id, p_user);
  if role is null then raise exception 'project_not_found'; end if;
  if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;

  select * into pl from public.plans where key = public.workspace_plan_key(proj.workspace_id);
  if pl.max_monitors <= 0 then raise exception 'monitor_limit'; end if;
  if p_interval_hours not in (24, 72, 168) then raise exception 'bad_interval'; end if;
  if p_interval_hours < pl.min_monitor_interval_hours then raise exception 'interval_too_short'; end if;
  -- Every monitor counts, paused ones too, so pausing and re-adding cannot
  -- grow the list past the plan (this also covers the running count).
  select count(*) into n from public.monitors where workspace_id = proj.workspace_id;
  if n >= pl.max_monitors then raise exception 'monitor_limit'; end if;

  insert into public.monitors (user_id, workspace_id, project_id, url, interval_hours, min_severity)
    values (p_user, proj.workspace_id, p_project, p_url, p_interval_hours, coalesce(p_min_severity, 'minor'))
    returning id into new_id;
  return new_id;
end $$;

-- A null p_user is the worker acting for the system (it resumes monitors that
-- were paused for credits); a person needs editor or above in the workspace.
create or replace function public.update_monitor(p_user uuid, p_id uuid,
                                      p_status text default null, p_interval_hours int default null,
                                      p_min_severity text default null, p_notify_email boolean default null)
returns public.monitors language plpgsql security definer set search_path = '' as $$
declare
  pl public.plans; m public.monitors; n int; role text;
begin
  select * into m from public.monitors where id = p_id;
  if m.id is null then raise exception 'monitor_not_found'; end if;
  if p_user is not null then
    role := public.member_role(m.workspace_id, p_user);
    if role is null then raise exception 'monitor_not_found'; end if;
    if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;
  end if;
  perform 1 from public.workspaces where id = m.workspace_id for update;
  select * into m from public.monitors where id = p_id for update;
  select * into pl from public.plans where key = public.workspace_plan_key(m.workspace_id);

  if p_status is not null and p_status not in ('active', 'paused') then raise exception 'bad_status'; end if;
  if p_interval_hours is not null and p_interval_hours not in (24, 72, 168) then raise exception 'bad_interval'; end if;
  -- Turning a monitor on (from paused, failing-paused or quota) is checked
  -- like creating one: the plan must allow monitors, the interval must still
  -- meet the plan minimum, and the other running monitors must leave room.
  if p_status = 'active' and m.status <> 'active' then
    if pl.max_monitors <= 0 then raise exception 'monitor_limit'; end if;
    select count(*) into n from public.monitors
      where workspace_id = m.workspace_id and id <> p_id and status in ('active', 'failing');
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

-- Remove a monitor. Raises 'monitor_not_found' and 'forbidden'.
create function public.delete_monitor(p_user uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.monitors; role text;
begin
  select * into m from public.monitors where id = p_id;
  if m.id is null then raise exception 'monitor_not_found'; end if;
  role := public.member_role(m.workspace_id, p_user);
  if role is null then raise exception 'monitor_not_found'; end if;
  if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;
  delete from public.monitors where id = p_id;
end $$;

-- Snapshots whose screenshot is past the retention of their workspace's plan.
-- Pinned snapshots and baselines are kept. The sweeper deletes the files.
create or replace function public.expired_screenshot_ids(p_limit int default 500) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select s.id
    from public.snapshots s
    join public.plans pl on pl.key = public.workspace_plan_key(s.workspace_id)
   where s.has_screenshot and not s.pinned and not s.is_baseline
     and s.created_at < now() - make_interval(days => pl.screenshot_retention_days)
   limit p_limit;
$$;

-- ---- public changelogs ----
-- Publishing puts a page on the open web, so it needs admin or above.
create or replace function public.create_public_log(
  p_user uuid, p_project uuid, p_title text, p_site_url text, p_host text,
  p_token text, p_verify_token text, p_max int default 10
) returns public.public_logs
language plpgsql security definer set search_path = '' as $$
declare
  proj public.projects;
  existing public.public_logs;
  made public.public_logs;
  role text;
begin
  select * into proj from public.projects where id = p_project;
  if proj.id is null then raise exception 'project_not_found'; end if;
  perform 1 from public.workspaces where id = proj.workspace_id for update;
  role := public.member_role(proj.workspace_id, p_user);
  if role is null then raise exception 'project_not_found'; end if;
  if public.role_rank(role) < 3 then raise exception 'forbidden'; end if;

  select * into existing from public.public_logs where project_id = p_project;
  if found then
    -- Re-publishing an unpublished log keeps its token, slug and entries.
    update public.public_logs set enabled = true, unpublished_at = null
      where id = existing.id returning * into made;
    return made;
  end if;

  if (select count(*) from public.public_logs where workspace_id = proj.workspace_id) >= p_max then
    raise exception 'log_limit';
  end if;

  insert into public.public_logs (user_id, workspace_id, project_id, title, site_url, host, token, verify_token)
    values (p_user, proj.workspace_id, p_project, p_title, p_site_url, p_host, p_token, p_verify_token)
    returning * into made;
  return made;
end $$;

-- ---- Brand Context ----
-- Limits follow the project's workspace plan. Keys are secrets, so minting and
-- revoking need admin or above; reading usage needs only membership.

create function public.context_limits_for_project(p_project uuid) returns public.context_limits
language plpgsql stable security definer set search_path = '' as $$
declare lim public.context_limits;
begin
  select cl.* into lim from public.context_limits cl
    join public.projects pr on pr.id = p_project
   where cl.plan_key = public.workspace_plan_key(pr.workspace_id);
  return lim;
end $$;

create or replace function public.create_context_key(p_user uuid, p_project uuid, p_label text,
                                          p_hash text, p_prefix text, p_snapshot uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare proj public.projects; lim public.context_limits; n int; kid uuid; role text;
begin
  -- Lock the project so two tabs cannot both take the last slot.
  select * into proj from public.projects where id = p_project for update;
  if proj.id is null then raise exception 'project_not_found'; end if;
  role := public.member_role(proj.workspace_id, p_user);
  if role is null then raise exception 'project_not_found'; end if;
  if public.role_rank(role) < 3 then raise exception 'forbidden'; end if;

  lim := public.context_limits_for_project(p_project);
  if lim.plan_key is null then raise exception 'project_not_found'; end if;

  select count(*) into n from public.context_keys where project_id = p_project and revoked_at is null;
  if n >= lim.max_keys_per_project then raise exception 'key_limit'; end if;

  if p_snapshot is null and not lim.follow_latest then raise exception 'pin_required'; end if;
  if p_snapshot is not null then
    perform 1 from public.snapshots where id = p_snapshot and project_id = p_project;
    if not found then raise exception 'snapshot_not_found'; end if;
  end if;

  insert into public.context_keys (user_id, project_id, label, key_hash, key_prefix, follow_latest, snapshot_id)
    values (p_user, p_project, p_label, p_hash, p_prefix, p_snapshot is null, p_snapshot)
    returning id into kid;
  return kid;
end $$;

create or replace function public.revoke_context_key(p_user uuid, p_key uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare k public.context_keys; ws uuid;
begin
  select * into k from public.context_keys where id = p_key and revoked_at is null;
  if k.id is null then return false; end if;
  select workspace_id into ws from public.projects where id = k.project_id;
  if not public.has_ws_role(ws, p_user, 'admin') then return false; end if;
  update public.context_keys set revoked_at = now() where id = p_key;
  return true;
end $$;

create or replace function public.use_context_key(p_hash text, p_units int default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.context_keys; lim public.context_limits; used int; m date := date_trunc('month', now())::date;
begin
  select * into k from public.context_keys where key_hash = p_hash;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if k.revoked_at is not null then return jsonb_build_object('ok', false, 'reason', 'revoked'); end if;

  lim := public.context_limits_for_project(k.project_id);
  if lim.plan_key is null then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;

  -- The monthly allowance is per project, shared by its keys.
  perform pg_advisory_xact_lock(hashtextextended(k.project_id::text, 0));
  select coalesce(sum(calls), 0) into used from public.context_usage where project_id = k.project_id and month = m;

  if p_units > 0 then
    if used + p_units > lim.monthly_calls then
      return jsonb_build_object('ok', false, 'reason', 'quota', 'used', used, 'limit', lim.monthly_calls);
    end if;
    insert into public.context_usage (key_id, project_id, month, calls) values (k.id, k.project_id, m, p_units)
      on conflict (key_id, month) do update set calls = public.context_usage.calls + p_units;
    used := used + p_units;
  end if;

  update public.context_keys set last_used_at = now()
    where id = k.id and (last_used_at is null or last_used_at < now() - interval '1 minute');

  return jsonb_build_object('ok', true, 'key_id', k.id, 'user_id', k.user_id, 'project_id', k.project_id,
                            'snapshot_id', k.snapshot_id, 'follow_latest', k.follow_latest,
                            'used', used, 'limit', lim.monthly_calls);
end $$;

create or replace function public.context_usage_for(p_user uuid, p_project uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare lim public.context_limits; used int; ws uuid;
begin
  select workspace_id into ws from public.projects where id = p_project;
  if ws is null or not public.has_ws_role(ws, p_user, 'viewer') then raise exception 'project_not_found'; end if;
  lim := public.context_limits_for_project(p_project);
  select coalesce(sum(calls), 0) into used from public.context_usage
    where project_id = p_project and month = date_trunc('month', now())::date;
  return jsonb_build_object('used', used, 'limit', lim.monthly_calls, 'max_keys', lim.max_keys_per_project,
                            'follow_latest', lim.follow_latest, 'daily_checks', lim.daily_checks, 'plan', lim.plan_key);
end $$;

-- ---------------------------------------------------------------------------
-- 8. Workspace management
-- ---------------------------------------------------------------------------
-- Errors: 'forbidden', 'workspace_not_found', 'personal_workspace' (members and
-- billing belong to team workspaces), 'seat_limit', 'already_member',
-- 'invite_invalid', 'invite_expired', 'email_mismatch', 'bad_role',
-- 'workspace_limit', 'subscription_active', 'owner_cannot_leave'.

create function public.create_team_workspace(p_user uuid, p_name text, p_max_owned int default 5) returns uuid
language plpgsql security definer set search_path = '' as $$
declare ws uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  perform 1 from public.profiles where id = p_user for update;
  if (select count(*) from public.workspaces where owner_id = p_user and kind = 'team') >= p_max_owned then
    raise exception 'workspace_limit';
  end if;
  insert into public.workspaces (kind, name, owner_id) values ('team', btrim(p_name), p_user) returning id into ws;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws, p_user, 'owner');
  return ws;
end $$;

-- Seats in use: people plus invites that could still be accepted.
create function public.workspace_seats_used(p_ws uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.workspace_members where workspace_id = p_ws)::int
       + (select count(*) from public.workspace_invites
           where workspace_id = p_ws and accepted_at is null and revoked_at is null and expires_at > now())::int;
$$;

-- Invite someone by email. The seat is reserved while the invite is open and
-- the limit is checked here, under the workspace lock, so two admins cannot
-- both take the last seat. p_actor may invite roles below their own.
create function public.create_invite(p_user uuid, p_ws uuid, p_email text, p_role text,
                                     p_token_hash text, p_expires_at timestamptz)
returns public.workspace_invites
language plpgsql security definer set search_path = '' as $$
declare w public.workspaces; pl public.plans; actor text; made public.workspace_invites; mail text := lower(btrim(p_email));
begin
  select * into w from public.workspaces where id = p_ws for update;
  if w.id is null then raise exception 'workspace_not_found'; end if;
  actor := public.member_role(p_ws, p_user);
  if actor is null then raise exception 'workspace_not_found'; end if;
  if w.kind <> 'team' then raise exception 'personal_workspace'; end if;
  if public.role_rank(actor) < 3 then raise exception 'forbidden'; end if;
  if p_role not in ('admin', 'editor', 'viewer') then raise exception 'bad_role'; end if;
  if public.role_rank(p_role) >= public.role_rank(actor) then raise exception 'forbidden'; end if;

  if exists (select 1 from public.workspace_members m join public.profiles pr on pr.id = m.user_id
              where m.workspace_id = p_ws and lower(pr.email) = mail) then
    raise exception 'already_member';
  end if;

  -- A new invite to the same address replaces the old one (this is also resend).
  update public.workspace_invites set revoked_at = now()
    where workspace_id = p_ws and email = mail and accepted_at is null and revoked_at is null;

  select * into pl from public.plans where key = public.workspace_plan_key(p_ws);
  if public.workspace_seats_used(p_ws) >= pl.seats then raise exception 'seat_limit'; end if;

  insert into public.workspace_invites (workspace_id, email, role, token_hash, invited_by, expires_at)
    values (p_ws, mail, p_role, p_token_hash, p_user, p_expires_at) returning * into made;
  return made;
end $$;

-- Take an invite. The signed-in user's verified email must be the invited one.
-- Returns { workspace_id, role, name }.
create function public.accept_invite(p_user uuid, p_email text, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare i public.workspace_invites; w public.workspaces; pl public.plans; members int;
begin
  select * into i from public.workspace_invites where token_hash = p_token_hash;
  if i.id is null or i.revoked_at is not null then raise exception 'invite_invalid'; end if;
  select * into w from public.workspaces where id = i.workspace_id for update;
  select * into i from public.workspace_invites where id = i.id for update;
  if i.accepted_at is not null then raise exception 'invite_invalid'; end if;
  if i.expires_at <= now() then raise exception 'invite_expired'; end if;
  if lower(btrim(p_email)) <> i.email then raise exception 'email_mismatch'; end if;
  -- The person who invited must still be an admin or owner, above the role offered.
  if i.invited_by is null or not public.has_ws_role(w.id, i.invited_by, 'admin')
     or public.role_rank(public.member_role(w.id, i.invited_by)) <= public.role_rank(i.role) then
    raise exception 'invite_invalid';
  end if;

  if not exists (select 1 from public.workspace_members where workspace_id = w.id and user_id = p_user) then
    select * into pl from public.plans where key = public.workspace_plan_key(w.id);
    select count(*) into members from public.workspace_members where workspace_id = w.id;
    -- This invite's own seat is already counted as an invite, not a member.
    if members + 1 > pl.seats then raise exception 'seat_limit'; end if;
    insert into public.workspace_members (workspace_id, user_id, role, invited_by)
      values (w.id, p_user, i.role, i.invited_by);
  end if;
  update public.workspace_invites set accepted_at = now(), accepted_by = p_user where id = i.id;
  return jsonb_build_object('workspace_id', w.id, 'role', i.role, 'name', w.name);
end $$;

-- Take back what a person made with a role they no longer have. p_new_role is
-- null when they left the workspace. In the caller's transaction:
--   below admin   invites they sent are revoked, and Brand Context keys they
--                 minted for this workspace's projects are revoked
--   below editor  share links they made here are deleted
create function public.prune_member_access(p_ws uuid, p_target uuid, p_new_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare r int := public.role_rank(p_new_role);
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
  end if;
end $$;

create function public.revoke_invite(p_user uuid, p_invite uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare i public.workspace_invites;
begin
  select * into i from public.workspace_invites where id = p_invite and accepted_at is null and revoked_at is null;
  if i.id is null then return false; end if;
  if not public.has_ws_role(i.workspace_id, p_user, 'admin') then raise exception 'forbidden'; end if;
  update public.workspace_invites set revoked_at = now() where id = p_invite;
  return true;
end $$;

-- Change a member's role. Giving someone 'owner' hands the workspace over: only
-- the owner can, and they become an admin. Otherwise the actor must outrank
-- both the member's current role and the new one.
create function public.change_member_role(p_user uuid, p_ws uuid, p_target uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
declare w public.workspaces; actor text; cur text;
begin
  select * into w from public.workspaces where id = p_ws for update;
  if w.id is null then raise exception 'workspace_not_found'; end if;
  actor := public.member_role(p_ws, p_user);
  cur := public.member_role(p_ws, p_target);
  if actor is null then raise exception 'workspace_not_found'; end if;
  if cur is null then raise exception 'member_not_found'; end if;
  if w.kind <> 'team' then raise exception 'personal_workspace'; end if;
  if p_role not in ('owner', 'admin', 'editor', 'viewer') then raise exception 'bad_role'; end if;
  if p_target = p_user then raise exception 'forbidden'; end if;
  if public.role_rank(actor) < 3 then raise exception 'forbidden'; end if;

  if p_role = 'owner' then
    if actor <> 'owner' then raise exception 'forbidden'; end if;
    update public.workspace_members set role = 'admin' where workspace_id = p_ws and user_id = p_user;
    update public.workspace_members set role = 'owner' where workspace_id = p_ws and user_id = p_target;
    update public.workspaces set owner_id = p_target, updated_at = now() where id = p_ws;
    return;
  end if;
  if public.role_rank(actor) <= public.role_rank(cur) or public.role_rank(actor) <= public.role_rank(p_role) then
    raise exception 'forbidden';
  end if;
  update public.workspace_members set role = p_role where workspace_id = p_ws and user_id = p_target;
  perform public.prune_member_access(p_ws, p_target, p_role);
end $$;

-- Remove a member, or leave (p_target = p_user). The owner cannot leave without
-- handing over; an admin can remove editors and viewers; the owner anyone.
create function public.remove_member(p_user uuid, p_ws uuid, p_target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare w public.workspaces; actor text; cur text;
begin
  select * into w from public.workspaces where id = p_ws for update;
  if w.id is null then raise exception 'workspace_not_found'; end if;
  actor := public.member_role(p_ws, p_user);
  cur := public.member_role(p_ws, p_target);
  if actor is null then raise exception 'workspace_not_found'; end if;
  if cur is null then raise exception 'member_not_found'; end if;
  if w.kind <> 'team' then raise exception 'personal_workspace'; end if;
  if p_target = p_user then
    if cur = 'owner' then raise exception 'owner_cannot_leave'; end if;
  elsif public.role_rank(actor) < 3 or public.role_rank(actor) <= public.role_rank(cur) then
    raise exception 'forbidden';
  end if;
  delete from public.workspace_members where workspace_id = p_ws and user_id = p_target;
  perform public.prune_member_access(p_ws, p_target, null);
end $$;

create function public.rename_workspace(p_user uuid, p_ws uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare w public.workspaces;
begin
  select * into w from public.workspaces where id = p_ws;
  if w.id is null or public.member_role(p_ws, p_user) is null then raise exception 'workspace_not_found'; end if;
  if w.kind <> 'team' then raise exception 'personal_workspace'; end if;
  if not public.has_ws_role(p_ws, p_user, 'admin') then raise exception 'forbidden'; end if;
  update public.workspaces set name = btrim(p_name), updated_at = now() where id = p_ws;
end $$;

-- Delete a team workspace and everything in it. The owner only, and only once
-- the subscription is over, so nobody loses a paid workspace by accident.
create function public.delete_workspace(p_user uuid, p_ws uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare w public.workspaces;
begin
  select * into w from public.workspaces where id = p_ws for update;
  if w.id is null or public.member_role(p_ws, p_user) is null then raise exception 'workspace_not_found'; end if;
  if w.kind <> 'team' then raise exception 'personal_workspace'; end if;
  if w.owner_id <> p_user then raise exception 'forbidden'; end if;
  if public.workspace_has_paid_access(w) then raise exception 'subscription_active'; end if;
  delete from public.workspaces where id = p_ws;
end $$;

-- The workspaces a user belongs to, each with their role and the plan.
create function public.my_workspaces(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.ensure_personal_workspace(p_user);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', w.id, 'kind', w.kind, 'name', w.name, 'role', m.role,
             'plan', public.workspace_plan_key(w.id), 'owner_id', w.owner_id)
           order by (w.kind = 'personal') desc, w.created_at)
      from public.workspace_members m join public.workspaces w on w.id = m.workspace_id
     where m.user_id = p_user), '[]'::jsonb);
end $$;

-- Everything the /workspace page shows. Members see the people list; only
-- admins and the owner see invites. Emails come from profiles.
create function public.workspace_overview(p_user uuid, p_ws uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w public.workspaces; role text; pl public.plans; plan_key text; used int; lim int;
begin
  select * into w from public.workspaces where id = p_ws;
  role := public.member_role(p_ws, p_user);
  if w.id is null or role is null then raise exception 'workspace_not_found'; end if;
  plan_key := public.workspace_plan_key(p_ws);
  select * into pl from public.plans where key = plan_key;

  if w.kind = 'team' then
    lim := case when public.workspace_has_paid_access(w) then coalesce(pl.monthly_credits, 0) else 0 end;
    select coalesce(sum(units), 0) into used from public.runs
      where workspace_id = p_ws and billed_as = 'paid' and created_at >= public.credit_period_start();
  else
    lim := coalesce(pl.monthly_credits, pl.lifetime_credits, 0);
    used := 0;
  end if;

  return jsonb_build_object(
    'id', w.id, 'kind', w.kind, 'name', w.name, 'role', role, 'owner_id', w.owner_id,
    'plan', plan_key, 'billing_interval', w.billing_interval,
    'subscription_status', w.subscription_status, 'current_period_end', w.current_period_end,
    'has_billing', w.dodo_customer_id is not null,
    'seats', pl.seats, 'seats_used', public.workspace_seats_used(p_ws),
    'limits', jsonb_build_object(
      'projects', pl.max_projects, 'monitors', pl.max_monitors, 'credits', lim, 'credits_used', used),
    'counts', jsonb_build_object(
      'projects', (select count(*) from public.projects where workspace_id = p_ws),
      'monitors', (select count(*) from public.monitors where workspace_id = p_ws)),
    'members', (select coalesce(jsonb_agg(jsonb_build_object(
                  'user_id', m.user_id, 'email', pr.email, 'role', m.role, 'joined_at', m.created_at)
                  order by public.role_rank(m.role) desc, m.created_at), '[]'::jsonb)
                from public.workspace_members m left join public.profiles pr on pr.id = m.user_id
                where m.workspace_id = p_ws),
    'invites', case when public.role_rank(role) >= 3 then
                (select coalesce(jsonb_agg(jsonb_build_object(
                    'id', i.id, 'email', i.email, 'role', i.role, 'expires_at', i.expires_at,
                    'created_at', i.created_at, 'expired', i.expires_at <= now())
                    order by i.created_at desc), '[]'::jsonb)
                 from public.workspace_invites i
                 where i.workspace_id = p_ws and i.accepted_at is null and i.revoked_at is null)
              else '[]'::jsonb end
  );
end $$;

-- ---------------------------------------------------------------------------
-- 9. Comments
-- ---------------------------------------------------------------------------

-- Add a comment or a reply. Only members of the workspace can be mentioned;
-- anyone else in p_mentions is dropped. Raises 'snapshot_not_found',
-- 'forbidden', 'parent_not_found'.
create function public.add_comment(p_user uuid, p_snapshot uuid, p_kind text, p_key text,
                                   p_body text, p_parent uuid default null, p_mentions uuid[] default '{}')
returns public.comments
language plpgsql security definer set search_path = '' as $$
declare s public.snapshots; role text; par public.comments; made public.comments; ok uuid[];
begin
  select * into s from public.snapshots where id = p_snapshot;
  if s.id is null then raise exception 'snapshot_not_found'; end if;
  role := public.member_role(s.workspace_id, p_user);
  if role is null then raise exception 'snapshot_not_found'; end if;
  if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;

  if p_parent is not null then
    select * into par from public.comments where id = p_parent and snapshot_id = p_snapshot;
    if par.id is null then raise exception 'parent_not_found'; end if;
    -- Replies join their thread and talk about the same thing.
    if par.parent_id is not null then p_parent := par.parent_id; end if;
    p_kind := par.target_kind; p_key := par.target_key;
  end if;

  select coalesce(array_agg(user_id), '{}') into ok from public.workspace_members
    where workspace_id = s.workspace_id and user_id = any(coalesce(p_mentions, '{}'));

  insert into public.comments (workspace_id, project_id, snapshot_id, target_kind, target_key, parent_id, author_id, body, mentions)
    values (s.workspace_id, s.project_id, s.id, p_kind, p_key, p_parent, p_user, btrim(p_body), ok)
    returning * into made;
  return made;
end $$;

-- Edit your own comment. The new mentions are returned so the API can email
-- only the people who were just added.
create function public.edit_comment(p_user uuid, p_comment uuid, p_body text, p_mentions uuid[] default '{}')
returns public.comments
language plpgsql security definer set search_path = '' as $$
declare c public.comments; ok uuid[];
begin
  select * into c from public.comments where id = p_comment;
  if c.id is null or public.member_role(c.workspace_id, p_user) is null then raise exception 'comment_not_found'; end if;
  if c.author_id is distinct from p_user then raise exception 'forbidden'; end if;
  select coalesce(array_agg(user_id), '{}') into ok from public.workspace_members
    where workspace_id = c.workspace_id and user_id = any(coalesce(p_mentions, '{}'));
  update public.comments set body = btrim(p_body), mentions = ok, edited_at = now() where id = p_comment returning * into c;
  return c;
end $$;

-- The author may delete their comment; so may admins and the owner.
create function public.delete_comment(p_user uuid, p_comment uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.comments; role text;
begin
  select * into c from public.comments where id = p_comment;
  role := case when c.id is null then null else public.member_role(c.workspace_id, p_user) end;
  if role is null then raise exception 'comment_not_found'; end if;
  if c.author_id is distinct from p_user and public.role_rank(role) < 3 then raise exception 'forbidden'; end if;
  delete from public.comments where id = p_comment;
end $$;

-- Mark a thread resolved or open again. Editors and above.
create function public.resolve_comment(p_user uuid, p_comment uuid, p_resolved boolean) returns public.comments
language plpgsql security definer set search_path = '' as $$
declare c public.comments; role text;
begin
  select * into c from public.comments where id = p_comment;
  role := case when c.id is null then null else public.member_role(c.workspace_id, p_user) end;
  if role is null then raise exception 'comment_not_found'; end if;
  if public.role_rank(role) < 2 then raise exception 'forbidden'; end if;
  update public.comments
     set resolved_at = case when p_resolved then now() end, resolved_by = case when p_resolved then p_user end
   where id = coalesce(c.parent_id, c.id)
   returning * into c;
  return c;
end $$;

-- ---------------------------------------------------------------------------
-- 10. Who may call what
-- ---------------------------------------------------------------------------
-- Every function above is for the API server (service role) only, except
-- is_ws_member, which row-level security evaluates for signed-in users.

do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.proname
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = any (array[
       'role_rank', 'member_role', 'has_ws_role', 'is_ws_member', 'ensure_personal_workspace',
       'workspace_has_paid_access', 'workspace_plan_key', 'fill_workspace_id', 'project_workspace_fixed',
       'sync_baseline', 'claim_credits', 'create_project', 'vault_limits', 'save_snapshot', 'set_baseline',
       'monitor_limits', 'create_monitor', 'update_monitor', 'delete_monitor', 'expired_screenshot_ids',
       'create_public_log', 'context_limits_for_project', 'create_context_key', 'revoke_context_key',
       'use_context_key', 'context_usage_for', 'create_team_workspace', 'workspace_seats_used',
       'create_invite', 'accept_invite', 'revoke_invite', 'change_member_role', 'remove_member',
       'rename_workspace', 'delete_workspace', 'prune_member_access', 'my_workspaces', 'workspace_overview', 'add_comment',
       'edit_comment', 'delete_comment', 'resolve_comment', 'handle_new_user'])
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
    if f.proname in ('is_ws_member', 'role_rank') then
      execute format('grant execute on function %s to authenticated, anon', f.sig);
    end if;
  end loop;
end $$;
