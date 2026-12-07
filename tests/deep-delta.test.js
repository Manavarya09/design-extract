import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeResponsiveDeltas, bisectBoundary, findChangePoints, groupDeltas, summarizeDeltas,
} from '../src/deep/responsive-delta.js';

const desktop = {
  type: { h1: { px: 56, lineHeight: 60 }, h2: { px: 36 }, body: { px: 16, lineHeight: 24 } },
  layout: { columns: 3, containerWidth: 1200, gutter: 120, overflowX: false },
  spacing: { sectionPaddingY: 96, gap: 32 },
  nav: { state: 'inline' },
};
const tablet = {
  type: { h1: { px: 36 }, h2: { px: 28 }, body: { px: 16, lineHeight: 24 } },
  layout: { columns: 2, containerWidth: 780, gutter: 24, overflowX: false },
  spacing: { sectionPaddingY: 64, gap: 24 },
  nav: { state: 'inline' },
};
const mobile = {
  type: { h1: { px: 32 }, h2: { px: 24 }, body: { px: 15, lineHeight: 22 } },
  layout: { columns: 1, containerWidth: null, gutter: 20, overflowX: false },
  spacing: { sectionPaddingY: 48, gap: 16 },
  nav: { state: 'burger' },
};

test('h1 change is reported at the narrower device width', () => {
  const d = computeResponsiveDeltas({ desktop, tablet, mobile });
  const h1 = d.find((x) => x.id === 'type.h1' && x.mode === 'tablet');
  assert.equal(h1.text, 'h1 56→36px at 834');
  assert.equal(h1.from, 56);
  assert.equal(h1.to, 36);
  const h1m = d.find((x) => x.id === 'type.h1' && x.mode === 'mobile');
  assert.equal(h1m.text, 'h1 36→32px at 390');
});

test('nav collapse uses the exact boundary when the scan found one', () => {
  const d = computeResponsiveDeltas({ desktop, tablet, mobile }, { boundaries: { 'nav.state': { at: 768 } } });
  const nav = d.find((x) => x.id === 'nav.state');
  assert.equal(nav.text, 'nav collapses to a burger at 768');
  assert.equal(nav.mode, 'mobile');
});

test('without a boundary the nav change falls back to the device width', () => {
  const d = computeResponsiveDeltas({ desktop, tablet, mobile });
  assert.equal(d.find((x) => x.id === 'nav.state').text, 'nav collapses to a burger at 390');
});

test('a boundary outside the two widths is ignored', () => {
  // 1100 lies above tablet (834), so it cannot be the tablet to mobile flip.
  const d = computeResponsiveDeltas({ desktop, tablet, mobile }, { boundaries: { 'nav.state': { at: 1100 } } });
  assert.equal(d.find((x) => x.id === 'nav.state').at, 390);
});

test('columns read as a grid change', () => {
  const d = computeResponsiveDeltas({ desktop, tablet, mobile });
  assert.ok(d.some((x) => x.text === 'grid 3→2 columns at 834'));
  assert.ok(d.some((x) => x.text === 'grid 2→1 column at 390'));
});

test('differences under a pixel are noise', () => {
  const a = { type: { h1: { px: 40 } } };
  const b = { type: { h1: { px: 40.4 } } };
  assert.deepEqual(computeResponsiveDeltas({ desktop: a, tablet: b }), []);
});

test('missing measurements are skipped, not invented', () => {
  const d = computeResponsiveDeltas({ desktop, mobile: { type: {}, layout: {}, spacing: {}, nav: {} } });
  assert.deepEqual(d, []);
});

test('a fluid metric says so', () => {
  const d = computeResponsiveDeltas({ desktop, tablet }, { boundaries: { 'type.h1': { fluid: true } } });
  assert.match(d.find((x) => x.id === 'type.h1').text, /scales continuously/);
});

test('new horizontal overflow is called out', () => {
  const broken = { ...tablet, layout: { ...tablet.layout, overflowX: true } };
  const d = computeResponsiveDeltas({ desktop, tablet: broken });
  assert.ok(d.some((x) => x.id === 'layout.overflow' && x.text === 'page scrolls sideways at 834'));
});

test('grouping and summary', () => {
  const d = computeResponsiveDeltas({ desktop, tablet, mobile });
  const groups = groupDeltas(d);
  assert.deepEqual(groups.map((g) => g.area), ['type', 'layout', 'nav', 'spacing']);
  assert.match(summarizeDeltas(d), /^\d+ changes: /);
  assert.equal(summarizeDeltas([]), 'No layout changes between the three widths.');
});

test('bisectBoundary finds the exact flip width', async () => {
  const calls = [];
  const isNarrow = async (w) => { calls.push(w); return w <= 768; };
  const r = await bisectBoundary(390, 1440, isNarrow);
  assert.equal(r.at, 768);
  assert.equal(r.approximate, false);
  assert.ok(calls.length <= 11);
});

test('bisectBoundary reports an approximate bracket when out of evaluations', async () => {
  const r = await bisectBoundary(300, 1500, async (w) => w <= 1000, { maxEvals: 3 });
  assert.equal(r.approximate, true);
  assert.ok(r.at <= 1000);
});

test('findChangePoints brackets a single flip and marks continuous scaling', () => {
  const ladder = [
    { width: 390, values: { 'type.h1': 32, 'nav.state': 'burger' } },
    { width: 600, values: { 'type.h1': 36, 'nav.state': 'burger' } },
    { width: 768, values: { 'type.h1': 40, 'nav.state': 'burger' } },
    { width: 1024, values: { 'type.h1': 48, 'nav.state': 'inline' } },
    { width: 1440, values: { 'type.h1': 48, 'nav.state': 'inline' } },
  ];
  const cp = findChangePoints(ladder);
  assert.deepEqual(cp['nav.state'].brackets, [{ lo: 768, hi: 1024 }]);
  assert.equal(cp['nav.state'].fluid, false);
  assert.equal(cp['type.h1'].fluid, true);
});
