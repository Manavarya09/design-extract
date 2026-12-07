-- Accounts and billing for designlang.app.
--
-- The npx CLI stays free. On the website, a signed-in user gets one free live
-- run (extract, motion or studio); after that a live run needs an active
-- subscription. The API server is the only writer: it calls claim_run() with
-- the service role, and the Dodo Payments webhook updates the subscription.
-- Users can read their own profile and run history, nothing else.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  free_runs_used integer not null default 0,
  -- Mirrors the Dodo subscription: active, on_hold, cancelled, failed, expired.
  subscription_status text,
  subscription_id text,
  dodo_customer_id text,
  -- Paid access lasts until this time even after a cancel.
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.runs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tool text not null check (tool in ('extract', 'motion', 'studio')),
  url text not null,
  -- 'free' for the one free run, 'paid' while subscribed.
  billed_as text not null check (billed_as in ('free', 'paid')),
  created_at timestamptz not null default now()
);

create index runs_user_created on public.runs (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.runs enable row level security;

create policy "read own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "read own runs" on public.runs
  for select using (auth.uid() = user_id);

-- A profile row for every new sign-up.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.has_paid_access(p public.profiles) returns boolean
language sql stable as $$
  select coalesce(
    p.subscription_status = 'active'
      or (p.subscription_status = 'cancelled' and p.current_period_end > now()),
    false);
$$;

-- Decide and record a live run in one locked step, so two tabs can't both
-- spend the free run. Returns 'paid', 'free', or 'denied'.
create function public.claim_run(p_user uuid, p_tool text, p_url text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  billed text;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  select * into p from public.profiles where id = p_user for update;

  if public.has_paid_access(p) then
    billed := 'paid';
  elsif p.free_runs_used < 1 then
    billed := 'free';
    update public.profiles set free_runs_used = free_runs_used + 1, updated_at = now()
      where id = p_user;
  else
    return 'denied';
  end if;

  insert into public.runs (user_id, tool, url, billed_as) values (p_user, p_tool, p_url, billed);
  return billed;
end;
$$;

-- Only the API server (service role) may claim runs.
revoke execute on function public.claim_run(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_run(uuid, text, text) to service_role;

-- Undo a claimed run that never delivered a result (the read failed, or the
-- site was too busy to start it): drop it from the history and, if it was
-- the free run, give the free run back.
create function public.release_run(p_user uuid, p_billed text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  last_run bigint;
begin
  select id into last_run from public.runs
    where user_id = p_user and billed_as = p_billed
    order by created_at desc limit 1;
  if last_run is null then return; end if;
  delete from public.runs where id = last_run;
  if p_billed = 'free' then
    update public.profiles set free_runs_used = greatest(free_runs_used - 1, 0), updated_at = now()
      where id = p_user;
  end if;
end;
$$;

revoke execute on function public.release_run(uuid, text) from public, anon, authenticated;
grant execute on function public.release_run(uuid, text) to service_role;
