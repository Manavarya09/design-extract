-- Tests for 20261111000100_dashboard.sql: share links, colour search, run history.
--
-- Runs against a throwaway Postgres with stand-ins for the tables the earlier
-- migrations own:
--
--   createdb dashboard_test
--   psql -v ON_ERROR_STOP=1 -q -v migration=website/supabase/migrations/20261111000100_dashboard.sql \
--        -f website/supabase/tests/dashboard.test.sql dashboard_test
--
-- It prints "dashboard: all checks passed" or stops on the first failure.

drop schema if exists public cascade;
drop schema if exists auth cascade;
create schema public;
create schema auth;
do $$ begin
  create role anon; create role authenticated; create role service_role;
exception when duplicate_object then null; end $$;

create table auth.users (id uuid primary key default gen_random_uuid());
create table public.profiles (id uuid primary key references auth.users (id) on delete cascade);
create table public.projects (id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade, name text not null, root_url text);
create table public.runs (id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tool text, url text, billed_as text, units int not null default 1, source text not null default 'web',
  created_at timestamptz not null default now());
create table public.snapshots (id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null, data jsonb not null, run_id bigint references public.runs (id) on delete set null,
  created_at timestamptz not null default now());
-- As in 20261110000100_vault.sql
create table public.shares (
  token text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('snapshot', 'compare')),
  a uuid not null references public.snapshots (id) on delete cascade,
  b uuid references public.snapshots (id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

\i :migration

create function pg_temp.expect_error(sql text, msg text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error "%" from: %', msg, sql;
exception when others then
  if sqlerrm <> msg then raise exception 'expected "%" but got "%" from: %', msg, sqlerrm, sql; end if;
end $$;

do $$
declare
  u uuid := gen_random_uuid(); v uuid := gen_random_uuid();
  pa uuid; pb uuid; pv uuid;
  s1 uuid; s2 uuid; s3 uuid; sv uuid;
  r1 bigint; r2 bigint;
  sh public.shares;
  n int;
  tok text;
begin
  insert into auth.users values (u), (v);
  insert into public.projects (user_id, name) values (u, 'alpha') returning id into pa;
  insert into public.projects (user_id, name) values (u, 'beta') returning id into pb;
  insert into public.projects (user_id, name) values (v, 'other') returning id into pv;

  insert into public.runs (user_id, tool, url, billed_as) values (u, 'extract', 'https://alpha.test', 'free') returning id into r1;
  insert into public.runs (user_id, tool, url, billed_as) values (u, 'extract', 'https://nowhere.test', 'free') returning id into r2;

  -- alpha: an old snapshot with Inter, then a newer one without it.
  insert into public.snapshots (project_id, user_id, url, data, created_at)
    values (pa, u, 'https://alpha.test', '{"roles":{"primary":"#533afd","fontBody":"inter"},"colors":[{"hex":"#533afd","share":0.1}],"fonts":[{"family":"inter","share":1}]}', now() - interval '10 days') returning id into s1;
  insert into public.snapshots (project_id, user_id, url, data, run_id)
    values (pa, u, 'https://alpha.test', '{"roles":{"primary":"#5a40fd","fontBody":"sohne"},"colors":[{"hex":"#5a40fd","share":0.2},{"hex":"#ffffff","share":0.5}],"fonts":[{"family":"sohne","share":1}]}', r1) returning id into s2;
  -- beta: exact colour and Inter, mixed case in the stored font name.
  insert into public.snapshots (project_id, user_id, url, data)
    values (pb, u, 'https://beta.test', '{"roles":{"primary":"#533afd","fontBody":"Inter"},"colors":[{"hex":"#533afd","share":0.3},{"hex":"#000000","share":0.2}],"fonts":[{"family":"Inter","share":0.9},{"family":"inter tight","share":0.1}]}') returning id into s3;
  -- another user's project, same colour: must never show up for u.
  insert into public.snapshots (project_id, user_id, url, data)
    values (pv, v, 'https://other.test', '{"roles":{"primary":"#533afd"},"colors":[{"hex":"#533afd","share":0.9}],"fonts":[{"family":"inter","share":1}]}') returning id into sv;

  -- Colour maths agrees with src/snapshot/color.js
  assert public.hex_to_oklab('nope') is null, 'bad hex is null';
  assert public.color_delta_e('#533afd', '#533afd') = 0, 'same colour is 0';
  assert round(public.color_delta_e('#000000', '#ffffff')::numeric, 3) = 100.000, 'black to white is 100';
  assert public.color_delta_e('#533afd', 'zzz') is null, 'bad hex gives null distance';
  assert public.color_delta_e('#533AFD', '#533afd') = 0, 'case does not matter';

  -- Exact colour search finds the newest snapshots only.
  select count(*) into n from public.search_tokens(u, array['#533afd'], null, 0);
  assert n = 1, format('exact colour: only beta has it in its newest snapshot, got %s', n);
  assert (select project_name from public.search_tokens(u, array['#533AFD'], null, 0)) = 'beta', 'term is case-insensitive';

  -- Nearby colours: alpha's #5a40fd is close to #533afd.
  select count(*) into n from public.search_tokens(u, array['#533afd'], null, 6);
  assert n = 2, format('near colour search should find alpha and beta, got %s', n);
  assert (select project_name from public.search_tokens(u, array['#533afd'], null, 6) limit 1) = 'beta', 'exact match ranks first';
  assert (select distance from public.search_tokens(u, array['#533afd'], null, 6) where project_name = 'alpha') > 0, 'near match has a distance';
  select count(*) into n from public.search_tokens(u, array['#533afd'], null, 0.5);
  assert n = 1, 'a tight radius leaves alpha out';

  -- Fonts are matched whole, case-insensitively, on the newest snapshot.
  select count(*) into n from public.search_tokens(u, null, array['Inter']);
  assert n = 1, format('font search: only beta uses inter now, got %s', n);
  select count(*) into n from public.search_tokens(u, null, array['inter tight']);
  assert n = 1, 'a longer name matches itself';
  select count(*) into n from public.search_tokens(u, null, array['sohne']);
  assert n = 1, 'alpha uses sohne now';
  -- A colour and a font in one query: OR.
  select count(*) into n from public.search_tokens(u, array['#ffffff'], array['sohne']);
  assert n = 2, 'colour and font terms both count';
  select count(*) into n from public.search_tokens(u, null, null);
  assert n = 0, 'no terms, no rows';
  -- Other users' data never leaks.
  select count(*) into n from public.search_tokens(v, array['#533afd'], array['inter'], 0);
  assert n = 2 and (select bool_and(project_name = 'other') from public.search_tokens(v, array['#533afd'], array['inter'], 0)), 'v sees only their own';
  -- Limit is respected.
  select count(*) into n from public.search_tokens(u, array['#533afd', '#ffffff'], array['inter'], 100, 2);
  assert n = 2, 'limit applies';

  -- Run history
  select count(*) into n from public.run_history(u);
  assert n = 2, 'both runs listed';
  assert (select id from public.run_history(u) limit 1) = r2, 'newest first';
  assert (select snapshot_id from public.run_history(u) where id = r1) = s2, 'run links to its snapshot';
  assert (select project_name from public.run_history(u) where id = r1) = 'alpha', 'and its project';
  assert (select snapshot_id from public.run_history(u) where id = r2) is null, 'a run with no snapshot is still listed';
  select count(*) into n from public.run_history(u, 30, r2);
  assert n = 1, 'paging with p_before';
  select count(*) into n from public.run_history(v);
  assert n = 0, 'no one else''s runs';

  -- Shares: ownership
  tok := 'AAAAAAAAAAAAAAAAAAAAAA';
  sh := public.create_share(u, 'snapshot', s2, null, null, tok, null);
  assert sh.token = tok and sh.expires_at is null, 'snapshot share created';
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'snapshot', %L, null, null, 'BBBBBBBBBBBBBBBBBBBBBB', null)$q$, u, sv), 'not_found');
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'compare', %L, %L, null, 'BBBBBBBBBBBBBBBBBBBBBB', null)$q$, u, s1, sv), 'not_found');
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'project', null, null, %L, 'BBBBBBBBBBBBBBBBBBBBBB', null)$q$, u, pv), 'not_found');
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'snapshot', %L, %L, null, 'BBBBBBBBBBBBBBBBBBBBBB', null)$q$, u, s1, s2), 'not_found');
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'wat', %L, null, null, 'BBBBBBBBBBBBBBBBBBBBBB', null)$q$, u, s1), 'not_found');
  sh := public.create_share(u, 'compare', s1, s2, null, 'CCCCCCCCCCCCCCCCCCCCCC', now() + interval '7 days');
  assert sh.kind = 'compare' and sh.expires_at > now(), 'compare share with expiry';
  sh := public.create_share(u, 'project', null, null, pa, 'DDDDDDDDDDDDDDDDDDDDDD', null);
  assert sh.project_id = pa and sh.a is null, 'project share';

  -- Shares: bad input
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'snapshot', %L, null, null, 'short', null)$q$, u, s1), 'bad_token');
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'snapshot', %L, null, null, 'EEEEEEEEEEEEEEEEEEEE+/', null)$q$, u, s1), 'bad_token');
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'snapshot', %L, null, null, 'EEEEEEEEEEEEEEEEEEEEEE', now() - interval '1 hour')$q$, u, s1), 'bad_expiry');
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'snapshot', %L, null, null, 'EEEEEEEEEEEEEEEEEEEEEE', now() + interval '3 years')$q$, u, s1), 'bad_expiry');
  -- A duplicate token is the unique violation, never an overwrite.
  begin
    perform public.create_share(u, 'snapshot', s1, null, null, tok, null);
    raise exception 'duplicate token was accepted';
  exception when unique_violation then null; end;

  -- Revoke: owner only, idempotent
  assert not public.revoke_share(v, tok), 'someone else cannot revoke';
  assert (select revoked_at from public.shares where token = tok) is null, 'still live';
  assert public.revoke_share(u, tok), 'owner revokes';
  declare first_at timestamptz := (select revoked_at from public.shares where token = tok);
  begin
    assert first_at is not null, 'revoked_at set';
    perform pg_sleep(0.01);
    assert public.revoke_share(u, tok), 'revoking again still returns true';
    assert (select revoked_at from public.shares where token = tok) = first_at, 'first revocation time kept';
  end;
  assert not public.revoke_share(u, 'ZZZZZZZZZZZZZZZZZZZZZZ'), 'unknown token is false';

  -- Cap of 50 live links: revoked and expired ones do not count.
  delete from public.shares where user_id = u;
  for n in 1..50 loop
    perform public.create_share(u, 'snapshot', s1, null, null, lpad(n::text, 22, 'x'), null);
  end loop;
  perform pg_temp.expect_error(format($q$select public.create_share(%L, 'snapshot', %L, null, null, 'FFFFFFFFFFFFFFFFFFFFFF', null)$q$, u, s1), 'share_limit');
  perform public.revoke_share(u, lpad('1', 22, 'x'));
  perform public.create_share(u, 'snapshot', s1, null, null, 'FFFFFFFFFFFFFFFFFFFFFF', null);
  update public.shares set expires_at = now() - interval '1 minute' where token = lpad('2', 22, 'x');
  perform public.create_share(u, 'snapshot', s1, null, null, 'GGGGGGGGGGGGGGGGGGGGGG', null);

  -- Deleting a snapshot removes the shares that point at it
  delete from public.snapshots where id = s1;
  select count(*) into n from public.shares where a = s1 or b = s1;
  assert n = 0, 'shares go with their snapshot';

  raise notice 'dashboard: all checks passed';
end $$;
