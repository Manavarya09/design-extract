import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bytesLabel, filterIcons, libraryHeadline, matchBadge, packFileLabel, svgDataUrl } from './view.js';

const icons = [
  { id: 'i1', name: 'check', style: { mode: 'stroke', corner: 'rounded' }, contexts: ['button'], sources: ['inline'], match: { library: 'lucide', libraryName: 'Lucide', name: 'check', variant: 'outline', tier: 'exact', similarity: 100 } },
  { id: 'i2', name: 'star', style: { mode: 'fill', corner: 'sharp' }, contexts: ['link'], sources: ['css'], match: { library: 'tabler', libraryName: 'Tabler Icons', name: 'star', variant: 'filled', tier: 'close', similarity: 62 } },
  { id: 'i3', name: 'icon-ab12', style: { mode: 'fill' }, contexts: [], sources: ['sprite'], match: null },
];

test('search matches names, library names, styles and where the icon is used', () => {
  assert.deepEqual(filterIcons(icons, 'check').map((i) => i.id), ['i1']);
  assert.deepEqual(filterIcons(icons, 'LUCIDE').map((i) => i.id), ['i1']);
  assert.deepEqual(filterIcons(icons, 'fill').map((i) => i.id), ['i2', 'i3']);
  assert.deepEqual(filterIcons(icons, 'fill tabler').map((i) => i.id), ['i2']);
  assert.deepEqual(filterIcons(icons, 'button').map((i) => i.id), ['i1']);
  assert.deepEqual(filterIcons(icons, 'nothing here'), []);
  assert.equal(filterIcons(icons, '').length, 3);
  assert.deepEqual(filterIcons(icons, '', { onlyMatched: true }).map((i) => i.id), ['i1']);
  assert.deepEqual(filterIcons(null, 'x'), []);
});

test('badges: exact, close with a percentage, and custom', () => {
  assert.deepEqual(matchBadge(icons[0]), { text: 'Lucide outline', tone: 'exact' });
  assert.deepEqual(matchBadge(icons[1]), { text: 'Tabler Icons filled (62%)', tone: 'close' });
  assert.deepEqual(matchBadge(icons[2]), { text: 'Custom', tone: 'none' });
});

test('library headline', () => {
  assert.match(libraryHeadline({ counts: { icons: 0 } }), /No icons/);
  assert.match(libraryHeadline({ counts: { icons: 1 }, library: { verdict: null } }), /1 icon, none matched/);
  // apple.com: chevron, x and play match exactly, which names no library.
  assert.match(libraryHeadline({ counts: { icons: 6 }, library: { verdict: null }, icons: [{ match: { tier: 'exact' } }, { match: { tier: 'exact' } }, { match: null }] }), /6 icons, mostly drawn for this site: 2 match a library exactly/);
  assert.equal(libraryHeadline({ counts: { icons: 12 }, library: { verdict: { name: 'Lucide', variant: 'outline', exact: 10, total: 12 } } }), 'Lucide (outline): 10 of 12 icons match its artwork exactly.');
});

test('small helpers', () => {
  assert.match(svgDataUrl('<svg a="1"/>'), /^data:image\/svg\+xml;charset=utf-8,%3Csvg/);
  assert.equal(packFileLabel('og-image'), 'Open Graph image');
  assert.equal(packFileLabel('x'), 'x');
  assert.equal(bytesLabel(900), '900 B');
  assert.equal(bytesLabel(2048), '2 KB');
  assert.equal(bytesLabel(3 * 1024 * 1024), '3.0 MB');
});
