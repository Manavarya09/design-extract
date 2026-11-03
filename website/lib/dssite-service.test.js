import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DsError, createSite, exportSite, getPublicFiles, getPublicSite, publicSite, refreshProjectSites, unlockSite, unpublishSite,
  updateSite, verifySite,
} from './dssite/service.js';
import { GateError, gateState, hashPassword } from './dssite/access.js';
import { docOf, snapshotOf } from './dssite/test-fixture.js';
import { docHash } from './dssite/doc.js';
import { newSiteToken } from './dssite/tokens.js';
import JSZip from 'jszip';

const SECRET = 's3cret';
const UID = 'user-1';
const WS = '11111111-1111-4111-8111-111111111111';
const PROJECT = '22222222-2222-4222-8222-222222222222';

// A small in-memory stand-in for the parts of the Supabase client used here,
// including the two SQL functions the service calls.
function fakeDb({ role = 'owner', snapshots = 1, plan = 'pro' } = {}) {
  const t = {
    projects: [{ id: PROJECT, name: 'Example', root_url: 'https://example.com/', workspace_id: WS }],
    workspace_members: role ? [{ workspace_id: WS, user_id: UID, role }] : [],
    snapshots: Array.from({ length: snapshots }, (_, i) => ({ id: `snap${i + 1}`, project_id: PROJECT, data: snapshotOf('#8a4fe0'), created_at: `2026-01-0${i + 1}T00:00:00Z` })),
    dssites: [], dssite_versions: [],
  };
  const caps = { free: 0, pro: 3, team: 15, agency: 50 };
  let seq = 0;
  const builder = (table) => {
    const f = []; let op = 'select'; let patch; let order; let max = Infinity; let head = false;
    const rows = () => {
      let r = t[table].filter((x) => f.every((g) => g(x)));
      if (order) r = [...r].sort((a, b) => (a[order.c] < b[order.c] ? -1 : 1) * (order.asc ? 1 : -1));
      return r.slice(0, max);
    };
    const run = () => {
      const r = rows();
      if (op === 'update') r.forEach((x) => Object.assign(x, patch));
      if (op === 'delete') t[table] = t[table].filter((x) => !r.includes(x));
      return r;
    };
    const api = {
      select: (_c, o) => { head = !!o?.head; if (o?.count) api._count = true; return api; },
      eq: (c, v) => (f.push((x) => x[c] === v), api),
      lte: (c, v) => (f.push((x) => x[c] <= v), api),
      not: (c, _op, v) => (f.push((x) => x[c] !== v && x[c] !== undefined), api),
      order: (c, o) => ((order = { c, asc: o?.ascending !== false }), api),
      limit: (m) => ((max = m), api),
      update: (p) => ((op = 'update'), (patch = p), api),
      delete: () => ((op = 'delete'), api),
      maybeSingle: async () => ({ data: run()[0] || null, error: null }),
      single: async () => ({ data: run()[0] || null, error: null }),
      then: (res, rej) => {
        const r = run();
        return Promise.resolve({ data: head ? null : r, count: r.length, error: null }).then(res, rej);
      },
    };
    return api;
  };
  const err = (m) => ({ data: null, error: { message: m } });
  return {
    t,
    from: builder,
    rpc: async (name, a) => {
      if (name === 'dssite_max_for') return { data: caps[plan] || 0, error: null };
      if (name === 'create_dssite') {
        const cap = caps[plan];
        if (!cap) return err('pro_only');
        const existing = t.dssites.find((s) => s.project_id === a.p_project);
        const enabled = t.dssites.filter((s) => s.enabled && s.id !== existing?.id).length;
        if (existing) {
          if (!existing.enabled && enabled >= cap) return err('site_limit');
          existing.enabled = true;
          return { data: existing, error: null };
        }
        if (enabled >= cap) return err('site_limit');
        const row = { id: `00000000-0000-4000-8000-00000000000${++seq}`, user_id: a.p_user, workspace_id: WS, project_id: a.p_project, title: a.p_title, site_url: a.p_site_url, host: a.p_host, token: a.p_token, slug: null, enabled: true, listed: false, brand: {}, password_hash: null, auto_update: true, pinned_version: null, verify_token: a.p_verify_token, verified_at: null, created_at: '2026-01-01T00:00:00Z' };
        t.dssites.push(row);
        return { data: row, error: null };
      }
      if (name === 'dssite_add_version') {
        const mine = t.dssite_versions.filter((v) => v.site_id === a.p_site).sort((x, y) => y.n - x.n);
        if (mine[0]?.content_hash === a.p_hash) return { data: null, error: null };
        if (a.p_snapshot && mine.some((v) => v.snapshot_id === a.p_snapshot)) return { data: null, error: null };
        const row = { site_id: a.p_site, n: (mine[0]?.n || 0) + 1, snapshot_id: a.p_snapshot, content_hash: a.p_hash, source: a.p_source, doc: a.p_doc, change: a.p_change, created_at: `2026-02-${String((mine[0]?.n || 0) + 1).padStart(2, '0')}T00:00:00Z` };
        t.dssite_versions.push(row);
        return { data: row, error: null };
      }
      if (name === 'dssite_unlock_begin') {
        const s = t.dssites.find((x) => x.id === a.p_id);
        if (!s?.enabled) return { data: { state: 'missing' }, error: null };
        s.fail_count = (s.fail_count || 0) + 1;
        if (s.fail_count > 5) return { data: { state: 'locked' }, error: null };
        return { data: s.password_hash ? { state: 'ok', password_hash: s.password_hash } : { state: 'open' }, error: null };
      }
      if (name === 'dssite_unlock_success') { t.dssites.find((x) => x.id === a.p_id).fail_count = 0; return { data: null, error: null }; }
      throw new Error(`unexpected rpc ${name}`);
    },
  };
}

