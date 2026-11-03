-- Public Design Changelog.
--
-- A project owner publishes the confirmed design changes of a monitored site
-- as a public page, an Atom/RSS feed and a badge. Runs after the Vault
-- migration (public.projects) and the plans migration.
--
-- Privacy model:
--   * A log is unlisted by default: reachable only through its unguessable
--     token (public_logs.token, 'u_' + 22 base64url chars) and noindex.
--   * Listing under a readable slug is possible only once the owner has
--     proved control of the site's domain (verified_at), enforced here.
--   * Entries are a denormalised, already-narrated copy of a confirmed change.
--     The public never reads snapshots, projects or alerts, so pruning a
--     snapshot or deleting a project cannot leak or break a published log.
--   * The owner can unpublish at any time (enabled = false), which makes the
--     public API answer 404. Deleting the log removes its entries.
-- As elsewhere, the API server writes with the service role; users may only
-- read their own rows. Public pages are served by the API after a token check.

create table public.public_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  token text not null unique check (token ~ '^u_[A-Za-z0-9_-]{22}$'),
  slug text unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  title text not null check (char_length(title) between 1 and 80),
  site_url text not null,
  host text not null,
  enabled boolean not null default true,
  listed boolean not null default false,
  show_screenshots boolean not null default false,
  footer_line text check (char_length(footer_line) <= 140),
  -- Domain verification: the owner publishes verify_token on the site.
  verify_token text not null,
  verified_at timestamptz,
  verified_via text check (verified_via in ('dns', 'well-known')),
  created_at timestamptz not null default now(),
  unpublished_at timestamptz,
  constraint public_logs_one_per_project unique (project_id),
  constraint public_logs_listed_needs_proof check (
    not listed or (verified_at is not null and slug is not null and enabled))
);

create index public_logs_listed on public.public_logs (created_at desc) where listed and enabled;
create index public_logs_user on public.public_logs (user_id);

create table public.public_log_entries (
  id uuid primary key default gen_random_uuid(),
  log_id uuid not null references public.public_logs (id) on delete cascade,
  occurred_at timestamptz not null,
  severity text not null check (severity in ('patch', 'minor', 'major')),
  score numeric(5, 2),
  headline text not null check (char_length(headline) <= 240),
  -- Narrated change set: swatches, type and spacing rows, counts (see
  -- website/lib/changelog/narrate.js). Bounded so a log stays small.
  payload jsonb not null check (pg_column_size(payload) <= 32768),
  -- Plain ids, no foreign keys: an entry outlives snapshot pruning.
  from_snapshot uuid,
  to_snapshot uuid,
  created_at timestamptz not null default now(),
  -- Publishing the same confirmed change twice is a no-op.
  constraint public_log_entries_once unique (log_id, to_snapshot)
);

create index public_log_entries_log on public.public_log_entries (log_id, occurred_at desc);

alter table public.public_logs enable row level security;
alter table public.public_log_entries enable row level security;

create policy "own logs" on public.public_logs
  for select using (auth.uid() = user_id);
create policy "own log entries" on public.public_log_entries
  for select using (exists (
    select 1 from public.public_logs l where l.id = log_id and l.user_id = auth.uid()));

-- Create (or re-enable) the log for a project, enforcing the per-user cap
-- atomically so two tabs can't overshoot. The lock is on the profile row, the
-- same row claim_credits locks.
create function public.create_public_log(
  p_user uuid, p_project uuid, p_title text, p_site_url text, p_host text,
  p_token text, p_verify_token text, p_max int default 10
) returns public.public_logs
language plpgsql security definer set search_path = '' as $$
declare
  existing public.public_logs;
  made public.public_logs;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  perform 1 from public.profiles where id = p_user for update;

  if not exists (select 1 from public.projects where id = p_project and user_id = p_user) then
    raise exception 'project_not_found';
  end if;

  select * into existing from public.public_logs where project_id = p_project;
  if found then
    -- Re-publishing an unpublished log keeps its token, slug and entries.
    update public.public_logs set enabled = true, unpublished_at = null
      where id = existing.id returning * into made;
    return made;
  end if;

  if (select count(*) from public.public_logs where user_id = p_user) >= p_max then
    raise exception 'log_limit';
  end if;

  insert into public.public_logs (user_id, project_id, title, site_url, host, token, verify_token)
    values (p_user, p_project, p_title, p_site_url, p_host, p_token, p_verify_token)
    returning * into made;
  return made;
end $$;

revoke execute on function public.create_public_log(uuid, uuid, text, text, text, text, text, int)
  from public, anon, authenticated;
grant execute on function public.create_public_log(uuid, uuid, text, text, text, text, text, int)
  to service_role;
