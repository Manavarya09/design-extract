import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createReadiness, liveness } from './health.js';
import { buildPublicStatus, combineDurations, aggregateRuns, STALE_MS, writeWorkerStatus, readWorkerStatus } from './status.js';
import { isAdminUser, tokenMatches, requireAdmin, adminEmails } from './admin.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('liveness needs nothing', () => {
  const l = liveness();
  assert.equal(l.ok, true);
  assert.equal(typeof l.uptimeSeconds, 'number');
});

test('readiness is ready when every check passes', async () => {
  const r = createReadiness({ checks: [{ name: 'a', fn: async () => {} }, { name: 'b', fn: async () => ({ freeMb: 5 }) }] });
  const out = await r.run();
  assert.equal(out.ok, true);
  assert.equal(out.status, 'ready');
  assert.equal(out.checks.find((c) => c.name === 'b').freeMb, 5);
});

test('a failing critical check makes it not ready; a non-critical one only degrades', async () => {
  const bad = createReadiness({ checks: [{ name: 'supabase', fn: async () => { throw new Error('unreachable'); } }, { name: 'x', fn: async () => {} }] });
  const o1 = await bad.run();
  assert.equal(o1.ok, false);
  assert.equal(o1.status, 'not_ready');
  assert.match(o1.checks[0].error, /unreachable/);

  const soft = createReadiness({ checks: [{ name: 'extra', critical: false, fn: async () => ({ ok: false, error: 'meh' }) }] });
  const o2 = await soft.run();
  assert.equal(o2.ok, true);
  assert.equal(o2.status, 'degraded');
});

test('a check that returns ok:false fails without throwing, and one that hangs times out', async () => {
  const r = createReadiness({ checks: [
    { name: 'disk', fn: async () => ({ ok: false, error: 'paused' }) },
    { name: 'browser', timeoutMs: 20, fn: () => new Promise(() => {}) },
  ] });
  const out = await r.run();
  assert.equal(out.ok, false);
  assert.deepEqual(out.checks.map((c) => c.ok), [false, false]);
  assert.match(out.checks[1].error, /timed out/);
});

test('results are cached for the ttl and fresh bypasses the cache', async () => {
  let t = 1000;
  let calls = 0;
  const r = createReadiness({ checks: [{ name: 'a', fn: async () => { calls++; } }], ttlMs: 10_000, now: () => t });
  await r.run(); await r.run();
  assert.equal(calls, 1);
  t += 11_000;
  await r.run();
  assert.equal(calls, 2);
  await r.run({ fresh: true });
  assert.equal(calls, 3);
});

test('concurrent probes share one run', async () => {
  let calls = 0;
  const r = createReadiness({ checks: [{ name: 'a', fn: async () => { calls++; await new Promise((x) => setTimeout(x, 10)); } }], ttlMs: 0 });
  await Promise.all([r.run(), r.run(), r.run()]);
  assert.equal(calls, 1);
});

test('draining reports not ready without running any check', async () => {
  let calls = 0;
  let draining = false;
  const r = createReadiness({ checks: [{ name: 'a', fn: async () => { calls++; } }], isDraining: () => draining });
  await r.run();
  draining = true;
  const out = await r.run();
  assert.equal(out.ok, false);
  assert.equal(out.status, 'draining');
  assert.equal(calls, 1);
});

