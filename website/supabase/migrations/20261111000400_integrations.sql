-- Integrations: a Slack incoming webhook per user.
--
-- The webhook URL is a secret (anyone holding it can post to the channel), so
-- it is stored encrypted by the API server with INTEGRATIONS_SECRET (AES-256-GCM,
-- see lib/integrations/crypto.js). The table has no user policies: only the
-- service role (API server and worker) reads or writes it, so the ciphertext
-- never reaches a browser.
--
-- One row per user and kind. Today the only kind is 'slack'.

create table public.integrations (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('slack')),
  secret_enc text not null check (char_length(secret_enc) between 20 and 2000),
  hint text not null check (char_length(hint) <= 80),        -- masked URL for display, e.g. hooks.slack.com/.../XXXX
  alerts boolean not null default true,                       -- send monitor alerts
  weekly_report boolean not null default true,                -- send the Monday report
  status text not null default 'ok' check (status in ('ok', 'failing', 'revoked')),
  last_ok_at timestamptz,
  last_error text check (char_length(last_error) <= 300),
  consecutive_failures int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind)
);

-- The worker looks up the users to notify.
create index integrations_active on public.integrations (kind) where status <> 'revoked';

alter table public.integrations enable row level security;
-- No policies on purpose.

-- Weekly report input: one row per monitor for a user, with the checks and
-- alerts of the last 7 days folded in. Kept in SQL so the worker makes one
-- call per user instead of three per monitor.
create function public.weekly_report_data(p_user uuid, p_since timestamptz) returns jsonb
language sql security definer set search_path = '' stable as $$
  select coalesce(jsonb_agg(r.row order by r.row->>'url'), '[]'::jsonb) from (
    select jsonb_build_object(
      'monitor_id', m.id,
      'project_id', m.project_id,
      'url', m.url,
      'status', m.status,
      'scores', coalesce((
        select jsonb_agg(c.drift_score order by c.checked_at)
        from public.monitor_checks c
        where c.monitor_id = m.id and c.checked_at >= p_since and c.drift_score is not null and c.outcome <> 'failed'
      ), '[]'::jsonb),
      'checks', (select count(*) from public.monitor_checks c where c.monitor_id = m.id and c.checked_at >= p_since),
      'failed', (select count(*) from public.monitor_checks c where c.monitor_id = m.id and c.checked_at >= p_since and c.outcome = 'failed'),
      'alerts', coalesce((
        select jsonb_agg(jsonb_build_object('id', a.id, 'severity', a.severity, 'summary', a.summary,
                                            'from_snapshot', a.from_snapshot, 'to_snapshot', a.to_snapshot, 'at', a.created_at)
                         order by a.id desc)
        from public.alerts a where a.monitor_id = m.id and a.created_at >= p_since
      ), '[]'::jsonb)
    ) as row
    from public.monitors m
    where m.user_id = p_user
  ) r
$$;

revoke execute on function public.weekly_report_data(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.weekly_report_data(uuid, timestamptz) to service_role;
