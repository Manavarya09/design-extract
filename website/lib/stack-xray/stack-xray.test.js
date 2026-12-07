import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectStack, signalsFromHtml, stackSnapshotFields, getSignatures } from '../../../src/stack-xray/index.js';
import { guardedGet, enrichStack } from './probe.js';
import { buildStackView } from './view.js';
import { LOGOS } from './logos.js';
import { shortVersion } from './format.js';

const publicLookup = async () => [{ address: '93.184.216.34', family: 4 }];
const { assertPublicUrl } = await import('../net-guard.js');
const assertWith = (lookup) => (u) => assertPublicUrl(u, { lookup });

function res(body, { status = 200, headers = {} } = {}) {
  return new Response(body, { status, headers });
}

// ------------------------------------------------------------------ probes

test('guardedGet reads a public same-site file with redirects turned off', async () => {
  let seen;
  const body = await guardedGet('https://blog.example/feed/', {
    assert: assertWith(publicLookup),
    fetchImpl: async (url, init) => { seen = { url, init }; return res('<generator>x</generator>'); },
  });
  assert.equal(body, '<generator>x</generator>');
  assert.equal(seen.init.redirect, 'manual');
  assert.equal(seen.init.credentials, 'omit');
  assert.equal(seen.init.method, 'GET');
});

test('guardedGet refuses private addresses and never calls fetch', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return res('x'); };
  for (const url of ['http://127.0.0.1/feed/', 'http://169.254.169.254/latest/meta-data', 'http://localhost/x', 'file:///etc/passwd']) {
    assert.equal(await guardedGet(url, { fetchImpl }), null, url);
  }
  const rebinding = assertWith(async () => [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.5', family: 4 }]);
  assert.equal(await guardedGet('https://evil.example/', { fetchImpl, assert: rebinding }), null);
  assert.equal(called, false);
});

test('guardedGet gives up on redirects, errors and non-2xx', async () => {
  const opts = (r) => ({ assert: assertWith(publicLookup), fetchImpl: async () => r });
  assert.equal(await guardedGet('https://a.example/', opts(res('', { status: 302, headers: { location: 'http://127.0.0.1/' } }))), null);
  assert.equal(await guardedGet('https://a.example/', opts(res('no', { status: 404 }))), null);
  assert.equal(await guardedGet('https://a.example/', { assert: assertWith(publicLookup), fetchImpl: async () => { throw new Error('boom'); } }), null);
});