async function published(opts) {
  const db = fakeDb(opts);
  const site = await createSite(db, UID, PROJECT);
  return { db, site, row: db.t.dssites[0] };
}

test('publishing builds the first version from the newest snapshot, unlisted', async () => {
  const { db, site } = await published();
  assert.match(site.token, /^d_[A-Za-z0-9_-]{22}$/);
  assert.equal(site.listed, false);
  assert.equal(site.slug, null);
  assert.equal(site.verified, false);
  assert.equal(db.t.dssite_versions.length, 1);
  assert.equal(db.t.dssite_versions[0].doc.roles.primary, '#8a4fe0');
  assert.equal(site.versions.length, 1);
  assert.ok(site.verification.dns.value.startsWith('designlang-verify='));
});

test('a free plan is refused with a clear 402, a project without a snapshot with a 409', async () => {
  await assert.rejects(createSite(fakeDb({ plan: 'free' }), UID, PROJECT), (e) => e.code === 'pro_only' && e.status === 402);
  await assert.rejects(createSite(fakeDb({ snapshots: 0 }), UID, PROJECT), (e) => e.code === 'no_snapshot' && e.status === 409);
  // A free account hears it's Pro before being asked for a snapshot.
  await assert.rejects(createSite(fakeDb({ plan: 'free', snapshots: 0 }), UID, PROJECT), (e) => e.code === 'pro_only' && e.status === 402);
});

test('only admins and owners can publish; strangers see "not found"', async () => {
  await assert.rejects(createSite(fakeDb({ role: 'editor' }), UID, PROJECT), (e) => e.code === 'forbidden' && e.status === 403);
  await assert.rejects(createSite(fakeDb({ role: null }), UID, PROJECT), (e) => e.code === 'not_found' && e.status === 404);
  await assert.rejects(createSite(fakeDb(), UID, '33333333-3333-4333-8333-333333333333'), (e) => e.status === 404);
});

test('the site cap counts enabled sites: unpublish frees a slot, re-enabling needs one', async () => {
  const db = fakeDb();
  const mk = (n) => db.t.projects.push({ id: `4444444${n}-4444-4444-8444-444444444444`, name: `P${n}`, root_url: `https://p${n}.example/`, workspace_id: WS }) && db.t.snapshots.push({ id: `s${n}`, project_id: `4444444${n}-4444-4444-8444-444444444444`, data: snapshotOf('#111111'), created_at: '2026-01-01T00:00:00Z' });
  mk(1); mk(2); mk(3);
  const ids = db.t.projects.map((p) => p.id);
  const first = await createSite(db, UID, ids[0]);
  await createSite(db, UID, ids[1]);
  await createSite(db, UID, ids[2]);
  await assert.rejects(createSite(db, UID, ids[3]), (e) => e.code === 'site_limit' && e.status === 402);
  await unpublishSite(db, UID, first.id);
  await createSite(db, UID, ids[3]);
  await assert.rejects(createSite(db, UID, ids[0]), (e) => e.code === 'site_limit', 'cannot sneak back over the cap');
});

