-- Keys for the Chrome extension ("Save to designlang").
--
-- A key is dlx_ plus 32 random bytes, shown once on /extension; only its
-- SHA-256 is stored. It belongs to the account, not to one project, and the
-- only thing it can do is save a site to the owner's projects (which spends
-- the owner's credits like any other live run). The API server is the only
-- reader and writer (service role): there are no user policies, so even the
-- hash never reaches a browser.

create table public.extension_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Chrome' check (char_length(label) between 1 and 60),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  key_prefix text not null check (char_length(key_prefix) <= 12),   -- first characters, for display only
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index extension_keys_user on public.extension_keys (user_id) where revoked_at is null;

alter table public.extension_keys enable row level security;
-- No policies: only the service role touches this table.

-- Create a key. Raises 'key_limit' at 5 active keys.
create function public.create_extension_key(p_user uuid, p_label text, p_hash text, p_prefix text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare n int; kid uuid;
begin
  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  -- The profile row serialises this user's writes, so two tabs cannot take the last slot.
  perform 1 from public.profiles where id = p_user for update;
  select count(*) into n from public.extension_keys where user_id = p_user and revoked_at is null;
  if n >= 5 then raise exception 'key_limit'; end if;
  insert into public.extension_keys (user_id, label, key_hash, key_prefix)
    values (p_user, coalesce(nullif(trim(p_label), ''), 'Chrome'), p_hash, p_prefix)
    returning id into kid;
  return kid;
end $$;

-- Revoke a key the user owns. False when there was nothing to revoke.
create function public.revoke_extension_key(p_user uuid, p_key uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.extension_keys set revoked_at = now()
    where id = p_key and user_id = p_user and revoked_at is null;
  return found;
end $$;

-- Authenticate by hash. { ok: true, user_id, key_id } or { ok: false, reason }.
create function public.use_extension_key(p_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare k public.extension_keys;
begin
  select * into k from public.extension_keys where key_hash = p_hash;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  if k.revoked_at is not null then return jsonb_build_object('ok', false, 'reason', 'revoked'); end if;
  update public.extension_keys set last_used_at = now() where id = k.id;
  return jsonb_build_object('ok', true, 'user_id', k.user_id, 'key_id', k.id);
end $$;

revoke execute on function
  public.create_extension_key(uuid, text, text, text),
  public.revoke_extension_key(uuid, uuid),
  public.use_extension_key(text)
  from public, anon, authenticated;
grant execute on function
  public.create_extension_key(uuid, text, text, text),
  public.revoke_extension_key(uuid, uuid),
  public.use_extension_key(text)
  to service_role;
