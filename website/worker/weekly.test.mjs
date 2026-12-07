import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runWeekly } from './weekly.mjs';
import { runDaily } from './daily.mjs';
import { runCheck } from './check.mjs';
import { snapshotHash } from '../lib/monitor-logic.js';

const MON_9AM = new Date('2026-11-09T09:00:00Z');
const ROWS = [{
  monitor_id: 'm1', project_id: 'p1', url: 'https://stripe.com/', status: 'active', scores: [0, 4], checks: 2, failed: 0,
  alerts: [{ id: 1, severity: 'minor', from_snapshot: 'a', to_snapshot: 'b', summary: { count: 1, changes: [{ key: 'font.body', kind: 'changed', from: 'A', to: 'B', severity: 'minor' }] } }],
}];

function deps(over = {}) {
  const w = { emails: [], slack: [], state: {}, counted: 0, logs: [] };
  w.deps = {
    siteUrl: 'https://designlang.app',
    log: (...a) => w.logs.push(a.join(' ')),
    getState: async (k) => w.state[k] || null,
    setState: async (k, v) => { w.state[k] = v; },
    emailsSentToday: async () => 0,
    countEmail: async () => { w.counted++; },
    sendEmail: async (m) => { w.emails.push(m); return { sent: true }; },
    notifySlack: async (u, kind, msg) => { w.slack.push([u, kind, msg]); return { ok: true }; },
    weeklyUsers: async () => [
      { userId: 'u1', email: 'a@x.example', slack: true },
      { userId: 'u2', email: null, slack: true },
      { userId: 'u3', email: 'c@x.example', slack: false },
    ],
    weeklyData: async (u) => (u === 'u3' ? [] : ROWS),
    ...over,
  };
  return w;
}

test('the weekly job sends one email and one Slack message per user, once per week', async () => {
  const w = deps();
  const out = await runWeekly(w.deps, { now: MON_9AM });
  assert.deepEqual(out, { users: 2, emails: 1, slack: 2, skipped: 1, overBudget: 0 });
  assert.equal(w.emails.length, 1);
  assert.equal(w.emails[0].to, 'a@x.example');
  assert.deepEqual(w.slack.map((s) => s[0]), ['u1', 'u2']);
  assert.equal(w.slack[0][1], 'weekly');
  assert.ok(w.slack[0][2].blocks.length > 2);
  assert.equal(w.counted, 1);
  assert.equal(w.state.weekly.week, '2026-W46');
  assert.equal(await runWeekly(w.deps, { now: new Date('2026-11-09T10:00:00Z') }), null, 'already sent this week');
});

test('it waits for Monday 08:00 UTC and skips a deps object without the weekly pieces', async () => {
  const w = deps();
  assert.equal(await runWeekly(w.deps, { now: new Date('2026-11-09T07:00:00Z') }), null);
  assert.equal(await runWeekly({ ...w.deps, weeklyUsers: undefined }, { now: MON_9AM }), null);
});

test('one failing user does not stop the others, and the email budget is respected', async () => {
  const w = deps({ weeklyData: async (u) => { if (u === 'u1') throw new Error('db down'); return ROWS; }, emailsSentToday: async () => 90 });
  const out = await runWeekly(w.deps, { now: MON_9AM });
  assert.equal(out.emails, 0);
  assert.equal(out.overBudget, 1);
  assert.ok(w.logs.some((l) => /failed for a user/.test(l)));
  assert.equal(w.slack.length, 1, 'u2 still gets Slack');
});

test('runDaily runs the weekly step on Monday', async () => {
  const w = deps();
  const full = {
    ...w.deps,
    waitingAlerts: async () => [], sweep: async () => ({}), pruneChecks: async () => 0,
    dbSizeBytes: async () => 0, ownerEmail: '',
  };
  const res = await runDaily(full, { now: MON_9AM, hourUtc: 8 });
  assert.equal(res.weekly.emails, 1);
});

// ---- the alert hook in check.mjs ----

test('a confirmed change is sent to Slack as a Block Kit message, and a missing notifySlack changes nothing', async () => {
  const sent = [];
  const NOW = Date.parse('2026-12-01T10:00:00Z');
  const base = {
    now: () => NOW, log: () => {}, siteUrl: 'https://designlang.app',
    assertPublicUrl: async () => ({ ok: true }), fetchRobots: async () => null,
    claimCredits: async () => ({ billed: 'paid', run_id: 1 }), releaseCredits: async () => {},
    extract: async () => ({ design: { roles: { primary: '#222222' } }, shot: null }),
    toSnapshot: (d) => ({ v: 1, capturedAt: 'x', ...d }),
    diffSnapshots: () => ({ score: 20, severity: 'major', changes: [{ key: 'colors.role.primary', category: 'colors', kind: 'changed', severity: 'major', from: '#111111', to: '#222222' }], suppressed: [] }),
    loadSnapshot: async () => ({ id: 'snap-0', data: { roles: { primary: '#111111' } }, content_hash: snapshotHash({ v: 1, roles: { primary: '#111111' } }) }),
    recentChecks: async () => [],
    saveSnapshot: async () => 'snap-1', writeShot: async () => {},
    insertCheck: async () => {}, insertAlert: async () => {}, updateMonitor: async () => {}, notify: async () => {},
  };
  const confirming = {
    id: 'mon-1', user_id: 'u1', project_id: 'p1', url: 'https://example.com/', interval_hours: 24, status: 'active',
    min_severity: 'minor', notify_email: true, last_snapshot_id: 'snap-0', consecutive_failures: 0, failing_since: null,
    pending: { at: new Date(NOW - 11 * 60_000).toISOString(), changes: ['colors.role.primary'], sightings: 2 },
  };
  await runCheck(confirming, { ...base, notifySlack: async (u, kind, msg) => { sent.push([u, kind, msg]); return { ok: true }; } });
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], 'u1');
  assert.equal(sent[0][1], 'alert');
  assert.match(JSON.stringify(sent[0][2]), /`#222222`/);
  assert.match(JSON.stringify(sent[0][2]), /id=p1&a=snap-0&b=snap-1/);
  assert.equal(await runCheck(confirming, base), 'changed');
});
