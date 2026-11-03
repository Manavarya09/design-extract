// Competitor Watch: comparison logic, chart geometry and input checks.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WEEK, asOf, buildComparison, changesBetween, compareSites, distanceBand, keyPalette, paletteDistance,
  rankMovers, summarizeSnapshot, trendSeries, weekEnds, weekLabel,
} from './compete/compare.js';
import { describeSeries, domainOf, formatValue, linePath, multiLine } from './compete/charts.js';
import { mapCompeteError, normalizeUrl, parseCreateGroup, parseUpdateGroup } from './compete/input.js';

const NOW = Date.parse('2026-11-18T09:00:00Z');

function snap(over = {}) {
  return {
    v: 1,
    roles: { primary: '#8a4fe0', secondary: null, accent: '#d4f56b', text: '#1c1f3b', background: '#ffffff', surface: '#f2f2f4', fontHeading: 'inter', fontBody: 'inter', ...(over.roles || {}) },
    colors: over.colors || [
      { hex: '#ffffff', share: 0.5, count: 40 }, { hex: '#8a4fe0', share: 0.1, count: 12 }, { hex: '#1c1f3b', share: 0.08, count: 30 },
      { hex: '#d4f56b', share: 0.04, count: 6 }, { hex: '#f2f2f4', share: 0.2, count: 20 },
    ],
    fonts: over.fonts || [{ family: 'inter', share: 1 }],
    sizes: over.sizes || [14, 16, 20, 32],
    spacing: over.spacing || { base: 8, scale: [8, 16, 24, 32] },
    radii: over.radii || [8, 22],
    shadows: [], motion: { durations: [], easings: [] }, components: {}, componentStyles: {}, tokens: {},
    scores: { overall: 80, a11y: 90, ...(over.scores || {}) },
  };
}

const at = (iso) => Date.parse(iso);

// ---- one site and two sites ------------------------------------------------

