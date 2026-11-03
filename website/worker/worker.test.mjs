import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readdir, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runCheck } from './check.mjs';
import { tick } from './loop.mjs';
import { sendDigest, sweep, checkDbSize, resumeQuotaMonitors, runDaily, checkBackups, DB_WARN_BYTES } from './daily.mjs';
import { snapshotHash } from '../lib/monitor-logic.js';

const NOW = Date.parse('2026-12-01T10:00:00Z');
const MIN = 60_000;

const monitor = (over = {}) => ({
  id: 'mon-1', user_id: 'u1', workspace_id: 'w1', project_id: 'p1', url: 'https://example.com/', interval_hours: 24, status: 'active',
  min_severity: 'minor', notify_email: true, pending: null, consecutive_failures: 0, failing_since: null,
  last_snapshot_id: 'snap-0', ...over,
});

// A fake world: records every write so tests can look at what happened.
function world({ snapshotData = { roles: { primary: '#111111' } }, captured = { roles: { primary: '#111111' } }, claim = { billed: 'paid', run_id: 7 }, robots = null, safe = { ok: true }, extractError = null, recent = [] } = {}) {
  const w = { checks: [], updates: [], alerts: [], saved: [], notes: [], released: [], claims: 0, paused: [], shots: [] };
  w.deps = {
    now: () => NOW,
    log: () => {},
    assertPublicUrl: async () => safe,
    fetchRobots: async () => robots,
    claimCredits: async () => { w.claims++; return claim; },
    releaseCredits: async (id) => { w.released.push(id); },
    pauseWorkspaceMonitors: async (ws, status) => { w.paused.push([ws, status]); return 2; },
    extract: async () => { if (extractError) throw new Error(extractError); return { design: captured, shot: Buffer.from('webp') }; },
    toSnapshot: (design) => ({ v: 1, capturedAt: 'x', ...design }),
    diffSnapshots: (a, b) => {
      const changes = [];
      for (const k of Object.keys(b.roles)) if (a.roles[k] !== b.roles[k]) changes.push({ key: `roles.${k}`, category: 'colors', kind: 'changed', severity: 'major', from: a.roles[k], to: b.roles[k] });
      return { score: changes.length * 10, severity: changes.length ? 'major' : 'none', changes, suppressed: [] };
    },
    loadSnapshot: async (id) => (id === 'snap-0' ? { id, data: snapshotData, content_hash: snapshotHash({ v: 1, ...snapshotData }) } : null),
    recentChecks: async () => recent,
    saveSnapshot: async (a) => { w.saved.push(a); return `snap-${w.saved.length}`; },
    writeShot: async (id, buf) => { w.shots.push(id); },
    insertCheck: async (r) => { w.checks.push(r); },
    insertAlert: async (r) => { w.alerts.push(r); },
    updateMonitor: async (id, patch) => { w.updates.push(patch); },
    notify: async (kind, p) => { w.notes.push([kind, p]); },
  };
  return w;
}

// ---- claim loop ----

test('the loop claims only as many monitors as there are free slots', async () => {
  const state = { running: new Set() };
  const asked = [];
  let release;
  const gate = new Promise((r) => { release = r; });
  const claimDue = async (n) => { asked.push(n); return Array.from({ length: n }, (_, i) => ({ id: `m${asked.length}-${i}` })); };
  const ran = [];
  const run = async (m) => { ran.push(m.id); await gate; };

  await tick({ state, concurrency: 2, claimDue, run });
  assert.deepEqual(asked, [2]);
  assert.equal(state.running.size, 2);
  await tick({ state, concurrency: 2, claimDue, run });
  assert.deepEqual(asked, [2], 'no free slot, no claim');

  release();
  await Promise.all(state.running);
  await new Promise((r) => setImmediate(r));
  assert.equal(state.running.size, 0);
  await tick({ state, concurrency: 1, claimDue, run });
  assert.deepEqual(asked, [2, 1]);
});

test('a failing claim or a crashing check does not stop the loop', async () => {
  const state = { running: new Set() };
  const logs = [];
  const none = await tick({ state, concurrency: 1, claimDue: async () => { throw new Error('db down'); }, run: async () => {}, log: (...a) => logs.push(a.join(' ')) });
  assert.deepEqual(none, []);
  assert.match(logs[0], /claim failed/);
  await tick({ state, concurrency: 1, claimDue: async () => [{ id: 'x' }], run: async () => { throw new Error('boom'); }, log: (...a) => logs.push(a.join(' ')) });
  await Promise.all(state.running);
  await new Promise((r) => setImmediate(r));
  assert.equal(state.running.size, 0);
  assert.ok(logs.some((l) => /check crashed/.test(l)));
});

