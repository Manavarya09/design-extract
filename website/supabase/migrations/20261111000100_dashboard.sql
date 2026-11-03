-- Dashboard, cross-project token search, share links and run history.
--
-- Runs after 20261110000100_vault.sql (projects, snapshots, shares) and
-- 20261110000000_plans_and_credits.sql (runs). Like the rest of the Vault, the
-- API server is the only writer (service role): every function here is granted
-- to service_role and nobody else.

-- ---------------------------------------------------------------------------
-- Share links. The shares table already exists (snapshot and compare links);
-- this adds expiry and a third kind, a whole project, which shows its newest
-- snapshot.
-- ---------------------------------------------------------------------------

alter table public.shares
  add column expires_at timestamptz,
  add column project_id uuid references public.projects (id) on delete cascade;

alter table public.shares alter column a drop not null;
alter table public.shares drop constraint if exists shares_kind_check;
alter table public.shares add constraint shares_kind_check check (kind in ('snapshot', 'compare', 'project'));
alter table public.shares add constraint shares_shape check (
  (kind = 'snapshot' and a is not null and b is null and project_id is null)
  or (kind = 'compare' and a is not null and b is not null and project_id is null)
  or (kind = 'project' and project_id is not null and a is null and b is null)
);
alter table public.shares add constraint shares_token_shape check (token ~ '^[A-Za-z0-9_-]{22}$');

create index shares_user_created on public.shares (user_id, created_at desc);

-- Create a link. The caller makes the token (16 random bytes, base64url).
-- Refuses:
--   'bad_token'   not 22 characters of base64url
--   'bad_expiry'  in the past, or more than a year away
--   'not_found'   the snapshot(s) or project are not this user's
--   'share_limit' 50 live links already
create function public.create_share(
  p_user uuid, p_kind text, p_a uuid, p_b uuid, p_project uuid, p_token text, p_expires timestamptz
) returns public.shares
language plpgsql security definer set search_path = '' as $$
declare
  made public.shares;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{22}$' then
    raise exception 'bad_token';
  end if;
  if p_expires is not null and (p_expires <= now() or p_expires > now() + interval '366 days') then
    raise exception 'bad_expiry';
  end if;

  insert into public.profiles (id) values (p_user) on conflict (id) do nothing;
  -- The profile row serialises this user's share writes, so the cap holds.
  perform 1 from public.profiles where id = p_user for update;

  if p_kind = 'snapshot' then
    if p_a is null or p_b is not null or p_project is not null
       or not exists (select 1 from public.snapshots where id = p_a and user_id = p_user) then
      raise exception 'not_found';
    end if;
  elsif p_kind = 'compare' then
    if p_a is null or p_b is null or p_project is not null
       or (select count(*) from public.snapshots where id in (p_a, p_b) and user_id = p_user)
          < (case when p_a = p_b then 1 else 2 end) then
      raise exception 'not_found';
    end if;
  elsif p_kind = 'project' then
    if p_project is null or p_a is not null or p_b is not null
       or not exists (select 1 from public.projects where id = p_project and user_id = p_user) then
      raise exception 'not_found';
    end if;
  else
    raise exception 'not_found';
  end if;

  if (select count(*) from public.shares
       where user_id = p_user and revoked_at is null and (expires_at is null or expires_at > now())) >= 50 then
    raise exception 'share_limit';
  end if;

  insert into public.shares (token, user_id, kind, a, b, project_id, expires_at)
    values (p_token, p_user, p_kind, p_a, p_b, p_project, p_expires)
    returning * into made;
  return made;
end;
$$;