test('keyPalette puts roles first, keeps weights, and ignores non-hex values', () => {
  const p = keyPalette(snap({ roles: { primary: '#8A4FE0', secondary: 'rgb(0,0,0)' } }));
  const primary = p.find((c) => c.hex === '#8a4fe0');
  assert.equal(primary.role, 'primary');
  assert.ok(primary.weight >= 0.3, 'a brand colour keeps its weight even when it paints little');
  assert.ok(p.length <= 8);
  assert.ok(p.every((c) => /^#[0-9a-f]{6}$/.test(c.hex)));
  assert.equal(new Set(p.map((c) => c.hex)).size, p.length);
  assert.deepEqual(keyPalette(null), []);
});

test('summarizeSnapshot reads partial data and returns null for none', () => {
  assert.equal(summarizeSnapshot(null), null);
  const s = summarizeSnapshot(snap());
  assert.equal(s.primary, '#8a4fe0');
  assert.equal(s.fontBody, 'inter');
  assert.equal(s.spacingBase, 8);
  assert.equal(s.a11y, 90);
  assert.deepEqual(summarizeSnapshot({}).sizes, []);
  assert.equal(summarizeSnapshot({ scores: { a11y: 'x' } }).a11y, null);
});

test('paletteDistance: zero for the same palette, symmetric, grows with hue', () => {
  const a = snap();
  assert.equal(paletteDistance(a, a), 0);
  const b = snap({ roles: { primary: '#e0644f', accent: '#4fd0e0' }, colors: [{ hex: '#ffffff', share: 0.5 }, { hex: '#e0644f', share: 0.2 }, { hex: '#4fd0e0', share: 0.05 }] });
  const d = paletteDistance(a, b);
  assert.ok(d > 8, `expected a clear difference, got ${d}`);
  assert.equal(paletteDistance(b, a), d);
  const near = snap({ roles: { primary: '#8c52e2' } });
  assert.ok(paletteDistance(a, near) < d);
  assert.equal(paletteDistance(null, a), null);
  assert.equal(paletteDistance({}, a), null);
});

test('distanceBand thresholds', () => {
  assert.equal(distanceBand(null), null);
  assert.equal(distanceBand(3), 'close');
  assert.equal(distanceBand(10), 'similar');
  assert.equal(distanceBand(30), 'distinct');
});

test('compareSites measures competitors against mine and names the leaders', () => {
  const sites = [
    { id: 'm', url: 'https://www.mine.test/', role: 'mine', data: snap({ scores: { a11y: 70, overall: 75 } }) },
    { id: 'a', url: 'https://a.test/', role: 'competitor', data: snap({ roles: { primary: '#e0644f', fontHeading: 'lora' }, spacing: { base: 4, scale: [4, 8] }, scores: { a11y: 95, overall: 60 } }) },
    { id: 'b', url: 'https://b.test/', role: 'competitor', data: snap({ roles: { primary: '#8c52e2' }, scores: { a11y: 60, overall: 70 } }) },
    { id: 'c', url: 'https://c.test/', role: 'competitor', data: null },
  ];
  const { rows, leaders } = compareSites(sites);
  assert.equal(rows[0].host, 'mine.test');
  assert.equal(rows[0].vsMine, null);
  const [, a, b, c] = rows;
  assert.equal(a.vsMine.sameHeadingFont, false);
  assert.equal(a.vsMine.sameBodyFont, true);
  assert.equal(a.vsMine.sameSpacingBase, false);
  assert.equal(a.vsMine.a11yDelta, 25);
  assert.equal(b.vsMine.sameSpacingBase, true);
  assert.equal(b.vsMine.band, 'close');
  assert.equal(c.ready, false);
  assert.equal(c.vsMine, null);
  assert.equal(leaders.a11y, 'a');
  assert.equal(leaders.overall, 'm');
  assert.equal(leaders.closest, 'b');
});

test('compareSites copes with no "mine", no data and too many sites', () => {
  assert.deepEqual(compareSites([]).rows, []);
  const none = compareSites([{ id: 'a', url: 'https://a.test/', role: 'competitor', data: snap() }]);
  assert.equal(none.rows[0].vsMine, null);
  assert.equal(none.leaders.a11y, null);
  const many = Array.from({ length: 8 }, (_, i) => ({ id: String(i), url: `https://${i}.test/`, role: i ? 'competitor' : 'mine', data: snap() }));
  assert.equal(compareSites(many).rows.length, 5);
  // A tie is not a leader.
  const tie = compareSites([
    { id: 'm', url: 'https://m.test/', role: 'mine', data: snap() },
    { id: 'a', url: 'https://a.test/', role: 'competitor', data: snap() },
  ]);
  assert.equal(tie.leaders.a11y, null);
});

// ---- what changed ----------------------------------------------------------

test('changesBetween: baseline, empty, unchanged and a real change', () => {
  assert.equal(changesBetween(null, snap()).baseline, true);
  assert.equal(changesBetween(snap(), null).empty, true);
  const same = changesBetween(snap(), snap());
  assert.equal(same.count, 0);
  assert.equal(same.severity, 'none');

  const moved = changesBetween(snap(), snap({ roles: { primary: '#2f9e44' }, scores: { a11y: 88 } }));
  assert.ok(moved.count >= 1);
  assert.ok(moved.score > 0);
  assert.equal(moved.top[0].key, 'colors.role.primary');
  assert.equal(moved.top[0].label, 'Primary colour');
  assert.equal(moved.top[0].from, '#8a4fe0');
  assert.equal(moved.top[0].to, '#2f9e44');
  assert.equal(changesBetween(snap(), snap({ roles: { primary: '#2f9e44' } }), { max: 0 }).top.length, 0);
});

test('changesBetween puts the heaviest changes first', () => {
  const after = snap({ roles: { primary: '#2f9e44' }, spacing: { base: 8, scale: [8, 16, 24, 32, 40] } });
  const c = changesBetween(snap(), after, { max: 10 });
  const order = c.top.map((t) => t.severity);
  const rank = { major: 0, minor: 1, patch: 2 };
  assert.deepEqual(order, [...order].sort((a, b) => rank[a] - rank[b]));
});

test('asOf finds the latest snapshot at or before a time', () => {
  const snaps = [{ at: 10, id: 'a' }, { at: 20, id: 'b' }, { at: 30, id: 'c' }];
  assert.equal(asOf(snaps, 25).id, 'b');
  assert.equal(asOf(snaps, 30).id, 'c');
  assert.equal(asOf(snaps, 5), null);
  assert.equal(asOf([], 5), null);
  assert.equal(asOf(undefined, 5), null);
});

test('rankMovers orders by score and drops baselines and no-ops', () => {
  const e = (host, change) => ({ id: host, host, change });
  const ranked = rankMovers([
    e('quiet.test', { baseline: false, score: 0, count: 0 }),
    e('new.test', { baseline: true, score: 0, count: 0 }),
    e('small.test', { baseline: false, score: 4, count: 1 }),
    e('big.test', { baseline: false, score: 30, count: 6 }),
  ]);
  assert.deepEqual(ranked.map((r) => r.host), ['big.test', 'small.test']);
});

// ---- trends ----------------------------------------------------------------

test('weekEnds are a week apart and end at now; labels are UTC', () => {
  const ends = weekEnds(NOW, 4);
  assert.equal(ends.length, 4);
  assert.equal(ends[3], NOW);
  assert.equal(ends[3] - ends[2], WEEK);
  assert.equal(weekLabel(at('2026-11-03T23:59:00Z')), 'Nov 3');
  assert.equal(weekEnds(NOW, 999).length, 52);
  assert.equal(weekEnds(NOW, 0).length, 1);
});

test('trendSeries carries snapshots forward and leaves earlier weeks empty', () => {
  const mine = [{ at: NOW - 20 * 86400e3, data: snap({ scores: { a11y: 70 } }) }, { at: NOW - 2 * 86400e3, data: snap({ scores: { a11y: 80 } }) }];
  const rival = [{ at: NOW - 9 * 86400e3, data: snap({ roles: { primary: '#e0644f' }, scores: { a11y: 60 } }) }];
  const t = trendSeries({
    now: NOW, weeks: 4,
    sites: [
      { id: 'm', host: 'mine.test', role: 'mine', snaps: mine },
      { id: 'r', host: 'rival.test', role: 'competitor', snaps: rival, checks: [{ at: NOW - 3 * 86400e3, drift: 12 }, { at: NOW - 4 * 86400e3, drift: 20 }, { at: NOW - 40 * 86400e3, drift: 99 }] },
    ],
  });
  assert.equal(t.weeks.length, 4);
  const [m, r] = t.series;
  // Weeks end at now-21d, now-14d, now-7d, now.
  assert.deepEqual(m.a11y, [null, 70, 70, 80]);
  assert.deepEqual(r.a11y, [null, null, 60, 60]);
  assert.deepEqual(m.distance, [null, null, null, null]);
  assert.equal(r.distance[0], null);
  assert.equal(r.distance[1], null);
  assert.ok(r.distance[2] > 0 && r.distance[3] > 0);
  assert.deepEqual(r.drift, [null, null, null, 20]); // the worst drift of that week; the 40-day-old check is outside
});

test('trendSeries with no snapshots at all is all gaps, not an error', () => {
  const t = trendSeries({ now: NOW, weeks: 3, sites: [{ id: 'm', host: 'm.test', role: 'mine', snaps: [] }] });
  assert.deepEqual(t.series[0].a11y, [null, null, null]);
  assert.deepEqual(trendSeries({ now: NOW, sites: [] }).series, []);
});

test('buildComparison: baseline in week one, a diff once a week-old snapshot exists', () => {
  const day = 86400e3;
  const week1 = [{ id: 's1', at: NOW - 2 * day, data: snap() }];
  const first = buildComparison({
    now: NOW,
    sites: [
      { id: 'm', url: 'https://mine.test/', role: 'mine', snaps: week1 },
      { id: 'a', url: 'https://a.test/', role: 'competitor', snaps: [] },
    ],
  });
  assert.equal(first.changes[0].change.baseline, true);
  assert.equal(first.changes[1].change.empty, true);
  assert.deepEqual(first.movers, []);

  const old = { id: 'old', at: NOW - 10 * day, data: snap() };
  const fresh = { id: 'new', at: NOW - 1 * day, data: snap({ roles: { primary: '#2f9e44' } }) };
  const calm = { id: 'calm', at: NOW - 10 * day, data: snap() };
  const second = buildComparison({
    now: NOW,
    sites: [
      { id: 'm', url: 'https://mine.test/', role: 'mine', snaps: [calm] },
      { id: 'a', url: 'https://a.test/', role: 'competitor', snaps: [old, fresh], full: { weekAgo: old.data, latest: fresh.data } },
    ],
  });
  const [mine, rival] = second.changes;
  assert.equal(mine.change.count, 0);
  assert.equal(mine.change.baseline, false);
  assert.ok(rival.change.count >= 1);
  assert.equal(rival.change.top[0].key, 'colors.role.primary');
  assert.deepEqual(second.movers.map((m) => m.id), ['a']);
  assert.equal(second.rows[1].summary.primary, '#2f9e44');
  assert.equal(second.trends.series.length, 2);
});

// ---- charts ----------------------------------------------------------------

test('domainOf is never flat and honours a fixed domain', () => {
  assert.deepEqual(domainOf([1, 2], [0, 100]), [0, 100]);
  const [lo, hi] = domainOf([5, 5, 5]);
  assert.ok(hi > lo);
  assert.deepEqual(domainOf([null, null]), [0, 1]);
});

test('linePath draws a line, breaks at gaps, and keeps points inside the box', () => {
  const p = linePath([10, 20, 30], { w: 100, h: 50, pad: 5, domain: [0, 40] });
  assert.match(p.d, /^M[\d.]+ [\d.]+L[\d.]+ [\d.]+L[\d.]+ [\d.]+$/);
  assert.equal(p.dots.length, 3);
  assert.ok(p.dots[2].y < p.dots[0].y, 'a higher value is drawn higher up');
  assert.ok(p.dots.every((d) => d.x >= 5 && d.x <= 95 && d.y >= 5 && d.y <= 45));
  const gap = linePath([10, null, 30, 40], { w: 100, h: 50, domain: [0, 50] });
  assert.equal((gap.d.match(/M/g) || []).length, 2);
  assert.equal(gap.dots.length, 3);
  const empty = linePath([null, null]);
  assert.equal(empty.d, '');
  assert.equal(empty.last, null);
  const one = linePath([7]);
  assert.equal(one.dots.length, 1);
  const clamped = linePath([500], { w: 100, h: 50, pad: 5, domain: [0, 100] });
  assert.equal(clamped.dots[0].y, 5);
});

test('multiLine shares one scale across series and gives three ticks', () => {
  const m = multiLine([{ id: 'a', values: [10, 20] }, { id: 'b', values: [20, 40] }], { w: 200, h: 100, pad: 10 });
  assert.equal(m.lines.length, 2);
  assert.equal(m.ticks.length, 3);
  assert.equal(m.lines[0].dots[1].y, m.lines[1].dots[0].y); // 20 is 20 on both
  const fixed = multiLine([{ id: 'a', values: [50] }], { domain: [0, 100] });
  assert.deepEqual(fixed.domain, [0, 100]);
  assert.deepEqual(fixed.ticks.map((t) => t.v), [0, 50, 100]);
});

test('formatValue and describeSeries', () => {
  assert.equal(formatValue(62), '62');
  assert.equal(formatValue(1.456), '1.5');
  assert.equal(formatValue(null), '');
  assert.equal(describeSeries('A11y', [null, 70, 80], ' pts'), 'A11y: 80 pts now, up 10 pts over 2 weeks of data.');
  assert.equal(describeSeries('A11y', [null, null]), 'A11y: no data yet.');
  assert.match(describeSeries('A11y', [60, 60]), /unchanged/);
  assert.match(describeSeries('A11y', [60]), /one reading/);
});

// ---- input -----------------------------------------------------------------

test('normalizeUrl accepts bare hosts and rejects junk', () => {
  assert.equal(normalizeUrl('Example.com'), 'https://example.com/');
  assert.equal(normalizeUrl('http://www.example.com/a?b=1#top'), 'http://www.example.com/a?b=1');
  assert.equal(normalizeUrl('https://user:pw@example.com/'), 'https://example.com/');
  assert.equal(normalizeUrl('ftp://example.com'), null);
  assert.equal(normalizeUrl('javascript:alert(1)'), null);
  assert.equal(normalizeUrl('localhost'), null);
  assert.equal(normalizeUrl(''), null);
  assert.equal(normalizeUrl(null), null);
  assert.equal(normalizeUrl('a'.repeat(3000) + '.com'), null);
});

test('parseCreateGroup builds the sites list and enforces the limits', () => {
  const ok = parseCreateGroup({ name: '  My   market ', mine: 'mine.com', competitors: ['a.com', '', 'https://b.com/pricing'] });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.name, 'My market');
  assert.deepEqual(ok.value.sites, [
    { url: 'https://mine.com/', role: 'mine' },
    { url: 'https://a.com/', role: 'competitor' },
    { url: 'https://b.com/pricing', role: 'competitor' },
  ]);
  const code = (b) => parseCreateGroup(b).code;
  assert.equal(code(null), 'bad_request');
  assert.equal(code({ name: '', mine: 'mine.com', competitors: ['a.com'] }), 'bad_name');
  assert.equal(code({ name: 'x'.repeat(61), mine: 'mine.com', competitors: ['a.com'] }), 'bad_name');
  assert.equal(code({ name: 'x', mine: 'nope', competitors: ['a.com'] }), 'bad_url');
  assert.equal(code({ name: 'x', mine: 'mine.com', competitors: ['a.com', 'not a url'] }), 'bad_url');
  assert.equal(code({ name: 'x', mine: 'mine.com', competitors: [] }), 'bad_sites');
  assert.equal(code({ name: 'x', mine: 'mine.com' }), 'bad_sites');
  assert.equal(code({ name: 'x', mine: 'mine.com', competitors: ['a.com', 'b.com', 'c.com', 'd.com', 'e.com'] }), 'bad_sites');
  assert.equal(code({ name: 'x', mine: 'mine.com', competitors: ['mine.com'] }), 'bad_sites');
  assert.equal(code({ name: 'x', mine: 'mine.com', competitors: ['a.com', 'A.com'] }), 'bad_sites');
  // Five in all is fine.
  assert.equal(parseCreateGroup({ name: 'x', mine: 'mine.com', competitors: ['a.com', 'b.com', 'c.com', 'd.com'] }).ok, true);
});

test('parseUpdateGroup', () => {
  assert.deepEqual(parseUpdateGroup({ name: ' New ', digest_enabled: false }).value, { name: 'New', digestEnabled: false });
  assert.equal(parseUpdateGroup({ add_competitor: 'rival.io' }).value.addCompetitor, 'https://rival.io/');
  assert.equal(parseUpdateGroup({ remove_site: '11111111-1111-1111-1111-111111111111' }).ok, true);
  assert.equal(parseUpdateGroup({ remove_site: 'x' }).ok, false);
  assert.equal(parseUpdateGroup({ digest_enabled: 'yes' }).ok, false);
  assert.equal(parseUpdateGroup({ name: '' }).ok, false);
  assert.equal(parseUpdateGroup({}).ok, false);
  assert.equal(parseUpdateGroup(null).ok, false);
});

test('mapCompeteError sends Free accounts to Pro and explains the rest', () => {
  assert.equal(mapCompeteError(new Error('monitor_limit')).code, 'subscribe');
  assert.equal(mapCompeteError(new Error('monitor_limit')).status, 402);
  assert.equal(mapCompeteError(new Error('project_limit')).status, 402);
  assert.equal(mapCompeteError({ message: 'group_limit' }).status, 409);
  assert.equal(mapCompeteError('bad_sites').status, 400);
  assert.equal(mapCompeteError('group_not_found').status, 404);
  assert.equal(mapCompeteError('duplicate key value violates unique constraint "projects_user_name"').code, 'name_taken');
  assert.equal(mapCompeteError('boom').status, 500);
});
