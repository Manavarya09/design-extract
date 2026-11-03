-- Brand Context Server: per-project access tokens for the hosted MCP endpoint.
--
-- Builds on the plans/credits migration (public.plans, effective_plan) and the
-- Vault migration (public.projects, public.snapshots). A token is a random
-- secret shown once; only its SHA-256 is stored. The API server is the only
-- reader and writer (service role): the key table has no user policies at all,
-- so even the hash never reaches a browser.
--
-- Reading context costs no credits (no browser runs). What is limited is
-- calls per month, keys per project, and whether a key may "follow latest"
-- (Pro) or must stay pinned to one snapshot (Free). Those limits live in
-- context_limits so changing a plan is a one-row edit.

create table public.context_limits (
  plan_key text primary key references public.plans (key),
  max_keys_per_project int not null,
  monthly_calls int not null,        -- billable calls (tools/call, resources/read) per project per UTC month
  follow_latest boolean not null,    -- may a key serve the newest snapshot instead of a pinned one
  daily_checks int                   -- snippet checks a day from the project page; null = unlimited
);
insert into public.context_limits values
  ('free',       1, 300,   false, 20),
  ('pro',        5, 20000, true,  null),
  ('pro_legacy', 5, 20000, true,  null);
alter table public.context_limits enable row level security;
create policy "context limits are public" on public.context_limits for select using (true);

create table public.context_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 60),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  key_prefix text not null check (char_length(key_prefix) <= 12),   -- first characters, for display only
  follow_latest boolean not null default false,
  -- The pinned snapshot. If it is pruned the key keeps working as "unavailable"
  -- rather than silently switching to the newest one.
  snapshot_id uuid references public.snapshots (id) on delete set null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index context_keys_project on public.context_keys (project_id) where revoked_at is null;

create table public.context_usage (
  key_id uuid not null references public.context_keys (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  month date not null,
  calls int not null default 0,
  primary key (key_id, month)
);
create index context_usage_project_month on public.context_usage (project_id, month);

-- No policies: only the service role touches these.
alter table public.context_keys  enable row level security;
alter table public.context_usage enable row level security;

-- Limits for a user's current plan.
create function public.context_limits_for(p_user uuid) returns public.context_limits
language plpgsql security definer set search_path = '' as $$
declare pr public.profiles; lim public.context_limits;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into pr from public.profiles where id = p_user;
  select * into lim from public.context_limits where plan_key = public.effective_plan(pr);
  return lim;
end $$;

-- Create a key. Raises: project_not_found, key_limit, pin_required, snapshot_not_found.
create function public.create_context_key(p_user uuid, p_project uuid, p_label text,
                                          p_hash text, p_prefix text, p_snapshot uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare lim public.context_limits; n int; kid uuid;
begin
  -- Lock the project so two tabs cannot both take the last slot.
  perform 1 from public.projects where id = p_project and user_id = p_user for update;
  if not found then raise exception 'project_not_found'; end if;

  lim := public.context_limits_for(p_user);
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

-- Revoke a key the user owns. Returns false when there was nothing to revoke.
create function public.revoke_context_key(p_user uuid, p_key uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.context_keys set revoked_at = now()
    where id = p_key and user_id = p_user and revoked_at is null;
  return found;
end $$;

-- Authenticate a request by the hash of its token and spend p_units billable
-- calls in one locked step. Returns jsonb:
--   { ok: true,  key_id, user_id, project_id, snapshot_id, follow_latest, used, limit }
--   { ok: false, reason: 'invalid' | 'revoked' | 'quota', used?, limit? }
create function public.use_context_key(p_hash text, p_units int default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.context_keys; lim public.context_limits; used int; m date := date_trunc('month', now())::date;
begin
  select * into k from public.context_keys where key_hash = p_hash;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if k.revoked_at is not null then return jsonb_build_object('ok', false, 'reason', 'revoked'); end if;

  lim := public.context_limits_for(k.user_id);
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

-- This month's usage for one project (the project page).
create function public.context_usage_for(p_user uuid, p_project uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare lim public.context_limits; used int;
begin
  perform 1 from public.projects where id = p_project and user_id = p_user;
  if not found then raise exception 'project_not_found'; end if;
  lim := public.context_limits_for(p_user);
  select coalesce(sum(calls), 0) into used from public.context_usage
    where project_id = p_project and month = date_trunc('month', now())::date;
  return jsonb_build_object('used', used, 'limit', lim.monthly_calls, 'max_keys', lim.max_keys_per_project,
                            'follow_latest', lim.follow_latest, 'daily_checks', lim.daily_checks, 'plan', lim.plan_key);
end $$;

revoke execute on function
  public.context_limits_for(uuid),
  public.create_context_key(uuid, uuid, text, text, text, uuid),
  public.revoke_context_key(uuid, uuid),
  public.use_context_key(text, int),
  public.context_usage_for(uuid, uuid)
  from public, anon, authenticated;
grant execute on function
  public.context_limits_for(uuid),
  public.create_context_key(uuid, uuid, text, text, text, uuid),
  public.revoke_context_key(uuid, uuid),
  public.use_context_key(text, int),
  public.context_usage_for(uuid, uuid)
  to service_role;
