import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoWeekKey, weeklyJobDue, sparkline, trendOf, buildWeeklyReport } from './integrations/weekly.js';
import { renderWeeklyEmail } from './integrations/weekly-email.js';

test('isoWeekKey follows ISO 8601 weeks across a year boundary', () => {
  assert.equal(isoWeekKey(new Date('2026-11-02T08:00:00Z')), '2026-W45');
  assert.equal(isoWeekKey(new Date('2026-11-08T23:59:00Z')), '2026-W45');
  assert.equal(isoWeekKey(new Date('2026-11-09T00:00:00Z')), '2026-W46');
  assert.equal(isoWeekKey(new Date('2027-01-01T12:00:00Z')), '2026-W53');
  assert.equal(isoWeekKey(new Date('2027-01-04T12:00:00Z')), '2027-W01');
});

test('the weekly job fires once a week, from Monday 08:00 UTC, and catches up later in the week', () => {
  const mon7 = new Date('2026-11-02T07:00:00Z');
  const mon9 = new Date('2026-11-02T09:00:00Z');
  const wed = new Date('2026-11-04T09:00:00Z');
  assert.equal(weeklyJobDue(undefined, mon7), false);
  assert.equal(weeklyJobDue(undefined, mon9), true);
  assert.equal(weeklyJobDue('2026-W45', mon9), false);
  assert.equal(weeklyJobDue('2026-W44', wed), true, 'a worker that was down on Monday still sends');
  assert.equal(weeklyJobDue('2026-W45', wed), false);
});

test('sparkline scales to the biggest score and handles empty or flat input', () => {
  assert.equal(sparkline([]), '');
  assert.equal(sparkline([0, 0, 0]), '▁▁▁');
  assert.equal(sparkline([0, 5, 10]), '▁▅█');
  assert.equal(sparkline(Array.from({ length: 30 }, (_, i) => i)).length, 12);
});

test('trendOf compares the first and last score', () => {
  assert.deepEqual(trendOf([2]), { key: 'flat', label: 'steady' });
  assert.deepEqual(trendOf([1, 1.4]), { key: 'flat', label: 'steady' });
  assert.deepEqual(trendOf([1, 5.5]), { key: 'up', label: 'up 4.5' });
  assert.deepEqual(trendOf([9, 3]), { key: 'down', label: 'down 6.0' });
});

const NOW = new Date('2026-11-09T08:30:00Z');
const rows = [
  { monitor_id: 'm2', project_id: 'p2', url: 'https://quiet.example/', status: 'active', scores: [0, 0, 0], checks: 3, failed: 0, alerts: [] },
  {
    monitor_id: 'm1', project_id: 'p1', url: 'https://www.stripe.com/', status: 'active', scores: [0, 0, 12.5], checks: 3, failed: 0,
    alerts: [
      { id: 9, severity: 'major', from_snapshot: 's2', to_snapshot: 's3', summary: { count: 2, changes: [{ key: 'colors.role.primary', kind: 'changed', from: '#111111', to: '#222222', severity: 'major' }] } },
      { id: 4, severity: 'minor', from_snapshot: 's1', to_snapshot: 's2', summary: { count: 1, changes: [{ key: 'font.body', kind: 'changed', from: 'A', to: 'B', severity: 'minor' }] } },
    ],
  },
];

test('the report puts changed sites first and spans the whole week in the diff link', () => {
  const r = buildWeeklyReport({ rows, now: NOW, siteUrl: 'https://designlang.app' });
  assert.equal(r.weekLabel, 'Nov 2 to Nov 9');
  assert.deepEqual(r.sites.map((s) => s.host), ['stripe.com', 'quiet.example']);
  assert.equal(r.totals.changes, 3);
  assert.equal(r.totals.sitesChanged, 1);
  const [s] = r.sites;
  assert.equal(s.latest, 12.5);
  assert.equal(s.trend, 'up');
  assert.equal(s.topChanges.length, 2);
  assert.match(s.diffUrl, /id=p1&a=s1&b=s3/, 'oldest from-snapshot to newest to-snapshot');
  assert.equal(r.sites[1].diffUrl, null);
});

test('the weekly email names every site, shows the trend and escapes site text', () => {
  const evil = structuredClone(rows);
  evil[0].url = 'https://x.example/';
  evil[1].alerts[0].summary.changes[0].to = '<script>alert(1)</script>';
  const r = buildWeeklyReport({ rows: evil, now: NOW, siteUrl: 'https://designlang.app' });
  const mail = renderWeeklyEmail({ report: r, siteUrl: 'https://designlang.app' });
  assert.match(mail.subject, /3 changes/);
  assert.match(mail.html, /x\.example/);
  assert.match(mail.html, /▁▁█/);
  assert.ok(!mail.html.includes('<script>alert'));
  assert.match(mail.text, /Weekly design report, Nov 2 to Nov 9/);
  const quiet = renderWeeklyEmail({ report: buildWeeklyReport({ rows: [rows[0]], now: NOW }) });
  assert.match(quiet.subject, /all quiet/);
});
