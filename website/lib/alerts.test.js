import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSummary, diffUrl, unsubscribeToken, verifyUnsubscribe, unsubscribeUrl,
  planDigest, unsubscribeHeaders, sendBudget, dailyJobDue, SUMMARY_MAX_CHANGES, DAILY_EMAIL_LIMIT,
} from './alerts.js';

const ch = (key, severity, extra = {}) => ({ key, category: 'colors', kind: 'changed', severity, from: 'a', to: 'b', ...extra });

test('the summary leads with the most severe changes and caps the list', () => {
  const changes = [ch('z.patch', 'patch'), ch('b.minor', 'minor'), ch('a.major', 'major'), ...Array.from({ length: 8 }, (_, i) => ch('m.' + i, 'minor'))];
  const s = buildSummary({ changes, score: 12.345, severity: 'major' }, 'https://www.stripe.com/x');
  assert.equal(s.changes[0].key, 'a.major');
  assert.equal(s.changes.length, SUMMARY_MAX_CHANGES);
  assert.equal(s.count, 11);
  assert.equal(s.score, 12.3);
  assert.equal(s.host, 'stripe.com');
  assert.match(s.headline, /, and 10 more changes$/);
});

test('a single change reads as a sentence', () => {
  const s = buildSummary({ changes: [ch('colors.role.primary', 'major', { from: '#533afd', to: '#0a7c5c', deltaE: 32 })], score: 9, severity: 'major' }, 'https://a.com');
  assert.equal(s.headline, 'Primary colour changed (#533afd → #0a7c5c, ΔE 32)');
  assert.equal(s.changes[0].label, 'Primary colour');
});

// The controlled rebrand of a local stripe.com copy (brand violet -> green,
// h1 48px -> 72px) as the diff engine reported it.
test('a rebrand headline names the change, never an engine key', () => {
  const changes = [
    { key: 'colors.role.primary', category: 'colors', kind: 'changed', severity: 'major', from: '#533afd', to: '#0a7c5c', deltaE: 32 },
    { key: 'type.size.h1', category: 'type', kind: 'changed', severity: 'minor', from: 48, to: 72 },
  ];
  const s = buildSummary({ changes, score: 4.1, severity: 'major' }, 'https://stripe.com');
  assert.equal(s.headline, 'Primary colour changed (#533afd → #0a7c5c, ΔE 32), and 1 more change');
  assert.deepEqual(s.changes.map((c) => c.label), ['Primary colour', 'H1 size']);
  assert.equal(s.changes[1].sentence, 'H1 size 48px → 72px');
  for (const c of s.changes) assert.doesNotMatch(c.label, /\./);
});

test('the diff link points at the compare view on the site', () => {
  assert.equal(diffUrl('https://designlang.app/', 'p1', 'a1', 'b 2'), 'https://designlang.app/projects/diff?id=p1&a=a1&b=b%202');
});

test('unsubscribe tokens verify only for the right monitor and secret', () => {
  const t = unsubscribeToken('mon-1', 'secret');
  assert.equal(verifyUnsubscribe('mon-1', t, 'secret'), true);
  assert.equal(verifyUnsubscribe('mon-2', t, 'secret'), false);
  assert.equal(verifyUnsubscribe('mon-1', t, 'other'), false);
  assert.equal(verifyUnsubscribe('mon-1', t + 'x', 'secret'), false);
  assert.equal(verifyUnsubscribe('mon-1', '', 'secret'), false);
  assert.equal(verifyUnsubscribe('mon-1', t, ''), false);
  assert.throws(() => unsubscribeToken('mon-1', ''), /WORKER_HMAC_SECRET/);
  assert.match(unsubscribeUrl('https://api.designlang.app/', 'mon-1', 'secret'), /^https:\/\/api\.designlang\.app\/api\/alerts\/unsubscribe\?m=mon-1&t=/);
});

const alertRow = (id, user, monitor, extra = {}) => ({
  id, user_id: user, monitor_id: monitor, severity: 'major', summary: { changes: [] },
  from_snapshot: 's' + id, to_snapshot: 't' + id, ...extra,
});

test('the digest sends one email per user and skips opted-out monitors', () => {
  const monitors = new Map([
    ['m1', { id: 'm1', url: 'https://a.com', notify_email: true }],
    ['m2', { id: 'm2', project_id: 'p2', url: 'https://b.com', notify_email: true }],
    ['m3', { id: 'm3', url: 'https://c.com', notify_email: false }],
    ['m4', { id: 'm4', url: 'https://d.com', notify_email: true }],
  ]);
  const emails = new Map([['u1', 'one@x.co'], ['u2', 'two@x.co']]);
  const { sends, skip } = planDigest({
    alerts: [alertRow(1, 'u1', 'm1'), alertRow(2, 'u1', 'm2'), alertRow(3, 'u1', 'm3'), alertRow(4, 'u2', 'm4'), alertRow(5, 'u9', 'm4')],
    monitors, emails, siteUrl: 'https://designlang.app', apiBase: 'https://api.designlang.app', secret: 's',
  });
  assert.equal(sends.length, 2);
  const u1 = sends.find((s) => s.userId === 'u1');
  assert.deepEqual([...u1.alertIds].sort(), [1, 2]);
  assert.equal(u1.items[0].alert.id, 2, 'newest first');
  assert.equal(u1.items[0].diffUrl, 'https://designlang.app/projects/diff?id=p2&a=s2&b=t2');
  assert.deepEqual([...skip].sort(), [3, 5]);
});

test('List-Unsubscribe is set only when the email is about one monitor', () => {
  const one = [{ unsubscribeUrl: 'https://u' }];
  assert.equal(unsubscribeHeaders(one)['List-Unsubscribe'], '<https://u>');
  assert.equal(unsubscribeHeaders(one)['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  assert.equal(unsubscribeHeaders([...one, ...one]), undefined);
});

test('the daily send budget stays under the Resend free limit', () => {
  assert.equal(sendBudget(0), DAILY_EMAIL_LIMIT);
  assert.equal(sendBudget(DAILY_EMAIL_LIMIT + 5), 0);
  assert.ok(DAILY_EMAIL_LIMIT < 100);
});

test('the daily job runs once per UTC day after its hour', () => {
  const at = (iso) => new Date(iso);
  assert.equal(dailyJobDue(null, at('2026-12-01T07:59:00Z'), 8), false);
  assert.equal(dailyJobDue(null, at('2026-12-01T08:00:00Z'), 8), true);
  assert.equal(dailyJobDue('2026-12-01', at('2026-12-01T20:00:00Z'), 8), false);
  assert.equal(dailyJobDue('2026-12-01', at('2026-12-02T08:30:00Z'), 8), true);
});
