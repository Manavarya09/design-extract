import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createLog, getPublicLog, listListed, publishConfirmedChange, unpublishLog, updateLog, verifyLog, ChangelogError,
} from './changelog/publish.js';
import { checkDns, checkWellKnown, instructions, verifyDomain } from './changelog/verify.js';
import { newToken } from './changelog/tokens.js';

// A tiny in-memory stand-in for the parts of the Supabase client used here.
function fakeDb(seed = {}) {
  const t = { projects: [], public_logs: [], public_log_entries: [], workspace_members: [], ...seed };
  let n = 0;
  const builder = (table) => {
    const filters = [];
    let op = 'select';
    let patch;
    let order;
    let max = Infinity;
    const run = () => {
      let rows = t[table].filter((r) => filters.every((f) => f(r)));
      if (order) rows = [...rows].sort((a, b) => (a[order.c] < b[order.c] ? 1 : -1) * (order.asc ? -1 : 1));
      rows = rows.slice(0, max);
      if (op === 'update') { rows.forEach((r) => Object.assign(r, patch)); }
      if (op === 'delete') { t[table] = t[table].filter((r) => !rows.includes(r)); }
      return rows;
    };
    const api = {
      select: () => api,
      eq: (c, v) => (filters.push((r) => r[c] === v), api),
      lt: (c, v) => (filters.push((r) => r[c] < v), api),
      in: (c, v) => (filters.push((r) => v.includes(r[c])), api),
      order: (c, o) => ((order = { c, asc: o?.ascending }), api),
      limit: (m) => ((max = m), api),
      update: (p) => ((op = 'update'), (patch = p), api),
      delete: () => ((op = 'delete'), api),
      upsert: (row, o) => {
        const keys = o.onConflict.split(',');
        const dup = t[table].find((r) => keys.every((k) => r[k] === row[k]));
        if (dup) { filters.push(() => false); return api; }
        const made = { id: `id${++n}`, ...row };
        t[table].push(made);
        filters.push((r) => r === made);
        return api;
      },
      maybeSingle: async () => ({ data: run()[0] || null, error: null }),
      single: async () => ({ data: run()[0] || null, error: null }),
      then: (res, rej) => Promise.resolve({ data: run(), error: null }).then(res, rej),
    };
    return api;
  };
  return {
    t,
    from: builder,
    rpc: async (name, a) => {
      assert.equal(name, 'create_public_log');
      const row = { id: `log${++n}`, user_id: a.p_user, workspace_id: t.projects.find((p) => p.id === a.p_project)?.workspace_id, project_id: a.p_project, title: a.p_title, site_url: a.p_site_url,
        host: a.p_host, token: a.p_token, verify_token: a.p_verify_token, slug: null, listed: false, enabled: true,
        verified_at: null, show_screenshots: false, footer_line: null, created_at: '2026-11-01T00:00:00Z' };
      t.public_logs.push(row);
      return { data: row, error: null };
    },
  };
}

const DIFF = { score: 8, severity: 'major', changes: [
  { key: 'colors.role.primary', category: 'colors', kind: 'changed', severity: 'major', from: '#111111', to: '#222222', deltaE: 5 },
] };

const WS = '11111111-1111-4111-8111-111111111111';

// u1 owns the workspace; u2 is an admin, u3 an editor, u4 a viewer; u5 is outside it.
function setup() {
  return fakeDb({
    projects: [{ id: 'p1', user_id: 'u1', workspace_id: WS, name: 'Stripe', root_url: 'https://www.stripe.com/' }],
    workspace_members: [
      { workspace_id: WS, user_id: 'u1', role: 'owner' }, { workspace_id: WS, user_id: 'u2', role: 'admin' },
      { workspace_id: WS, user_id: 'u3', role: 'editor' }, { workspace_id: WS, user_id: 'u4', role: 'viewer' },
    ],
  });
}

test('publishing a changelog is for admins and owners of the workspace', async () => {
  const db = setup();
  const log = await createLog(db, 'u2', 'p1');
  assert.equal(log.verified, false);
  await assert.rejects(createLog(db, 'u3', 'p1'), { code: 'forbidden', status: 403 });
  await assert.rejects(createLog(db, 'u4', 'p1'), { code: 'forbidden' });
  await assert.rejects(createLog(db, 'u5', 'p1'), { code: 'not_found' });
  // The same split applies to changing and removing it.
  await assert.rejects(updateLog(db, 'u3', log.id, { title: 'x' }), { code: 'forbidden' });
  await assert.rejects(unpublishLog(db, 'u5', log.id), { code: 'not_found' });
  assert.equal((await updateLog(db, 'u1', log.id, { title: 'Renamed' })).title, 'Renamed');
});

