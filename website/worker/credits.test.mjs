import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creditLevel, previousMonth, sendCreditAlerts, sendUsageSummaries } from './credits.mjs';
import { runDaily } from './daily.mjs';

const NOW = new Date('2026-12-01T09:00:00Z');

function world(over = {}) {
  const w = { sent: [], counted: 0, state: {}, logs: [] };
  w.deps = {
    siteUrl: 'https://designlang.app',
    log: (...a) => w.logs.push(a.join(' ')),
    getState: async (k) => w.state[k] || null,
    setState: async (k, v) => { w.state[k] = v; },
    emailsSentToday: async () => 0,
    countEmail: async () => { w.counted++; },
    creditRows: async () => [
      { user_id: 'low', credits_used: 50, credits_limit: 200, resets_at: '2026-12-01T00:00:00Z' },
      { user_id: 'warn', credits_used: 160, credits_limit: 200, resets_at: '2026-12-01T00:00:00Z' },
      { user_id: 'out', credits_used: 200, credits_limit: 200, resets_at: '2026-12-01T00:00:00Z' },
    ],
    sendAccountEmail: async (m) => {
      const msg = m.render({ siteUrl: 'https://designlang.app', unsubscribeUrl: 'https://api.designlang.app/u' });
      w.sent.push({ userId: m.userId, kind: m.kind, period: m.period, msg });
      return { sent: true };
    },
    ...over,
  };
  return w;
}

test('credit levels: below 80, at 80, at 100, no limit', () => {
  assert.equal(creditLevel(159, 200), 0);
  assert.equal(creditLevel(160, 200), 80);
  assert.equal(creditLevel(199, 200), 80);
  assert.equal(creditLevel(200, 200), 100);
  assert.equal(creditLevel(250, 200), 100);
  assert.equal(creditLevel(5, 0), 0);
});

test('80% and 100% emails go to the right users, once per month', async () => {
  const w = world();
  const out = await sendCreditAlerts(w.deps, { now: NOW });
  assert.deepEqual(out, { checked: 3, sent80: 1, sent100: 1, skipped: 0, overBudget: 0 });
  assert.deepEqual(w.sent.map((s) => [s.userId, s.kind, s.period]), [['warn', 'credits_80', '2026-12'], ['out', 'credits_100', '2026-12']]);
  assert.match(w.sent[0].msg.subject, /80%/);
  assert.match(w.sent[0].msg.html, /Unsubscribe/);
  assert.doesNotMatch(w.sent[1].msg.html, /Unsubscribe/, 'out of credits is a service notice');
  assert.equal(w.counted, 2);
});

test('an already-emailed user is skipped, and the daily budget is respected', async () => {
  const dup = world({ sendAccountEmail: async () => ({ sent: false, skipped: 'already_sent' }) });
  assert.equal((await sendCreditAlerts(dup.deps, { now: NOW })).skipped, 2);
  const tight = world({ emailsSentToday: async () => 89 });
  const out = await sendCreditAlerts(tight.deps, { now: NOW });
  assert.equal(out.sent80 + out.sent100, 1);
  assert.equal(out.overBudget, 1);
});

test('jobs are skipped when the deps do not have them', async () => {
  assert.equal(await sendCreditAlerts({}, { now: NOW }), null);
  assert.equal(await sendUsageSummaries({}, { now: NOW }), null);
});

test('previousMonth is last calendar month in UTC', () => {
  const m = previousMonth(new Date('2026-01-01T08:00:00Z'));
  assert.equal(m.key, '2025-12');
  assert.equal(m.label, 'December 2025');
  assert.equal(m.end.toISOString(), '2026-01-01T00:00:00.000Z');
});

test('the usage summary goes out once for last month, with the breakdown', async () => {
  const w = world({
    monthlyUsage: async () => [
      { user_id: 'warn', tool: 'extract', source: 'web', runs: 10, units: 10 },
      { user_id: 'warn', tool: 'extract', source: 'monitor', runs: 30, units: 30 },
      { user_id: 'warn', tool: 'motion', source: 'web', runs: 2, units: 2 },
      { user_id: 'gone', tool: 'extract', source: 'web', runs: 4, units: 4 },
    ],
  });
  const out = await sendUsageSummaries(w.deps, { now: NOW });
  assert.deepEqual(out, { users: 1, sent: 1, skipped: 1, overBudget: 0, errors: 0 });
  assert.equal(w.sent[0].kind, 'usage_summary');
  assert.equal(w.sent[0].period, '2026-11');
  assert.match(w.sent[0].msg.subject, /November 2026/);
  assert.match(w.sent[0].msg.text, /Reading sites: 40/);
  assert.match(w.sent[0].msg.text, /Monitors: 30/);
  assert.equal(w.state.usage_summary.month, '2026-11');
  assert.equal(await sendUsageSummaries(w.deps, { now: new Date('2026-12-02T09:00:00Z') }), null, 'not again this month');
});

test('a failed send leaves the month open so the next day retries', async () => {
  const w = world({
    monthlyUsage: async () => [{ user_id: 'warn', tool: 'extract', source: 'web', runs: 1, units: 1 }],
    sendAccountEmail: async () => ({ sent: false, error: 'resend 500' }),
  });
  const out = await sendUsageSummaries(w.deps, { now: NOW });
  assert.equal(out.errors, 1);
  assert.equal(w.state.usage_summary, undefined);
});

test('runDaily runs both jobs and one failing job does not stop the day', async () => {
  const w = world({
    waitingAlerts: async () => [], sweep: async () => 'ok', pruneChecks: async () => 0, dbSizeBytes: async () => 1,
    sendEmail: async () => ({ sent: true }),
    creditRows: async () => { throw new Error('view down'); },
    monthlyUsage: async () => [],
  });
  const r = await runDaily(w.deps, { now: NOW, hourUtc: 8 });
  assert.equal(r.credits.error, 'view down');
  assert.equal(r.sweep, 'ok');
  assert.ok('usageSummary' in r);
});
