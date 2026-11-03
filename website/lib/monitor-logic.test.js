import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  jitterMs, nextRunAfterSuccess, nextRunForConfirm, retryDelayHours, failureTransition,
  claimBudget, clampConcurrency, leaseExpiresAt, isDue, isConfirmRun, volatileKeys,
  shouldAlert, restrictDiff, decideCheck, robotsAllows, snapshotHash, botUserAgent, needsRebaseline,
  HOUR, MINUTE, JITTER_MAX_MS, LEASE_MS, CONFIRM_DELAY_MS,
  globMatches, ROBOTS_MAX_BYTES, ROBOTS_MAX_RULES, ROBOTS_MAX_PATTERN,
} from './monitor-logic.js';

const NOW = Date.parse('2026-12-01T10:00:00Z');
const mon = (over = {}) => ({
  id: '11111111-1111-1111-1111-111111111111', interval_hours: 24, status: 'active',
  min_severity: 'minor', pending: null, consecutive_failures: 0, failing_since: null,
  next_run_at: new Date(NOW).toISOString(), ...over,
});
const ch = (key, severity = 'minor') => ({ key, category: 'colors', kind: 'changed', severity, from: 'a', to: 'b' });
const diffOf = (keys, score = 8, severity) => ({ score, changes: keys.map((k) => ch(k, severity)) });

// ---- scheduling ----

test('jitter is stable per monitor, within 30 minutes, and spreads monitors out', () => {
  assert.equal(jitterMs('abc'), jitterMs('abc'));
  const all = Array.from({ length: 50 }, (_, i) => jitterMs('m' + i));
  assert.ok(all.every((j) => j >= 0 && j < JITTER_MAX_MS));
  assert.ok(new Set(all).size > 40);
});

test('next run is the interval plus the monitor jitter', () => {
  for (const h of [24, 72, 168]) {
    const m = mon({ interval_hours: h });
    assert.equal(nextRunAfterSuccess(m, NOW).getTime(), NOW + h * HOUR + jitterMs(m.id));
  }
});

test('the confirm re-run is scheduled 10 minutes out', () => {
  assert.equal(nextRunForConfirm(NOW).getTime() - NOW, 10 * MINUTE);
  assert.equal(CONFIRM_DELAY_MS, 10 * MINUTE);
});

test('retry backs off x1 then x2 and never beyond a week', () => {
  assert.equal(retryDelayHours(24, 1), 24);
  assert.equal(retryDelayHours(24, 2), 48);
  assert.equal(retryDelayHours(24, 5), 48);
  assert.equal(retryDelayHours(168, 2), 168);
});

test('three failures in a row make a monitor failing and email once', () => {
  let m = mon();
  let t = failureTransition(m, NOW);
  assert.equal(t.status, 'active');
  assert.equal(t.emailUser, false);
  m = { ...m, ...t, next_run_at: t.next_run_at };
  t = failureTransition(m, NOW + HOUR);
  assert.equal(t.status, 'active');
  m = { ...m, ...t };
  t = failureTransition(m, NOW + 2 * HOUR);
  assert.equal(t.consecutive_failures, 3);
  assert.equal(t.status, 'failing');
  assert.equal(t.emailUser, true);
  m = { ...m, ...t };
  t = failureTransition(m, NOW + 3 * HOUR);
  assert.equal(t.status, 'failing');
  assert.equal(t.emailUser, false, 'one email per streak');
});

test('a monitor failing for 14 days is paused', () => {
  const since = new Date(NOW - 14 * 24 * HOUR).toISOString();
  const t = failureTransition(mon({ status: 'failing', consecutive_failures: 9, failing_since: since }), NOW);
  assert.equal(t.status, 'paused');
  assert.equal(t.pausedForGood, true);
  const early = failureTransition(mon({ status: 'failing', consecutive_failures: 9, failing_since: new Date(NOW - 13 * 24 * HOUR).toISOString() }), NOW);
  assert.equal(early.status, 'failing');
});

// ---- claiming ----

test('claim budget never exceeds the free worker slots', () => {
  assert.equal(claimBudget({ running: 0, concurrency: 2 }), 2);
  assert.equal(claimBudget({ running: 1, concurrency: 2 }), 1);
  assert.equal(claimBudget({ running: 2, concurrency: 2 }), 0);
  assert.equal(claimBudget({ running: 3, concurrency: 2 }), 0);
  assert.equal(claimBudget({ running: 0, concurrency: 2, batch: 1 }), 1);
});