test('the firewall flag check fails in hosted mode without EGRESS_FIREWALL', async () => {
  const { defaultChecks } = await import('./health.js');
  const check = defaultChecks().find((c) => c.name === 'firewall');
  const saved = { g: process.env.DESIGNLANG_HOSTED_GUARD, f: process.env.EGRESS_FIREWALL };
  try {
    process.env.DESIGNLANG_HOSTED_GUARD = '1';
    process.env.EGRESS_FIREWALL = '0';
    assert.equal((await check.fn()).ok, false);
    process.env.EGRESS_FIREWALL = '1';
    assert.notEqual((await check.fn()).ok, false);
    delete process.env.DESIGNLANG_HOSTED_GUARD;
    process.env.EGRESS_FIREWALL = '0';
    assert.equal((await check.fn()).skipped, true);
  } finally {
    for (const [k, v] of [['DESIGNLANG_HOSTED_GUARD', saved.g], ['EGRESS_FIREWALL', saved.f]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

// ---- public status ----------------------------------------------------------

const NOW = Date.parse('2026-11-03T12:00:00Z');
const okReady = { ok: true, status: 'ready' };
const worker = (ageMs, extra = {}) => ({ healthy: ageMs < STALE_MS, ageMs, lastTickAt: new Date(NOW - ageMs).toISOString(), samples: [100, 200], ...extra });

test('public status combines queue depth, worker tick and p50/p95', () => {
  const s = buildPublicStatus({
    now: NOW, ready: okReady, worker: worker(12_000),
    queue: { monitorsDue: 2, deepQueued: 1, bulkQueued: 0, timemachineQueued: 3 },
    interactive: { active: 1, queued: 2 }, apiSamples: [1000, 3000, 9000, 2000],
  });
  assert.equal(s.state, 'operational');
  assert.equal(s.queue.background, 6);
  assert.deepEqual(s.queue.live, { active: 1, waiting: 2 });
  assert.equal(s.worker.healthy, true);
  assert.equal(s.worker.lastTickAgeSeconds, 12);
  assert.equal(s.extraction.samples, 6);
  assert.equal(s.extraction.p50Ms, 1000);
  assert.equal(s.extraction.p95Ms, 9000);
  assert.ok(!JSON.stringify(s).includes('@'));
});

test('public status degrades on a silent worker or a drain, and is down when not ready', () => {
  const base = { now: NOW, queue: null, interactive: null, apiSamples: [] };
  assert.equal(buildPublicStatus({ ...base, ready: okReady, worker: worker(STALE_MS + 1) }).state, 'degraded');
  assert.equal(buildPublicStatus({ ...base, ready: okReady, worker: worker(1000), draining: true }).state, 'degraded');
  assert.equal(buildPublicStatus({ ...base, ready: { ok: false, status: 'not_ready' }, worker: worker(1000) }).state, 'down');
  const none = buildPublicStatus({ ...base, ready: okReady, worker: null });
  assert.equal(none.state, 'operational');
  assert.equal(none.worker.healthy, null);
  assert.equal(none.queue.background, null);
  assert.equal(none.extraction.p50Ms, null);
});

test('combineDurations merges api and worker samples', () => {
  assert.deepEqual(combineDurations([1, 2, 3], [4]), { count: 4, p50Ms: 2, p95Ms: 4 });
});

test('the worker heartbeat file round-trips and goes stale', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dl-hb-'));
  try {
    assert.equal(await readWorkerStatus(dir), null);
    await writeWorkerStatus(dir, { lastTickAt: new Date(NOW - 5000).toISOString(), jobs: { done: 1 } });
    const fresh = await readWorkerStatus(dir, NOW);
    assert.equal(fresh.healthy, true);
    assert.equal(fresh.ageMs, 5000);
    const old = await readWorkerStatus(dir, NOW + STALE_MS);
    assert.equal(old.healthy, false);
    await writeWorkerStatus(dir, { lastTickAt: new Date(NOW).toISOString(), fatal: true });
    assert.equal((await readWorkerStatus(dir, NOW)).healthy, false);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('runs per hour and credit burn aggregate by hour and tool', () => {
  const rows = [
    { created_at: '2026-11-03T11:10:00Z', tool: 'extract', units: 1 },
    { created_at: '2026-11-03T11:50:00Z', tool: 'extract', units: 5 },
    { created_at: '2026-11-03T09:00:00Z', tool: 'motion', units: 1 },
  ];
  const a = aggregateRuns(rows, NOW);
  assert.equal(a.perHour.length, 24);
  assert.equal(a.perHour[23].runs, 0);
  assert.equal(a.perHour[22].runs, 2);
  assert.equal(a.perHour[20].runs, 1);
  assert.equal(a.creditBurn24h, 7);
  assert.deepEqual(a.creditsByTool, { extract: 6, motion: 1 });
  assert.ok(!JSON.stringify(a).includes('user'));
});

// ---- admin ------------------------------------------------------------------

test('only confirmed e-mails on the ADMIN_EMAILS list are admins', () => {
  const env = { ADMIN_EMAILS: ' Boss@Example.com, ops@example.com ' };
  assert.deepEqual([...adminEmails(env)].sort(), ['boss@example.com', 'ops@example.com']);
  assert.equal(isAdminUser({ email: 'boss@example.com', email_confirmed_at: '2026-01-01' }, env), true);
  assert.equal(isAdminUser({ email: 'BOSS@example.com', email_confirmed_at: '2026-01-01', confirmed_at: '2026-01-01' }, env), true);
  // confirmed_at alone can come from a confirmed phone number, not the e-mail.
  assert.equal(isAdminUser({ email: 'boss@example.com', confirmed_at: '2026-01-01', phone_confirmed_at: '2026-01-01' }, env), false);
  assert.equal(isAdminUser({ email: 'boss@example.com' }, env), false); // unconfirmed
  assert.equal(isAdminUser({ email: 'other@example.com', email_confirmed_at: 'x' }, env), false);
  assert.equal(isAdminUser(null, env), false);
  assert.equal(isAdminUser({ email: 'a@b.c', email_confirmed_at: 'x' }, {}), false);
});

test('requireAdmin answers 404 to everyone else and when unconfigured', async () => {
  const env = { ADMIN_EMAILS: 'boss@example.com' };
  const good = { email: 'boss@example.com', email_confirmed_at: 'x' };
  assert.equal((await requireAdmin({}, { getUser: async () => good, env })).email, 'boss@example.com');
  assert.equal((await requireAdmin({}, { getUser: async () => null, env })).status, 404);
  assert.equal((await requireAdmin({}, { getUser: async () => good, env: {} })).status, 404);
});

test('the metrics token is compared safely', () => {
  assert.equal(tokenMatches('Bearer s3cret', 's3cret'), true);
  assert.equal(tokenMatches('Bearer wrong', 's3cret'), false);
  assert.equal(tokenMatches('s3cret', 's3cret'), false);
  assert.equal(tokenMatches('Bearer s3cret', ''), false);
  assert.equal(tokenMatches(undefined, 's3cret'), false);
});