test('a new snapshot becomes a new version; an unchanged one does not', async () => {
  const { db, row } = await published();
  const same = await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'snap9', data: snapshotOf('#8a4fe0'), source: 'manual' });
  assert.equal(same.length, 0, 'identical content makes no version');
  const next = await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'snap10', data: snapshotOf('#d4f56b'), source: 'manual' });
  assert.equal(next.length, 1);
  assert.equal(next[0].n, 2);
  assert.equal(db.t.dssite_versions.length, 2);
  assert.equal(db.t.dssites[0].id, row.id);
});

test('auto update off, or a disabled site, collects nothing', async () => {
  const { db, row } = await published();
  row.auto_update = false;
  assert.equal((await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'a', data: snapshotOf('#d4f56b'), source: 'manual' })).length, 0);
  row.auto_update = true; row.enabled = false;
  assert.equal((await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'b', data: snapshotOf('#d4f56b'), source: 'manual' })).length, 0);
});

test('a monitor-confirmed change lands on the changelog; a manual save does not', async () => {
  const { db } = await published();
  const diff = { score: 40, severity: 'major', changes: [{ key: 'colors.role.primary', category: 'colors', kind: 'changed', severity: 'major', from: '#8a4fe0', to: '#d4f56b' }] };
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'm1', data: snapshotOf('#d4f56b'), source: 'monitor', diff });
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'm2', data: snapshotOf('#1c1f3b'), source: 'manual' });
  const [, v2, v3] = db.t.dssite_versions;
  assert.equal(v2.source, 'monitor');
  assert.ok(v2.change.headline);
  assert.equal(v3.change, null);
  const pub = await getPublicSite(db, db.t.dssites[0].token, { secret: SECRET });
  assert.equal(pub.changes.length, 1);
  assert.equal(pub.changes[0].n, 2);
});

test('voice and icons carry forward when a later snapshot has none', async () => {
  const db = fakeDb();
  await createSite(db, UID, PROJECT);
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'x1', data: snapshotOf('#d4f56b'), source: 'manual',
    extras: { voice: { tone: 'friendly', ctaVerbs: ['get'] }, icons: [{ svg: '<svg><path d="M0 0"/></svg>' }] } });
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'x2', data: snapshotOf('#1c1f3b'), source: 'monitor' });
  const last = db.t.dssite_versions.at(-1).doc;
  assert.equal(last.voice.tone, 'friendly');
  assert.equal(last.icons.length, 1);
  assert.equal(last.roles.primary, '#1c1f3b');
});

test('version pinning: visitors see the pin, newer versions stay hidden, the owner can still see all', async () => {
  const { db, row, site } = await published();
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'v2', data: snapshotOf('#d4f56b'), source: 'manual' });
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'v3', data: snapshotOf('#1c1f3b'), source: 'manual' });
  const open = { secret: SECRET };
  assert.equal((await getPublicSite(db, row.token, open)).version.n, 3);

  const pinned = await updateSite(db, UID, site.id, { pinned_version: 2 });
  assert.equal(pinned.pinned_version, 2);
  assert.equal(pinned.versions.length, 3, 'the owner still sees every version');

  const seen = await getPublicSite(db, row.token, open);
  assert.equal(seen.version.n, 2);
  assert.equal(seen.doc.roles.primary, '#d4f56b');
  assert.deepEqual(seen.versions.map((v) => v.n), [2, 1], 'newer versions are hidden');
  // a new snapshot while pinned is still collected, but not shown
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'v4', data: snapshotOf('#ff0000'), source: 'manual' });
  assert.equal(db.t.dssite_versions.length, 4);
  assert.equal((await getPublicSite(db, row.token, open)).version.n, 2);
  // asking for a hidden version gets the pin, an older one is allowed
  assert.equal((await getPublicSite(db, row.token, { ...open, n: 4 })).version.n, 2);
  const old = await getPublicSite(db, row.token, { ...open, n: 1 });
  assert.equal(old.version.n, 1);
  assert.equal(old.picked, true);
  // unpin
  await updateSite(db, UID, site.id, { pinned_version: null });
  assert.equal((await getPublicSite(db, row.token, open)).version.n, 4);
  await assert.rejects(updateSite(db, UID, site.id, { pinned_version: 99 }), (e) => e.code === 'bad_version');
});