// ---- runCheck ----

test('the first check stores a baseline snapshot and alerts nothing', async () => {
  const w = world();
  assert.equal(await runCheck(monitor({ last_snapshot_id: null }), w.deps), 'baseline');
  assert.equal(w.saved.length, 1);
  assert.equal(w.alerts.length, 0);
  assert.equal(w.claims, 1);
  assert.deepEqual(w.shots, ['snap-1']);
  assert.equal(w.updates[0].last_snapshot_id, 'snap-1');
});

test('an unchanged site stores nothing and costs one credit', async () => {
  const w = world();
  assert.equal(await runCheck(monitor(), w.deps), 'unchanged');
  assert.equal(w.saved.length, 0);
  assert.equal(w.claims, 1);
  assert.equal(w.checks[0].outcome, 'unchanged');
  assert.equal(new Date(w.updates[0].next_run_at).getTime() > NOW + 24 * 3600 * 1000, true);
});

test('after an engine calibration bump a difference becomes the new baseline, with no alert', async () => {
  const w = world({ snapshotData: { roles: { primary: '#111111' } }, captured: { calibration: 2, roles: { primary: '#222222' } } });
  assert.equal(await runCheck(monitor(), w.deps), 'suppressed');
  assert.equal(w.saved.length, 1);
  assert.equal(w.alerts.length, 0);
  assert.deepEqual(w.checks[0].change_keys, []);
  assert.match(w.checks[0].note, /engine update/);
  assert.equal(w.updates[0].last_snapshot_id, 'snap-1');
  assert.equal(w.updates[0].pending, null);
});

test('a change goes pending first: no snapshot, no alert, re-check in 10 minutes', async () => {
  const w = world({ captured: { roles: { primary: '#222222' } } });
  assert.equal(await runCheck(monitor(), w.deps), 'pending');
  assert.equal(w.saved.length, 0);
  assert.equal(w.alerts.length, 0);
  assert.deepEqual(w.updates[0].pending.changes, ['roles.primary']);
  assert.equal(new Date(w.updates[0].next_run_at).getTime() - NOW, 10 * MIN);
});

test('the confirm re-run is free, stores the snapshot and creates the alert', async () => {
  const w = world({ captured: { roles: { primary: '#222222' } } });
  const pending = { at: new Date(NOW - 10 * MIN).toISOString(), changes: ['roles.primary'], sightings: 2 };
  assert.equal(await runCheck(monitor({ pending }), w.deps), 'changed');
  assert.equal(w.claims, 0, 'no credit for the confirm run');
  assert.equal(w.saved.length, 1);
  assert.equal(w.alerts.length, 1);
  assert.equal(w.alerts[0].from_snapshot, 'snap-0');
  assert.equal(w.alerts[0].to_snapshot, 'snap-1');
  assert.equal(w.alerts[0].severity, 'major');
  assert.equal(w.alerts[0].summary.changes[0].key, 'roles.primary');
  assert.equal(w.updates[0].pending, null);
  assert.equal(w.updates[0].last_snapshot_id, 'snap-1');
});

test('a change that does not repeat is suppressed and stores nothing', async () => {
  const w = world();
  const pending = { at: new Date(NOW - 10 * MIN).toISOString(), changes: ['roles.primary'] };
  assert.equal(await runCheck(monitor({ pending }), w.deps), 'suppressed');
  assert.equal(w.saved.length, 0);
  assert.equal(w.alerts.length, 0);
  assert.equal(w.updates[0].pending, null);
});

test('a failed extraction hands the credit back and counts the failure', async () => {
  const w = world({ extractError: 'navigation timeout' });
  assert.equal(await runCheck(monitor(), w.deps), 'failed');
  assert.deepEqual(w.released, [7]);
  assert.equal(w.checks[0].outcome, 'failed');
  assert.equal(w.updates[0].consecutive_failures, 1);
  assert.equal(w.notes.length, 0);
});

