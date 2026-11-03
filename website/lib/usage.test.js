import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lastDays, buildUsage, barGeometry, ringDash, limitRows } from './usage.js';

const NOW = new Date('2026-11-12T15:00:00Z');

test('lastDays ends today (UTC) and is oldest first', () => {
  const d = lastDays(NOW, 5);
  assert.deepEqual(d, ['2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12']);
  assert.equal(lastDays(NOW).length, 30);
});

const ROWS = [
  { day: '2026-11-12', tool: 'extract', source: 'web', runs: 3, units: 3 },
  { day: '2026-11-12', tool: 'extract', source: 'monitor', runs: 5, units: 5 },
  { day: '2026-11-10', tool: 'motion', source: 'web', runs: 1, units: 2 },
  { day: '2026-09-01', tool: 'studio', source: 'web', runs: 9, units: 9 },
];

test('usage is zero-filled by day and grouped by feature and source, outside the window ignored', () => {
  const u = buildUsage({ rows: ROWS, credits: { credits_used: 10, credits_limit: 200, monthly: true, resets_at: '2026-12-01T00:00:00Z' }, now: NOW });
  assert.equal(u.series.length, 30);
  assert.equal(u.series.at(-1).units, 8);
  assert.equal(u.series.at(-3).units, 2);
  assert.equal(u.total, 10);
  assert.deepEqual(u.busiest, { date: '2026-11-12', units: 8 });
  assert.deepEqual(u.byTool.map((t) => [t.key, t.label, t.units]), [['extract', 'Reading sites', 8], ['motion', 'Motion reads', 2]]);
  assert.equal(u.bySource.find((s) => s.key === 'monitor').units, 5);
  assert.equal(u.empty, false);
  assert.deepEqual(u.ring, { used: 10, limit: 200, left: 190, pct: 5, monthly: true, resetsAt: '2026-12-01T00:00:00Z', level: 'ok' });
});

test('ring levels and the empty state', () => {
  assert.equal(buildUsage({ credits: { credits_used: 160, credits_limit: 200 }, now: NOW }).ring.level, 'high');
  assert.equal(buildUsage({ credits: { credits_used: 200, credits_limit: 200 }, now: NOW }).ring.level, 'out');
  const none = buildUsage({ now: NOW });
  assert.equal(none.empty, true);
  assert.equal(none.ring.pct, 0);
  assert.equal(none.ring.level, 'ok');
});

test('bar geometry scales to the busiest day and keeps small days visible', () => {
  const g = barGeometry([{ date: 'a', units: 0 }, { date: 'b', units: 1 }, { date: 'c', units: 100 }], { width: 100, height: 100, gap: 0 });
  assert.equal(g.max, 100);
  assert.equal(g.bars[0].h, 0);
  assert.equal(g.bars[1].h, 3);
  assert.equal(g.bars[2].h, 100);
  assert.equal(g.bars[2].y, 0);
  assert.deepEqual(g.ticks, [0, 50, 100]);
  assert.equal(barGeometry([]).bars.length, 0);
});

test('ring dash fills proportionally and clamps', () => {
  const [a, b] = ringDash(50, 10);
  assert.equal(+(a + b).toFixed(1), +(2 * Math.PI * 10).toFixed(1));
  assert.equal(a, b);
  assert.equal(ringDash(150, 10)[1], 0);
  assert.equal(ringDash(-5, 10)[0], 0);
});

test('limit rows flag full and locked limits', () => {
  const plan = { max_projects: 1, max_monitors: 0, max_snapshots_per_project: 5, screenshot_retention_days: 30 };
  const rows = limitRows({ plan, counts: { projects: 1, monitors: 0 }, credits: { monthly: false, credits_used: 1, credits_limit: 3 } });
  const by = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.equal(by.credits.label, 'Free runs');
  assert.equal(by.projects.full, true);
  assert.equal(by.monitors.locked, true);
  assert.equal(by.snapshots.used, null);
  assert.equal(by.snapshots.full, false);
  assert.deepEqual(limitRows({ plan: null }), []);
});