test('a protected site shows nothing until the password is entered', async () => {
  const { db, row, site } = await published();
  await updateSite(db, UID, site.id, { password: 'open sesame' });
  assert.match(db.t.dssites[0].password_hash, /^scrypt\$/);
  assert.equal(db.t.dssites[0].password_hash.includes('open sesame'), false);

  const locked = await getPublicSite(db, row.token, { secret: SECRET });
  assert.equal(locked.state, 'locked');
  assert.equal(locked.doc, undefined);
  assert.equal(locked.versions, undefined);
  assert.equal(locked.site.protected, true);
  assert.equal(locked.site.title, 'Example', 'the gate can still show the name and brand');
  assert.equal((await getPublicFiles(db, row.token, { secret: SECRET })).files, null);

  await assert.rejects(unlockSite(db, row.token, 'wrong wrong', { secret: SECRET }), (e) => e instanceof GateError && e.code === 'wrong_password');
  const { token } = await unlockSite(db, row.token, 'open sesame', { secret: SECRET });
  const open = await getPublicSite(db, row.token, { secret: SECRET, access: token });
  assert.equal(open.state, 'granted');
  assert.ok(open.doc);
  assert.ok((await getPublicFiles(db, row.token, { secret: SECRET, access: token })).files['variables.css']);

  // a token for another site does not open this one
  assert.equal(gateState({ ...db.t.dssites[0], id: 'other' }, token, SECRET), 'locked');
  // removing the password opens the site; setting a new one signs the old token out
  await updateSite(db, UID, site.id, { password: 'another password' });
  assert.equal((await getPublicSite(db, row.token, { secret: SECRET, access: token })).state, 'locked');
  await updateSite(db, UID, site.id, { password: null });
  assert.equal((await getPublicSite(db, row.token, { secret: SECRET })).state, 'open');
});

test('weak passwords are refused', async () => {
  const { db, site } = await published();
  await assert.rejects(updateSite(db, UID, site.id, { password: 'short' }), (e) => e.code === 'bad_password');
});

test('a slug or listing needs a verified domain, and the slug must come from it', async () => {
  const { db, site } = await published();
  for (const patch of [{ listed: true }, { slug: 'example-com' }, { listed: true, slug: 'example-com' }]) {
    await assert.rejects(updateSite(db, UID, site.id, patch), (e) => e.code === 'verify_required' && e.status === 403, JSON.stringify(patch));
  }
  assert.equal(db.t.dssites[0].slug, null);
  assert.equal(db.t.dssites[0].listed, false);

  db.t.dssites[0].verified_at = '2026-01-02T00:00:00Z';
  await assert.rejects(updateSite(db, UID, site.id, { listed: true, slug: 'apple-com' }), (e) => e.code === 'bad_slug');
  await assert.rejects(updateSite(db, UID, site.id, { slug: 'view' }), (e) => e.code === 'bad_slug');
  const listed = await updateSite(db, UID, site.id, { listed: true });
  assert.equal(listed.slug, 'example-com');
  assert.equal(listed.listed, true);
  const bySlug = await getPublicSite(db, 'example-com', { secret: SECRET });
  assert.equal(bySlug.site.slug, 'example-com');
});

test('a slug resolves only while the site is listed and verified', async () => {
  const { db, row, site } = await published();
  Object.assign(row, { verified_at: '2026-01-02T00:00:00Z' });
  await updateSite(db, UID, site.id, { slug: 'example-com' });
  assert.equal(await getPublicSite(db, 'example-com', { secret: SECRET }), null, 'slug set but not listed');
  await updateSite(db, UID, site.id, { listed: true });
  assert.ok(await getPublicSite(db, 'example-com', { secret: SECRET }));
  row.verified_at = null;
  assert.equal(await getPublicSite(db, 'example-com', { secret: SECRET }), null, 'proof lost, name lost');
  assert.ok(await getPublicSite(db, row.token, { secret: SECRET }), 'the private link still works');
});

test('unlisting rotates the private link so the old public link dies', async () => {
  const { db, row, site } = await published();
  row.verified_at = '2026-01-02T00:00:00Z';
  await updateSite(db, UID, site.id, { listed: true });
  const before = row.token;
  await updateSite(db, UID, site.id, { listed: false });
  assert.notEqual(row.token, before);
  assert.equal(await getPublicSite(db, before, { secret: SECRET }), null);
});

test('unpublishing makes the site a 404 at once, publishing again keeps the link', async () => {
  const { db, row, site } = await published();
  const token = row.token;
  await unpublishSite(db, UID, site.id);
  assert.equal(await getPublicSite(db, token, { secret: SECRET }), null);
  await assert.rejects(unlockSite(db, token, 'whatever1', { secret: SECRET }), (e) => e.code === 'not_found');
  const again = await createSite(db, UID, PROJECT);
  assert.equal(again.token, token);
  assert.ok(await getPublicSite(db, token, { secret: SECRET }));
});