test('concurrency is clamped to 1 or 2', () => {
  assert.equal(clampConcurrency(undefined), 1);
  assert.equal(clampConcurrency('0'), 1);
  assert.equal(clampConcurrency('2'), 2);
  assert.equal(clampConcurrency('9'), 2);
  assert.equal(clampConcurrency('nope'), 1);
});

test('a lease lasts 30 minutes and a crashed claim becomes due again', () => {
  const lease = leaseExpiresAt(NOW);
  assert.equal(lease.getTime() - NOW, LEASE_MS);
  const claimed = mon({ next_run_at: lease.toISOString() });
  assert.equal(isDue(claimed, NOW + 29 * MINUTE), false);
  assert.equal(isDue(claimed, NOW + 31 * MINUTE), true);
});

test('only active and failing monitors are due', () => {
  assert.equal(isDue(mon({ status: 'active' }), NOW), true);
  assert.equal(isDue(mon({ status: 'failing' }), NOW), true);
  for (const status of ['paused', 'quota']) assert.equal(isDue(mon({ status }), NOW), false);
  assert.equal(isDue(mon({ next_run_at: new Date(NOW + 1000).toISOString() }), NOW), false);
});

test('a fresh pending candidate makes the next run a free confirm run', () => {
  assert.equal(isConfirmRun(mon(), NOW), false);
  const pending = { at: new Date(NOW - 10 * MINUTE).toISOString(), changes: ['a'] };
  assert.equal(isConfirmRun(mon({ pending }), NOW), true);
  const stale = { at: new Date(NOW - 3 * HOUR).toISOString(), changes: ['a'] };
  assert.equal(isConfirmRun(mon({ pending: stale }), NOW), false);
});

// ---- confirm logic ----

test('no changes and nothing pending is unchanged and stores nothing', () => {
  const d = decideCheck({ monitor: mon(), diff: diffOf([]), now: NOW });
  assert.equal(d.outcome, 'unchanged');
  assert.equal(d.store, false);
  assert.equal(d.alert, null);
});

test('across an engine calibration bump, differences re-baseline silently', () => {
  const d = decideCheck({ monitor: mon(), diff: diffOf(['colors.role.primary', 'font.body'], 30, 'major'), now: NOW, rebaseline: true });
  assert.equal(d.outcome, 'suppressed');
  assert.equal(d.store, true);
  assert.equal(d.alert, null);
  assert.equal(d.pending, null);
  assert.deepEqual(d.allKeys, []);   // engine differences stay out of volatile memory
  assert.match(d.note, /engine update/);
  // Nothing measured differently: an ordinary unchanged check.
  assert.equal(decideCheck({ monitor: mon(), diff: diffOf([]), now: NOW, rebaseline: true }).outcome, 'unchanged');
});

test('needsRebaseline compares calibrations, treating a missing one as 1', () => {
  assert.equal(needsRebaseline({ v: 1 }, { v: 1 }), false);
  assert.equal(needsRebaseline({ v: 1 }, { v: 1, calibration: 2 }), true);
  assert.equal(needsRebaseline({ calibration: 2 }, { calibration: 2 }), false);
  assert.equal(needsRebaseline(null, { calibration: 1 }), false);
});

test('first sighting of a change goes pending, with no alert and no snapshot', () => {
  const d = decideCheck({ monitor: mon(), diff: diffOf(['colors.role.primary', 'font.body']), now: NOW });
  assert.equal(d.outcome, 'pending');
  assert.equal(d.store, false);
  assert.equal(d.alert, null);
  assert.deepEqual(d.pending.changes, ['colors.role.primary', 'font.body']);
  assert.equal(d.pending.sightings, 1);
  assert.equal(d.nextRunAt.getTime() - NOW, 10 * MINUTE);
});

test('the second sighting narrows to the intersection and looks once more', () => {
  const pending = { at: new Date(NOW - 10 * MINUTE).toISOString(), changes: ['colors.role.primary', 'font.body'], sightings: 1 };
  const d = decideCheck({ monitor: mon({ pending }), diff: diffOf(['colors.role.primary', 'spacing.base'], 8, 'major'), now: NOW });
  assert.equal(d.outcome, 'pending');
  assert.equal(d.store, false);
  assert.equal(d.alert, null);
  assert.deepEqual(d.pending, { at: new Date(NOW).toISOString(), changes: ['colors.role.primary'], sightings: 2 });
  assert.equal(d.nextRunAt.getTime() - NOW, 10 * MINUTE);
  // A pending row written before sightings existed counts as one sighting.
  const old = decideCheck({ monitor: mon({ pending: { at: pending.at, changes: ['font.body'] } }), diff: diffOf(['font.body']), now: NOW });
  assert.equal(old.outcome, 'pending');
  assert.equal(old.pending.sightings, 2);
});