test('createLog is unlisted by default, owner only', async () => {
  const db = setup();
  const log = await createLog(db, 'u1', 'p1');
  assert.equal(log.listed, false);
  assert.equal(log.host, 'www.stripe.com');
  assert.ok(log.verification.dns.name.startsWith('_designlang.stripe.com'));
  await assert.rejects(createLog(db, 'someone-else', 'p1'), { code: 'not_found' });
});

test('listing requires a verified domain', async () => {
  const db = setup();
  const log = await createLog(db, 'u1', 'p1');
  await assert.rejects(updateLog(db, 'u1', log.id, { listed: true }), { code: 'verify_required' });

  const ok = await verifyLog(db, 'u1', log.id, { resolveTxt: async (name) => (name === '_designlang.stripe.com' ? [[`designlang-verify=${db.t.public_logs[0].verify_token}`]] : []) });
  assert.equal(ok.verified, true);
  const listed = await updateLog(db, 'u1', log.id, { listed: true });
  assert.equal(listed.slug, 'www-stripe-com');
  await assert.rejects(updateLog(db, 'u1', log.id, { listed: true, slug: 'view' }), { code: 'bad_slug' });
});

test('verification fails without the record', async () => {
  const db = setup();
  const log = await createLog(db, 'u1', 'p1');
  await assert.rejects(
    verifyLog(db, 'u1', log.id, { resolveTxt: async () => { throw new Error('ENOTFOUND'); }, fetchText: async () => null }),
    (e) => e instanceof ChangelogError && e.code === 'not_verified',
  );
});

test('dns and well-known checks', async () => {
  const resolveTxt = async (n) => (n === 'example.com' ? [['designlang-verify=abc']] : []);
  assert.equal(await checkDns('www.example.com', 'abc', { resolveTxt }), true);
  assert.equal(await checkDns('example.com', 'zzz', { resolveTxt }), false);
  assert.equal(await checkWellKnown('example.com', 'abc', { fetchText: async () => 'designlang-verify=abc\n' }), true);
  assert.equal(await checkWellKnown('example.com', 'abc', { fetchText: async () => 'abc' }), true);
  assert.equal(await checkWellKnown('example.com', 'abc', { fetchText: async () => '<html>' }), false);
  assert.equal(await checkWellKnown('example.com', 'abc', { fetchText: async () => { throw new Error('x'); } }), false);
  assert.deepEqual(await verifyDomain('example.com', 'abc', { resolveTxt: async () => [], fetchText: async () => 'abc' }), { ok: true, via: 'well-known' });
  assert.equal(instructions('example.com', 'abc').wellKnown.url, 'https://example.com/.well-known/designlang-verify.txt');
});

test('default well-known fetch refuses private and local hosts', async () => {
  const { defaultFetchText } = await import('./changelog/verify.js');
  await assert.rejects(defaultFetchText('https://127.0.0.1/.well-known/x'));
  await assert.rejects(defaultFetchText('https://localhost/.well-known/x'));
  await assert.rejects(defaultFetchText('https://10.0.0.1/.well-known/x'));
});

test('a confirmed change becomes an entry once, and only for an enabled log', async () => {
  const db = setup();
  assert.equal(await publishConfirmedChange(db, { projectId: 'p1', toSnapshot: 's2', diff: DIFF }), null);
  const log = await createLog(db, 'u1', 'p1');
  const args = { projectId: 'p1', fromSnapshot: 's1', toSnapshot: 's2', diff: DIFF, occurredAt: '2026-11-02T00:00:00Z' };
  const e = await publishConfirmedChange(db, args);
  assert.equal(e.headline, 'Primary moved from #111111 to #222222');
  assert.equal(await publishConfirmedChange(db, args), null);
  assert.equal(db.t.public_log_entries.length, 1);
  assert.equal(await publishConfirmedChange(db, { ...args, toSnapshot: 's3', diff: { changes: [] } }), null);

  await unpublishLog(db, 'u1', log.id);
  assert.equal(await publishConfirmedChange(db, { ...args, toSnapshot: 's4' }), null);
});