test('the third failure emails once; later failures do not', async () => {
  const w = world({ extractError: 'boom' });
  await runCheck(monitor({ consecutive_failures: 2 }), w.deps);
  assert.deepEqual(w.notes.map((n) => n[0]), ['failing']);
  assert.equal(w.updates[0].status, 'failing');
  const w2 = world({ extractError: 'boom' });
  await runCheck(monitor({ consecutive_failures: 5, status: 'failing', failing_since: new Date(NOW - 3 * 86400000).toISOString() }), w2.deps);
  assert.equal(w2.notes.length, 0);
});

test('a monitor failing for 14 days is paused and the user told', async () => {
  const w = world({ extractError: 'boom' });
  await runCheck(monitor({ consecutive_failures: 9, status: 'failing', failing_since: new Date(NOW - 15 * 86400000).toISOString() }), w.deps);
  assert.equal(w.updates[0].status, 'paused');
  assert.deepEqual(w.notes.map((n) => n[0]), ['paused']);
});

test('a recovered monitor goes back to active with a clean slate', async () => {
  const w = world();
  await runCheck(monitor({ status: 'failing', consecutive_failures: 4, failing_since: new Date(NOW - 86400000).toISOString() }), w.deps);
  assert.equal(w.updates[0].status, 'active');
  assert.equal(w.updates[0].consecutive_failures, 0);
  assert.equal(w.updates[0].failing_since, null);
});

test('out of credits pauses the user\'s monitors as quota, once, with one email', async () => {
  const w = world({ claim: { billed: 'quota' } });
  assert.equal(await runCheck(monitor(), w.deps), 'quota');
  assert.deepEqual(w.paused, [['w1', 'quota']]);
  assert.deepEqual(w.notes.map((n) => n[0]), ['quota']);
  assert.equal(w.saved.length, 0);
});

test('a plan that no longer allows monitors pauses them and says so', async () => {
  const w = world({ claim: { billed: 'denied' } });
  assert.equal(await runCheck(monitor(), w.deps), 'denied');
  assert.deepEqual(w.paused, [['w1', 'paused']]);
  assert.deepEqual(w.notes.map((n) => n[0]), ['plan_ended']);
});

test('no email when another monitor of the user already paused them', async () => {
  const w = world({ claim: { billed: 'quota' } });
  w.deps.pauseWorkspaceMonitors = async () => 0;
  await runCheck(monitor(), w.deps);
  assert.equal(w.notes.length, 0);
});

test('a non-public address fails the check before any credit is spent', async () => {
  const w = world({ safe: { ok: false, reason: 'private address' } });
  assert.equal(await runCheck(monitor(), w.deps), 'failed');
  assert.equal(w.claims, 0);
  assert.match(w.checks[0].note, /private address/);
});

test('robots.txt that disallows the bot pauses the monitor without spending credits', async () => {
  const w = world({ robots: 'User-agent: designlang\nDisallow: /\n' });
  assert.equal(await runCheck(monitor(), w.deps), 'robots');
  assert.equal(w.claims, 0);
  assert.equal(w.updates[0].status, 'paused');
  assert.deepEqual(w.notes.map((n) => n[0]), ['paused']);
  const open = world({ robots: 'User-agent: *\nDisallow: /admin\n' });
  assert.equal(await runCheck(monitor(), open.deps), 'unchanged');
});

// ---- digest ----

function digestWorld({ sentToday = 0 } = {}) {
  const w = { sent: [], emailed: [], counted: 0 };
  w.deps = {
    log: () => {}, siteUrl: 'https://designlang.app', apiBase: 'https://api.designlang.app', hmacSecret: 's',
    waitingAlerts: async () => [
      { id: 1, user_id: 'u1', monitor_id: 'm1', severity: 'major', summary: { changes: [], score: 9 }, from_snapshot: 'a', to_snapshot: 'b' },
      { id: 2, user_id: 'u2', monitor_id: 'm2', severity: 'minor', summary: { changes: [], score: 6 }, from_snapshot: 'c', to_snapshot: 'd' },
      { id: 3, user_id: 'u1', monitor_id: 'm3', severity: 'minor', summary: { changes: [], score: 6 }, from_snapshot: 'e', to_snapshot: 'f' },
    ],
    monitorsById: async () => new Map([
      ['m1', { id: 'm1', url: 'https://one.com', notify_email: true }],
      ['m2', { id: 'm2', url: 'https://two.com', notify_email: true }],
      ['m3', { id: 'm3', url: 'https://three.com', notify_email: false }],
    ]),
    emailsByUser: async () => new Map([['u1', 'one@x.co'], ['u2', 'two@x.co']]),
    emailsSentToday: async () => sentToday,
    sendEmail: async (m) => { w.sent.push(m); return { sent: true }; },
    countEmail: async () => { w.counted++; },
    markEmailed: async (ids) => { w.emailed.push(...ids); },
  };
  return w;
}