test('the third sighting keeps only the intersection and alerts on it', () => {
  const pending = { at: new Date(NOW - 10 * MINUTE).toISOString(), changes: ['colors.role.primary', 'font.body'], sightings: 2 };
  const diff = diffOf(['colors.role.primary', 'spacing.base'], 8, 'major');
  const d = decideCheck({ monitor: mon({ pending }), diff, now: NOW });
  assert.equal(d.outcome, 'changed');
  assert.equal(d.store, true);
  assert.equal(d.pending, null);
  assert.deepEqual(d.alert.changes.map((c) => c.key), ['colors.role.primary']);
  assert.equal(d.alert.severity, 'major');
});

test('an empty intersection suppresses the alert (A/B variant, one-off banner)', () => {
  const pending = { at: new Date(NOW - 10 * MINUTE).toISOString(), changes: ['colors.role.primary'] };
  const d = decideCheck({ monitor: mon({ pending }), diff: diffOf(['font.body']), now: NOW });
  assert.equal(d.outcome, 'suppressed');
  assert.equal(d.store, false);
  assert.equal(d.alert, null);
  assert.equal(d.pending, null);
});

test('a change that vanished by the confirm run is suppressed', () => {
  const pending = { at: new Date(NOW - 10 * MINUTE).toISOString(), changes: ['colors.role.primary'] };
  const d = decideCheck({ monitor: mon({ pending }), diff: diffOf([]), now: NOW });
  assert.equal(d.outcome, 'suppressed');
  assert.equal(d.pending, null);
});

test('a stale pending candidate is not confirmed against; it starts over', () => {
  const pending = { at: new Date(NOW - 5 * HOUR).toISOString(), changes: ['font.body'] };
  const d = decideCheck({ monitor: mon({ pending }), diff: diffOf(['font.body']), now: NOW });
  assert.equal(d.outcome, 'pending');
  assert.equal(d.pending.at, new Date(NOW).toISOString());
});

test('a confirmed change below the alert threshold moves the baseline without an alert', () => {
  const pending = { at: new Date(NOW - 10 * MINUTE).toISOString(), changes: ['radius.0'], sightings: 2 };
  const d = decideCheck({ monitor: mon({ pending }), diff: diffOf(['radius.0'], 2), now: NOW });
  assert.equal(d.outcome, 'changed');
  assert.equal(d.store, true);
  assert.equal(d.alert, null);
});

test('volatile keys (3 of the last 6 checks) never alert', () => {
  const recent = [
    { change_keys: ['colors.role.primary'] }, { change_keys: [] }, { change_keys: ['colors.role.primary'] },
    { change_keys: [] }, { change_keys: ['colors.role.primary'] }, { change_keys: [] },
  ];
  assert.deepEqual(volatileKeys(recent), ['colors.role.primary']);
  const d = decideCheck({ monitor: mon(), diff: diffOf(['colors.role.primary']), recentChecks: recent, now: NOW });
  assert.equal(d.outcome, 'suppressed');
  assert.match(d.note, /flapping/);
  assert.deepEqual(d.allKeys, ['colors.role.primary'], 'still recorded so the memory persists');
});

test('only the last 6 checks count towards volatility', () => {
  const old = Array.from({ length: 6 }, () => ({ change_keys: [] }));
  const recent = [{ change_keys: ['k'] }, { change_keys: ['k'] }, ...old, { change_keys: ['k'] }, { change_keys: ['k'] }];
  assert.deepEqual(volatileKeys(recent), []);
});

test('alert rule: any major, or drift of 5 or more; a major-only monitor ignores drift', () => {
  assert.equal(shouldAlert({ changes: [ch('a', 'major')], score: 1 }), true);
  assert.equal(shouldAlert({ changes: [ch('a', 'minor')], score: 5 }), true);
  assert.equal(shouldAlert({ changes: [ch('a', 'minor')], score: 4.9 }), false);
  assert.equal(shouldAlert({ changes: [ch('a', 'minor')], score: 40 }, 'major'), false);
  assert.equal(shouldAlert({ changes: [ch('a', 'major')], score: 1 }, 'major'), true);
});