test('refs that are not tokens or slugs are not found, never queried', async () => {
  const { db } = await published();
  for (const ref of ['', '../x', 'u_AAAAAAAAAAAAAAAAAAAAAA', 'UPPER', newSiteToken()]) {
    assert.equal(await getPublicSite(db, ref, { secret: SECRET }), null, ref);
  }
});

test('the public view never carries the token, hash, counters or verify secret', async () => {
  const { db, row, site } = await published();
  await updateSite(db, UID, site.id, { password: 'open sesame' });
  const view = JSON.stringify(publicSite(row));
  for (const secret of [row.token, row.password_hash, row.verify_token, 'fail_count', 'password_hash', 'verify_token']) {
    assert.equal(view.includes(secret), false, secret);
  }
});

test('brand edits are validated and merged', async () => {
  const { db, site } = await published();
  await assert.rejects(updateSite(db, UID, site.id, { brand: { accent: 'blue' } }), (e) => e.code === 'bad_brand' && e.status === 400);
  const out = await updateSite(db, UID, site.id, { brand: { accent: '#2F6FED', mode: 'dark', brand_name: 'Acme' } });
  assert.deepEqual({ a: out.brand.accent, m: out.brand.mode, n: out.brand.brand_name }, { a: '#2f6fed', m: 'dark', n: 'Acme' });
  const out2 = await updateSite(db, UID, site.id, { brand: { tagline: 'Hello' } });
  assert.equal(out2.brand.accent, '#2f6fed', 'earlier settings are kept');
});

test('only admins and owners can change a site', async () => {
  const { db, site } = await published();
  db.t.workspace_members[0].role = 'editor';
  await assert.rejects(updateSite(db, UID, site.id, { title: 'x' }), (e) => e.code === 'forbidden');
  db.t.workspace_members[0].role = null;
  await assert.rejects(updateSite(db, UID, site.id, { title: 'x' }), (e) => e.code === 'not_found');
});

test('verification fails cleanly until the record exists, then proves the domain', async () => {
  const { db, site, row } = await published();
  await assert.rejects(verifySite(db, UID, site.id, { resolveTxt: async () => { throw new Error('ENOTFOUND'); }, fetchText: async () => null }),
    (e) => e.code === 'not_verified' && e.status === 422);
  const ok = await verifySite(db, UID, site.id, { resolveTxt: async () => [[`designlang-verify=${row.verify_token}`]], fetchText: async () => null });
  assert.equal(ok.verified, true);
  assert.equal(ok.verification, null);
});

test('export: the ZIP of what visitors see, honouring a pin', async () => {
  const { db, site } = await published();
  await refreshProjectSites(db, { projectId: PROJECT, snapshotId: 'v2', data: snapshotOf('#d4f56b'), source: 'manual' });
  await updateSite(db, UID, site.id, { brand: { brand_name: 'Acme' } });
  const latest = await exportSite(db, UID, site.id);
  assert.equal(latest.filename, 'example-com-docs-v2.zip');
  const zip = await JSZip.loadAsync(latest.zip);
  assert.match(await zip.file('index.html').async('string'), /Acme/);
  assert.equal(JSON.parse(await zip.file('data/design.json').async('string')).roles.primary, '#d4f56b');

  await updateSite(db, UID, site.id, { pinned_version: 1 });
  const pinned = await exportSite(db, UID, site.id);
  assert.equal(pinned.filename, 'example-com-docs-v1.zip');
  const z2 = await JSZip.loadAsync(pinned.zip);
  assert.equal(JSON.parse(await z2.file('data/design.json').async('string')).roles.primary, '#8a4fe0');
  const asked = await exportSite(db, UID, site.id, { n: 2 });
  assert.equal(asked.filename, 'example-com-docs-v2.zip');
  await assert.rejects(exportSite(db, UID, site.id, { n: 42 }), (e) => e.code === 'no_version' || e.status === 409);
});

test('export is for admins only', async () => {
  const { db, site } = await published();
  db.t.workspace_members[0].role = 'viewer';
  await assert.rejects(exportSite(db, UID, site.id), (e) => e.code === 'forbidden');
});

test('document hashes ignore capture time but see real changes', () => {
  const a = docOf('#8a4fe0');
  assert.equal(docHash(a), docHash({ ...a, capturedAt: '2031-01-01T00:00:00Z' }));
  assert.notEqual(docHash(a), docHash(docOf('#d4f56b')));
  assert.ok(await_hash_hex(await_hash_hex === null ? null : docHash(a)));
});

function await_hash_hex(h) { return /^[0-9a-f]{64}$/.test(h || ''); }