test('guardedGet caps the bytes it reads and the time it waits', async () => {
  const big = 'a'.repeat(1_000_000);
  const body = await guardedGet('https://a.example/', { assert: assertWith(publicLookup), fetchImpl: async () => res(big), maxBytes: 1000 });
  assert.equal(body.length, 1000);
  const slow = await guardedGet('https://a.example/', {
    assert: assertWith(publicLookup), timeoutMs: 20,
    fetchImpl: (url, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted')))),
  });
  assert.equal(slow, null);
});

function wpDesign() {
  const signals = signalsFromHtml('<meta name="generator" content="WordPress"><script src="/wp-content/a.js"></script>', { url: 'https://blog.example/' });
  return { stackXray: detectStack(signals), _raw: { light: { stackXray: signals } } };
}

test('enrichStack settles a WordPress version from the feed', async () => {
  const design = wpDesign();
  const asked = [];
  await enrichStack(design, 'https://blog.example/', {
    get: async (url) => { asked.push(url); return '<generator>https://wordpress.org/?v=6.4.3</generator>'; },
  });
  assert.deepEqual(asked, ['https://blog.example/feed/']);
  const wp = design.stackXray.detections.find((d) => d.id === 'wordpress');
  assert.equal(wp.version, '6.4.3');
  assert.equal(wp.versionKind, 'exact');
});

test('enrichStack stops after a failed first probe and never throws', async () => {
  const design = wpDesign();
  let calls = 0;
  await enrichStack(design, 'https://blog.example/', { get: async () => { calls++; return null; } });
  assert.equal(calls, 1);
  assert.equal(design.stackXray.detections.find((d) => d.id === 'wordpress').version, null);
  await assert.doesNotReject(() => enrichStack({}, 'https://x.example/'));
  await assert.doesNotReject(() => enrichStack({ stackXray: { detections: [{ id: 'wordpress' }] }, _raw: { light: { stackXray: {} } } }, 'https://x.example/', { get: () => { throw new Error('x'); } }));
  await assert.doesNotReject(() => enrichStack(null, 'https://x.example/'));
});

// -------------------------------------------------------------------- view

const stackA = [
  { id: 'next', group: 'framework', v: '13.5.0', k: 'exact' },
  { id: 'tailwind', group: 'css', v: '3.4+', k: 'floor' },
  { id: 'vercel', group: 'hosting', v: null, k: null },
];
const stackB = [
  { id: 'next', group: 'framework', v: '14.2.3', k: 'exact' },
  { id: 'tailwind', group: 'css', v: '3.4+', k: 'floor' },
  { id: 'vercel', group: 'hosting', v: null, k: null },
  { id: 'lucide', group: 'icons', v: null, k: null },
];
const evidence = { v: 1, sig: '1.0.0', items: { next: { c: 0.99, e: [['js', 'window.next version: 14.2.3']], x: { router: 'app' } }, tailwind: { c: 0.8, e: [['class', '42 utilities']] } } };
const rows = [
  { id: 'r1', created_at: '2026-01-01T00:00:00Z', source: 'manual', stack: null },
  { id: 'r2', created_at: '2026-02-01T00:00:00Z', source: 'manual', stack: stackA },
  { id: 'r3', created_at: '2026-03-01T00:00:00Z', source: 'monitor', stack: stackB },
];

test('free plans get names and groups, with no versions, confidence, evidence or history', () => {
  const view = buildStackView({ rows, current: { id: 'r3', stack: stackB, stackEvidence: evidence }, pro: false });
  assert.equal(view.locked, true);
  assert.deepEqual(view.groups.map((g) => g.id), ['framework', 'css', 'icons', 'hosting']);
  for (const item of view.groups.flatMap((g) => g.items)) {
    assert.deepEqual(Object.keys(item).sort(), ['group', 'id', 'logo', 'name', 'site']);
  }
  assert.deepEqual(view.history, []);
  assert.ok(!JSON.stringify(view).includes('14.2.3'));
  assert.ok(!JSON.stringify(view).includes('window.next'));
});

test('Pro plans get versions, trust notes, evidence, extras and history', () => {
  const view = buildStackView({ rows, current: { id: 'r3', stack: stackB, stackEvidence: evidence }, pro: true });
  const next = view.groups[0].items[0];
  assert.equal(next.name, 'Next.js');
  assert.equal(next.version, '14.2.3');
  assert.equal(next.versionKind, 'exact');
  assert.equal(next.confidence, 0.99);
  assert.deepEqual(next.evidence, [{ type: 'js', detail: 'window.next version: 14.2.3' }]);
  assert.equal(next.extras.router, 'app');
  const tw = view.groups[1].items[0];
  assert.match(tw.versionNote, /At least/);
  assert.equal(view.history.length, 1);
  assert.equal(view.history[0].snapshotId, 'r3');
  assert.deepEqual(view.history[0].changes.map((c) => `${c.name}:${c.kind}`), ['Lucide:added', 'Next.js:changed']);
  assert.equal(view.history[0].changes.find((c) => c.id === 'next').to, '14.2.3');
  assert.equal(view.snapshotsWithStack, 2);
});

test('a snapshot saved before X-ray is "not detected", not an empty stack', () => {
  const view = buildStackView({ rows: [rows[0]], current: { id: 'r1', stack: null, stackEvidence: null }, pro: true });
  assert.equal(view.detected, false);
  assert.deepEqual(view.groups, []);
  assert.equal(buildStackView({ rows: [], current: null, pro: true }).detected, false);
});

test('every logo named in the signatures has a mark, and marks are plain SVG path data', () => {
  for (const s of getSignatures().signatures) {
    if (s.logo) assert.ok(LOGOS[s.logo], `${s.id}: no mark for ${s.logo}`);
  }
  for (const d of Object.values(LOGOS)) assert.match(d, /^[MmLlHhVvCcSsQqTtAaZzEe0-9\s.,+-]+$/);
});

test('snapshot fields round-trip into the view', () => {
  const sig = signalsFromHtml('<meta name="generator" content="Astro v4.5.2"><astro-island></astro-island>');
  const fields = stackSnapshotFields(detectStack(sig));
  const view = buildStackView({ rows: [], current: { id: 's', ...fields }, pro: true });
  assert.equal(view.groups[0].items[0].version, '4.5.2');
  assert.ok(view.groups[0].items[0].evidence.length > 0);
});

test('stripStackForFree keeps names and groups but drops versions, kinds and evidence', async () => {
  const { stripStackForFree } = await import('./view.js');
  const snap = { id: 's1', data: { colors: [1], stack: [{ id: 'next', group: 'framework', v: '14.2.3', k: 'exact' }], stackEvidence: evidence } };
  const out = stripStackForFree(snap);
  assert.deepEqual(out.data.stack, [{ id: 'next', group: 'framework' }]);
  assert.equal(out.data.stackEvidence, undefined);
  assert.deepEqual(out.data.colors, [1]);
  assert.ok(!JSON.stringify(out).includes('14.2.3'));
  assert.ok(!JSON.stringify(out).includes('window.next'));
  assert.equal(snap.data.stack[0].v, '14.2.3', 'the input is not changed');
  assert.equal(stripStackForFree(null), null);
  const none = { id: 's2', data: { colors: [] } };
  assert.equal(stripStackForFree(none), none);
});

// vercel.com reports React 19.3.0-canary-e84e1492-20261031: too long for a tile.
test('shortVersion keeps the release and the channel, and leaves plain versions alone', () => {
  assert.equal(shortVersion('19.3.0-canary-e84e1492-20261031'), '19.3.0 canary');
  assert.equal(shortVersion('16.5.0-canary.38'), '16.5.0 canary');
  assert.equal(shortVersion('15.0.0-rc.1'), '15.0.0 rc');
  assert.equal(shortVersion('4.1.18'), '4.1.18');
  assert.equal(shortVersion('4.0+'), '4.0+');
  assert.equal(shortVersion(null), '');
});