test('restricting a diff scales the drift score by the share of changes kept', () => {
  const r = restrictDiff({ score: 10, changes: [ch('a'), ch('b'), ch('c'), ch('d')] }, ['a']);
  assert.equal(r.changes.length, 1);
  assert.equal(r.score, 2.5);
});

// ---- robots, hash, ua ----

test('robots.txt: the designlang group wins over *, longest match wins', () => {
  const txt = 'User-agent: *\nDisallow: /\n\nUser-agent: designlang\nDisallow: /private\nAllow: /private/open\n';
  assert.equal(robotsAllows(txt, '/'), true);
  assert.equal(robotsAllows(txt, '/private/x'), false);
  assert.equal(robotsAllows(txt, '/private/open/y'), true);
  assert.equal(robotsAllows('User-agent: *\nDisallow: /\n', '/'), false);
  assert.equal(robotsAllows('User-agent: designlang\nDisallow: /\n', '/pricing'), false);
  assert.equal(robotsAllows('User-agent: otherbot\nDisallow: /\n', '/'), true);
  assert.equal(robotsAllows('', '/'), true);
  assert.equal(robotsAllows('User-agent: *\nDisallow:\n', '/'), true);
  assert.equal(robotsAllows('User-agent: *\nDisallow: /*.pdf$\n', '/a/b.pdf'), false);
});

test('snapshot hash ignores capturedAt and key order', () => {
  assert.equal(snapshotHash({ a: 1, b: [1, 2], capturedAt: 'x' }), snapshotHash({ b: [1, 2], a: 1, capturedAt: 'y' }));
  assert.notEqual(snapshotHash({ a: 1 }), snapshotHash({ a: 2 }));
});

test('bot user agent names the version and the bot page', () => {
  assert.equal(botUserAgent('13.3.2'), 'designlang/13.3.2 (+https://designlang.app/bot)');
});

// ---- robots hardening ----

test('glob matching: prefix, * and trailing $', () => {
  assert.equal(globMatches('/a', '/abc'), true);
  assert.equal(globMatches('/a$', '/abc'), false);
  assert.equal(globMatches('/a$', '/a'), true);
  assert.equal(globMatches('/*.pdf$', '/x/y.pdf'), true);
  assert.equal(globMatches('/*.pdf$', '/x/y.pdf?q=1'), false);
  assert.equal(globMatches('/a*b*c', '/aXXbYYc/z'), true);
  assert.equal(globMatches('/a*b*c', '/aXXcYYb'), false);
  assert.equal(globMatches('/a*b$', '/ab'), true);
  assert.equal(globMatches('/ab*b$', '/ab'), false, 'pieces may not overlap');
  assert.equal(globMatches('/*', '/anything'), true);
  assert.equal(globMatches('/(x)[y]+.?^{z}', '/(x)[y]+.?^{z}'), true, 'regex characters are literal');
});

test('a ReDoS-shaped robots rule finishes fast', () => {
  const txt = `User-agent: *\nDisallow: /${'a*'.repeat(250)}b$\n`;
  const path = '/' + 'a'.repeat(2000);
  const t0 = process.hrtime.bigint();
  assert.equal(robotsAllows(txt, path), true);
  assert.ok(Number(process.hrtime.bigint() - t0) / 1e6 < 200);
});

test('robots.txt over 500 KiB is cut, so a late Disallow is ignored', () => {
  const pad = '# x\n'.repeat(Math.ceil(ROBOTS_MAX_BYTES / 4) + 10);
  assert.equal(robotsAllows(`User-agent: *\n${pad}Disallow: /\n`, '/'), true);
  assert.equal(robotsAllows(`User-agent: *\nDisallow: /\n${pad}`, '/'), false);
});

test('only the first rules count and over-long rules are ignored', () => {
  const filler = 'Allow: /ok\n'.repeat(ROBOTS_MAX_RULES);
  assert.equal(robotsAllows(`User-agent: *\n${filler}Disallow: /\n`, '/page'), true);
  const long = '/' + 'a'.repeat(ROBOTS_MAX_PATTERN);
  assert.equal(robotsAllows(`User-agent: *\nDisallow: ${long}\n`, long), true);
});