-- Revoke a link. Returns false when it is not this user's. Revoking twice is
-- fine and keeps the first revocation time.
create function public.revoke_share(p_user uuid, p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  hit int;
begin
  update public.shares set revoked_at = coalesce(revoked_at, now())
    where token = p_token and user_id = p_user;
  get diagnostics hit = row_count;
  return hit > 0;
end;
$$;

-- ---------------------------------------------------------------------------
-- Colour maths, the same as src/snapshot/color.js: deltaE is 100 x the
-- Euclidean distance in OKLab. null for anything that is not #rrggbb.
-- ---------------------------------------------------------------------------

create function public.hex_to_oklab(p_hex text) returns float8[]
language plpgsql immutable parallel safe set search_path = '' as $$
declare
  h text := lower(coalesce(p_hex, ''));
  c float8[] := array[0, 0, 0];
  i int;
  v float8;
  l float8; m float8; s float8;
begin
  if h !~ '^#[0-9a-f]{6}$' then
    return null;
  end if;
  for i in 1..3 loop
    v := ('x' || substr(h, 2 * i, 2))::bit(8)::int / 255.0;
    c[i] := case when v <= 0.04045 then v / 12.92 else power((v + 0.055) / 1.055, 2.4) end;
  end loop;
  l := cbrt(0.4122214708 * c[1] + 0.5363325363 * c[2] + 0.0514459929 * c[3]);
  m := cbrt(0.2119034982 * c[1] + 0.6806995451 * c[2] + 0.1073969566 * c[3]);
  s := cbrt(0.0883024619 * c[1] + 0.2817188376 * c[2] + 0.6299787005 * c[3]);
  return array[
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
end;
$$;

-- null when either colour is not a hex colour.
create function public.color_delta_e(p_a text, p_b text) returns float8
language sql immutable parallel safe set search_path = '' as $$
  select case when x is null or y is null then null
         else 100 * sqrt((x[1] - y[1]) ^ 2 + (x[2] - y[2]) ^ 2 + (x[3] - y[3]) ^ 2) end
  from (select public.hex_to_oklab(p_a) as x, public.hex_to_oklab(p_b) as y) t;
$$;

-- ---------------------------------------------------------------------------
-- Cross-project token search over the newest snapshot of each page.
--
--   p_hexes   colours to find. p_max_de = 0 means exactly that colour; a larger
--             number also returns nearby colours (about 2 looks the same, 6 is
--             the same family)
--   p_fonts   font families, matched whole and case-insensitively ("inter"
--             does not match "inter tight")
-- One row per (page, search term, matching value), closest first. A colour
-- counts when it is in the snapshot's palette or among its roles.
-- ---------------------------------------------------------------------------

-- Makes "newest snapshot of each page" an index walk.
create index snapshots_user_page_created on public.snapshots (user_id, project_id, url, created_at desc);

create function public.search_tokens(
  p_user uuid, p_hexes text[], p_fonts text[], p_max_de float8 default 0, p_limit int default 100
) returns table (
  project_id uuid, project_name text, snapshot_id uuid, url text, kind text,
  term text, value text, distance float8, share float8, snapshot_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  with latest as (
    select distinct on (s.project_id, s.url) s.id, s.project_id, s.url, s.data, s.created_at
    from public.snapshots s
    where s.user_id = p_user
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

-- ---------------------------------------------------------------------------
-- Extraction history: the user's runs, newest first, each with the snapshot it
-- produced (if one was saved) so the page can re-open and re-run it.
-- ---------------------------------------------------------------------------

create index snapshots_run on public.snapshots (run_id) where run_id is not null;

create function public.run_history(p_user uuid, p_limit int default 30, p_before bigint default null)
returns table (
  id bigint, tool text, url text, billed_as text, units int, source text, created_at timestamptz,
  snapshot_id uuid, project_id uuid, project_name text
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.tool, r.url, r.billed_as, r.units, r.source, r.created_at, s.id, s.project_id, p.name
  from public.runs r
  left join lateral (
    select sn.id, sn.project_id from public.snapshots sn where sn.run_id = r.id order by sn.created_at limit 1
  ) s on true
  left join public.projects p on p.id = s.project_id
  where r.user_id = p_user and (p_before is null or r.id < p_before)
  order by r.id desc
  limit greatest(1, least(coalesce(p_limit, 30), 100));
$$;

revoke execute on function
  public.create_share(uuid, text, uuid, uuid, uuid, text, timestamptz),
  public.revoke_share(uuid, text),
  public.hex_to_oklab(text),
  public.color_delta_e(text, text),
  public.search_tokens(uuid, text[], text[], float8, int),
  public.run_history(uuid, int, bigint)
  from public, anon, authenticated;
grant execute on function
  public.create_share(uuid, text, uuid, uuid, uuid, text, timestamptz),
  public.revoke_share(uuid, text),
  public.hex_to_oklab(text),
  public.color_delta_e(text, text),
  public.search_tokens(uuid, text[], text[], float8, int),
  public.run_history(uuid, int, bigint)
  to service_role;
