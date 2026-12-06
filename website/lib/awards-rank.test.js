import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rank, standing, craftAward, craftAwards, improvement, mostImproved, periodOf, periodAwards } from './awards/rank.js';
import { CRAFT_IDS } from './awards/score.js';
import { loadAwards, asOf } from './awards/data.js';

const site = (host, overall, over = {}) => ({
  host, kind: over.kind || 'saas', league: over.league || 'small', readAt: over.readAt || '2026-06-25',
  history: over.history || [{ readAt: over.readAt || '2026-06-25', methodVersion: '1.0', overall }],
  result: {
    overall,
    crafts: Object.fromEntries(CRAFT_IDS.map((id) => [id, { id, score: over[id] ?? 80, ...(id === 'accessibility' && over.depth ? { depth: over.depth } : {}) }])),
  },
});

test('ties share a rank and the next rank skips', () => {
  const rows = rank([site('a.com', 90), site('b.com', 85), site('c.com', 85), site('d.com', 70)]);
  assert.deepEqual(rows.map((r) => [r.site.host, r.rank, r.tied]), [['a.com', 1, false], ['b.com', 2, true], ['c.com', 2, true], ['d.com', 4, false]]);
  assert.ok(rows.every((r) => r.of === 4));
});

test('filters: kind, league and craft', () => {
  const sites = [site('a.com', 90, { kind: 'shop', type: 60 }), site('b.com', 80, { kind: 'shop', league: 'large', type: 95 }), site('c.com', 99, { kind: 'docs' })];
  assert.deepEqual(rank(sites, { kind: 'shop' }).map((r) => r.site.host), ['a.com', 'b.com']);
  assert.deepEqual(rank(sites, { kind: 'shop', league: 'large' }).map((r) => r.site.host), ['b.com']);
  assert.deepEqual(rank(sites, { kind: 'shop', craft: 'type' }).map((r) => [r.site.host, r.value]), [['b.com', 95], ['a.com', 60]]);
  assert.deepEqual(rank(sites, { kind: 'restaurant' }), []);
});

test('a site with an unmeasured craft is left out of that craft only', () => {
  const still = site('still.com', 88);
  still.result.crafts.motion.score = null;
  const sites = [still, site('a.com', 70)];
  assert.deepEqual(rank(sites, { craft: 'motion' }).map((r) => r.site.host), ['a.com']);
  assert.equal(rank(sites).length, 2);
});

test('standing: overall, in kind, in league and per craft', () => {
  const sites = [site('a.com', 90, { kind: 'shop' }), site('b.com', 80, { kind: 'docs', league: 'large', colour: 99 }), site('c.com', 70, { kind: 'docs' })];
  const s = standing(sites, 'b.com');
  assert.deepEqual(s.overall, { rank: 2, of: 3, tied: false, value: 80 });
  assert.deepEqual(s.kind, { rank: 1, of: 2, tied: false, value: 80 });
  assert.deepEqual(s.league, { rank: 1, of: 1, tied: false, value: 80 });
  assert.equal(s.crafts.colour.rank, 1);
  assert.equal(standing(sites, 'nope.com'), null);
});

test('craft award: a tie goes to the higher overall score', () => {
  const a = craftAward([site('a.com', 80, { type: 100 }), site('b.com', 90, { type: 100 }), site('c.com', 95, { type: 70 })], 'type');
  assert.deepEqual(a.winners.map((s) => s.host), ['b.com']);
  assert.equal(a.topScoreCount, 2);
  assert.equal(a.runnersUp[0].site.host, 'a.com');
});

test('craft award: accessibility ties go to more pairs tested first', () => {
  const a = craftAward([site('few.com', 99, { accessibility: 100, depth: 2 }), site('many.com', 85, { accessibility: 100, depth: 14 })], 'accessibility');
  assert.deepEqual(a.winners.map((s) => s.host), ['many.com']);
});

test('craft award: a full tie is shared, and no sites means no winner', () => {
  const a = craftAward([site('a.com', 90, { motion: 100 }), site('b.com', 90, { motion: 100 })], 'motion');
  assert.equal(a.sharedBy, 2);
  assert.deepEqual(craftAward([], 'motion').winners, []);
  assert.equal(craftAwards([site('a.com', 90)]).length, CRAFT_IDS.length);
});