test('the public API hides unlisted slugs, unpublished logs and private fields', async () => {
  const db = setup();
  const log = await createLog(db, 'u1', 'p1');
  await publishConfirmedChange(db, { projectId: 'p1', toSnapshot: 's2', diff: DIFF, occurredAt: '2026-11-02T00:00:00Z' });
  const row = db.t.public_logs[0];

  const byToken = await getPublicLog(db, row.token);
  assert.equal(byToken.entries.length, 1);
  assert.equal(byToken.log.user_id, undefined);
  assert.equal(byToken.log.project_id, undefined);
  assert.equal(byToken.log.verify_token, undefined);
  assert.equal(await getPublicLog(db, 'www-stripe-com'), null);
  assert.equal(await getPublicLog(db, newToken()), null);
  assert.equal(await getPublicLog(db, '../../etc'), null);
  assert.deepEqual(await listListed(db), []);

  row.verified_at = '2026-11-01T00:00:00Z';
  await updateLog(db, 'u1', log.id, { listed: true });
  assert.equal((await getPublicLog(db, 'www-stripe-com')).log.listed, true);
  assert.equal((await listListed(db))[0].latest.headline, 'Primary moved from #111111 to #222222');

  const oldToken = row.token;
  await unpublishLog(db, 'u1', log.id);
  assert.equal(await getPublicLog(db, oldToken), null);
  assert.equal(await getPublicLog(db, row.token), null);
  assert.equal(await getPublicLog(db, 'www-stripe-com'), null);
});

test('a verified owner can only list under an address derived from their host', async () => {
  const db = setup();
  const log = await createLog(db, 'u1', 'p1');
  db.t.public_logs[0].verified_at = '2026-11-01T00:00:00Z';
  for (const slug of ['apple', 'stripe', 'stripe-com', 'stripe-io', 'www', 'www-stripe-com-official']) {
    await assert.rejects(updateLog(db, 'u1', log.id, { listed: true, slug }), { code: 'bad_slug' });
    assert.equal(db.t.public_logs[0].listed, false);
  }
  assert.equal((await updateLog(db, 'u1', log.id, { listed: true, slug: 'www-stripe-com' })).slug, 'www-stripe-com');
  const { allowedSlugs } = await import('./changelog/refs.js');
  assert.deepEqual(allowedSlugs('www.shop.example.co.uk'), ['www-shop-example-co-uk']);
  assert.deepEqual(allowedSlugs('my-site.com'), ['my--site-com']);
  assert.deepEqual(allowedSlugs('localhost'), []);
});

test('the token never appears in a public response and rotates when a log is unlisted', async () => {
  const db = setup();
  const log = await createLog(db, 'u1', 'p1');
  const row = db.t.public_logs[0];
  row.verified_at = '2026-11-01T00:00:00Z';
  const first = row.token;
  await updateLog(db, 'u1', log.id, { listed: true });

  const bySlug = await getPublicLog(db, 'www-stripe-com');
  assert.equal(bySlug.log.token, undefined);
  assert.equal((await getPublicLog(db, first)).log.token, undefined);
  assert.equal((await listListed(db))[0].token, undefined);
  assert.doesNotMatch(JSON.stringify([bySlug, await listListed(db)]), new RegExp(first));

  await updateLog(db, 'u1', log.id, { listed: false });
  assert.notEqual(row.token, first);
  assert.equal(await getPublicLog(db, first), null);

  await updateLog(db, 'u1', log.id, { listed: true });
  const second = row.token;
  await unpublishLog(db, 'u1', log.id);
  assert.notEqual(row.token, second);
});

test('well-known fetch resolves once and pins the connection to the checked address', async () => {
  const { pinnedLookup, resolvePublic, defaultFetchText } = await import('./changelog/verify.js');
  const pub = [{ address: '93.184.216.34', family: 4 }];

  assert.deepEqual(await resolvePublic('example.com', { lookup: async () => pub }), pub[0]);
  await assert.rejects(resolvePublic('x.test', { lookup: async () => [...pub, { address: '10.0.0.5', family: 4 }] }), /non-public/);
  await assert.rejects(resolvePublic('x.test', { lookup: async () => [{ address: '169.254.169.254', family: 4 }] }), /non-public/);
  await assert.rejects(resolvePublic('x.test', { lookup: async () => [] }), /no address/);

  // Whatever name the socket asks for, it only ever gets the pinned address.
  const lookup = pinnedLookup(pub[0]);
  const one = await new Promise((res) => lookup('rebound.example', {}, (e, a, f) => res({ e, a, f })));
  assert.deepEqual(one, { e: null, a: '93.184.216.34', f: 4 });
  const all = await new Promise((res) => lookup('rebound.example', { all: true }, (e, a) => res(a)));
  assert.deepEqual(all, pub);
  // A pinned private address is refused at connect time too.
  const bad = pinnedLookup({ address: '127.0.0.1', family: 4 });
  assert.ok((await new Promise((res) => bad('x', {}, (e) => res(e)))) instanceof Error);

  // A hostname whose resolver answers private is refused before any connection.
  await assert.rejects(defaultFetchText('https://rebind.test/.well-known/x', { lookup: async () => [{ address: '10.1.1.1', family: 4 }] }), /non-public/);
});