test('the digest sends one email per user and marks every alert handled', async () => {
  const w = digestWorld();
  const r = await sendDigest(w.deps);
  assert.deepEqual(r, { sent: 2, skipped: 1, deferred: 0 });
  assert.deepEqual(w.sent.map((m) => m.to).sort(), ['one@x.co', 'two@x.co']);
  assert.deepEqual([...w.emailed].sort(), [1, 2, 3]);
  assert.equal(w.counted, 2);
  assert.ok(w.sent[0].headers['List-Unsubscribe']);
});

test('the digest stops at the daily limit and leaves alerts waiting', async () => {
  const w = digestWorld({ sentToday: 89 });
  const r = await sendDigest(w.deps);
  assert.equal(r.sent, 1);
  assert.equal(r.deferred, 1);
  assert.equal(w.emailed.length, 2, 'the sent alert and the opted-out one');
});

test('a Resend failure leaves the alerts waiting for tomorrow', async () => {
  const w = digestWorld();
  w.deps.sendEmail = async () => ({ sent: false, error: 'resend 500' });
  const r = await sendDigest(w.deps);
  assert.equal(r.sent, 0);
  assert.equal(r.deferred, 3 - 1);
  assert.deepEqual(w.emailed, [3], 'only the opted-out alert is marked');
});

// ---- daily run, resume, size ----

function stateWorld() {
  const store = new Map();
  return { store, getState: async (k) => store.get(k) || null, setState: async (k, v) => { store.set(k, v); }, log: () => {} };
}

test('the daily run happens once per UTC day, after its hour', async () => {
  const s = stateWorld();
  const calls = [];
  const deps = { ...s, waitingAlerts: async () => [], sweep: async () => { calls.push('sweep'); }, pruneChecks: async () => { calls.push('prune'); },
    dbSizeBytes: async () => 1, sendEmail: async () => ({ sent: true }) };
  assert.equal(await runDaily(deps, { now: new Date('2026-12-01T07:00:00Z'), hourUtc: 8 }), null);
  assert.ok(await runDaily(deps, { now: new Date('2026-12-01T08:05:00Z'), hourUtc: 8 }));
  assert.equal(await runDaily(deps, { now: new Date('2026-12-01T20:00:00Z'), hourUtc: 8 }), null);
  assert.deepEqual(calls, ['sweep', 'prune']);
  assert.ok(await runDaily(deps, { now: new Date('2026-12-02T08:05:00Z'), hourUtc: 8 }));
});

test('one failing daily job does not stop the others', async () => {
  const s = stateWorld();
  const deps = { ...s, waitingAlerts: async () => { throw new Error('db'); }, sweep: async () => 'ok', pruneChecks: async () => 3,
    dbSizeBytes: async () => 1, sendEmail: async () => ({}) };
  const r = await runDaily(deps, { now: new Date('2026-12-01T09:00:00Z'), hourUtc: 8 });
  assert.equal(r.digest.error, 'db');
  assert.equal(r.sweep, 'ok');
  assert.equal(r.prune, 3);
});

test('quota monitors resume once per month, through the plan check', async () => {
  const s = stateWorld();
  const resumed = [];
  const deps = { ...s, quotaMonitors: async () => [{ id: 'a', user_id: 'u1' }, { id: 'b', user_id: 'u2' }],
    resumeMonitor: async (u, id) => { if (u === 'u2') return false; resumed.push(id); return true; } };
  assert.equal(await resumeQuotaMonitors(deps, { now: new Date('2026-12-01T00:10:00Z') }), 1);
  assert.deepEqual(resumed, ['a']);
  assert.equal(await resumeQuotaMonitors(deps, { now: new Date('2026-12-20T00:10:00Z') }), 0);
  assert.equal(await resumeQuotaMonitors(deps, { now: new Date('2027-01-01T00:10:00Z') }), 1);
});