test('most improved: newest read minus the one before, same method only', () => {
  const up = site('up.com', 80, { history: [{ readAt: '2026-05-01', methodVersion: '1.0', overall: 60 }, { readAt: '2026-06-01', methodVersion: '1.0', overall: 71.5 }, { readAt: '2026-07-01', methodVersion: '1.0', overall: 80 }] });
  const flat = site('flat.com', 85, { history: [{ readAt: '2026-05-01', methodVersion: '1.0', overall: 85 }, { readAt: '2026-06-01', methodVersion: '1.0', overall: 85 }] });
  const down = site('down.com', 70, { history: [{ readAt: '2026-05-01', methodVersion: '1.0', overall: 75 }, { readAt: '2026-06-01', methodVersion: '1.0', overall: 70 }] });
  const mixed = site('mixed.com', 90, { history: [{ readAt: '2026-05-01', methodVersion: '1.0', overall: 50 }, { readAt: '2026-06-01', methodVersion: '2.0', overall: 90 }] });
  const once = site('once.com', 99);
  assert.deepEqual(improvement(up), { from: 71.5, to: 80, delta: 8.5, fromDate: '2026-06-01', toDate: '2026-07-01' });
  assert.equal(improvement(mixed), null);
  assert.equal(improvement(once), null);
  const m = mostImproved([up, flat, down, mixed, once]);
  assert.deepEqual(m.winners.map((w) => w.site.host), ['up.com']);
  assert.equal(m.eligible.length, 3);
  assert.deepEqual(mostImproved([flat, down]).winners, []);
});

test('periods: day, ISO week (Monday to Sunday) and month', () => {
  assert.deepEqual(periodOf('2026-06-25', 'day'), { key: '2026-06-25', start: '2026-06-25', end: '2026-06-25' });
  assert.deepEqual(periodOf('2026-06-25', 'week'), { key: '2026-W26', start: '2026-06-22', end: '2026-06-28' });
  assert.deepEqual(periodOf('2026-06-28T23:00:00Z', 'week').key, '2026-W26');
  assert.deepEqual(periodOf('2027-01-01', 'week'), { key: '2026-W53', start: '2026-12-28', end: '2027-01-03' });
  assert.deepEqual(periodOf('2026-02-10', 'month'), { key: '2026-02', start: '2026-02-01', end: '2026-02-28' });
  assert.equal(periodOf('nonsense', 'week'), null);
});

test('site of the week: best score among that week\'s reads, newest week first', () => {
  const sites = [site('a.com', 80, { readAt: '2026-06-22' }), site('b.com', 91, { readAt: '2026-06-28' }), site('c.com', 99, { readAt: '2026-06-29' }), site('d.com', 91, { readAt: '2026-06-24' })];
  const weeks = periodAwards(sites, 'week');
  assert.deepEqual(weeks.map((w) => [w.key, w.reads, w.winners.map((s) => s.host)]), [['2026-W27', 1, ['c.com']], ['2026-W26', 3, ['b.com', 'd.com']]]);
  assert.equal(weeks[1].sharedBy, 2);
});

test('the seeded board: real sites ranked, refused readings kept apart', () => {
  const { sites, refused } = loadAwards();
  assert.ok(sites.length >= 20);
  assert.equal(sites.length + refused.length, 37);
  for (const r of refused) assert.ok(['blocked', 'thin', 'incomplete', 'no-score'].includes(r.reason) && r.detail);
  assert.ok(refused.some((r) => r.host === 'coinbase.com' && r.reason === 'blocked'));
  const rows = rank(sites);
  assert.equal(rows[0].rank, 1);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].value >= rows[i].value);
  for (const s of sites) assert.ok(s.kind && s.league && s.readAt && s.evidence.reading);
  assert.match(asOf(sites), /^2026-\d\d-\d\d$/);
  for (const a of craftAwards(sites)) assert.ok(a.winners.length >= 1, a.award);
  // Stripe was read twice; its score did not change, so it wins nothing for it.
  const stripe = sites.find((s) => s.host === 'stripe.com');
  assert.equal(stripe.history.length, 2);
  assert.equal(improvement(stripe).delta, 0);
});