test('the owner is warned once a week when the database passes 350 MB', async () => {
  const s = stateWorld();
  const sent = [];
  const deps = { ...s, ownerEmail: 'me@x.co', dbSizeBytes: async () => DB_WARN_BYTES + 1, sendEmail: async (m) => { sent.push(m); return { sent: true }; } };
  assert.equal((await checkDbSize(deps, { now: new Date('2026-12-01T09:00:00Z') })).warned, true);
  assert.equal((await checkDbSize(deps, { now: new Date('2026-12-02T09:00:00Z') })).warned, false);
  assert.equal((await checkDbSize(deps, { now: new Date('2026-12-09T09:00:00Z') })).warned, true);
  assert.equal(sent.length, 2);
  assert.match(sent[0].subject, /MB of 500 MB/);
  const small = { ...s, ownerEmail: 'me@x.co', dbSizeBytes: async () => 1000, sendEmail: async () => { throw new Error('no'); } };
  assert.equal((await checkDbSize(small)).warned, false);
});

// ---- backup freshness ----

test('a stale backup warns the owner once; a fresh one or no backup service does not', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'designlang-bk-'));
  try {
    const s = stateWorld();
    const sent = [];
    const deps = { ...s, dataDir: dir, ownerEmail: 'me@x.co', sendEmail: async (m) => { sent.push(m); return { sent: true }; } };
    const now = new Date('2026-12-05T12:00:00Z');
    assert.deepEqual(await checkBackups(deps, { now }), { checked: false }, 'no backup service');

    await mkdir(join(dir, 'backups'), { recursive: true });
    await writeFile(join(dir, 'backups', '.enabled'), '');
    assert.equal((await checkBackups(deps, { now })).warned, true, 'enabled but never succeeded');

    await writeFile(join(dir, 'backups', '.last-success'), '2026-12-05T03:00:05Z\n');
    assert.deepEqual(await checkBackups(deps, { now }), { checked: true, stale: false });

    await writeFile(join(dir, 'backups', '.last-success'), '2026-12-02T03:00:05Z\n');
    assert.equal((await checkBackups(deps, { now })).warned, false, 'already warned this week');
    assert.equal((await checkBackups(deps, { now: new Date('2026-12-13T12:00:00Z') })).warned, true);
    assert.equal(sent.length, 2);
    assert.match(sent[0].subject, /backup/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// ---- sweeper ----

test('the sweeper removes orphaned vault folders, expired screenshots and stale cache files', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'designlang-sweep-'));
  try {
    const alive = '11111111-1111-1111-1111-111111111111';
    const orphan = '22222222-2222-2222-2222-222222222222';
    const fresh = '33333333-3333-3333-3333-333333333333';
    const expired = alive;
    for (const id of [alive, orphan, fresh]) {
      await mkdir(join(dir, 'vault', id), { recursive: true });
      await writeFile(join(dir, 'vault', id, 'shot.webp'), 'x');
    }
    const longAgo = new Date(Date.now() - 3 * 3600 * 1000);
    await utimes(join(dir, 'vault', alive), longAgo, longAgo);
    await utimes(join(dir, 'vault', orphan), longAgo, longAgo);
    // `fresh` is new and has no snapshot row yet: a save in progress must survive.
    await mkdir(join(dir, 'extract-cache'), { recursive: true });
    await writeFile(join(dir, 'extract-cache', 'old.json'), '{}');
    await writeFile(join(dir, 'extract-cache', 'new.json'), '{}');
    const old = new Date(Date.now() - 30 * 3600 * 1000);
    await utimes(join(dir, 'extract-cache', 'old.json'), old, old);

    const marked = [];
    const out = await sweep({
      dataDir: dir,
      db: {
        existingSnapshotIds: async (ids) => ids.filter((i) => i === alive),
        expiredScreenshotIds: async () => [expired],
        markNoScreenshot: async (ids) => { marked.push(...ids); },
      },
    });
    assert.deepEqual(out, { orphans: 1, expired: 1, cache: 1, deepVideos: 0, deepFolders: 0, robustnessRuns: 0, assetPacks: 0 });
    assert.deepEqual((await readdir(join(dir, 'vault'))).sort(), [alive, fresh].sort());
    assert.deepEqual(await readdir(join(dir, 'vault', alive)), [], 'screenshot gone, folder kept');
    assert.deepEqual(await readdir(join(dir, 'extract-cache')), ['new.json']);
    assert.deepEqual(marked, [expired]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
