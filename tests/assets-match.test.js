import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signEntries, SOURCES } from '../scripts/build-icon-signatures.mjs';
import { indexLibrary, matchIcons, loadLibrary, tierOf, similarityOf, EXACT, CLOSE, bestInLibrary } from '../src/assets/icon-match.js';
import { chamfer, signatureOfTree, outlinePoints, SIGNATURE_POINTS } from '../src/assets/icon-signature.js';
import { sanitizeSvg } from '../src/assets/svg-sanitize.js';
import { dedupeIcons } from '../src/assets/icon-set.js';
import { LIBRARY_IDS } from '../src/assets/signatures/index.js';

const svg = (inner, attrs = 'viewBox="0 0 24 24"') => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${inner}</svg>`;
const STROKE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

// A small fixture library: three stroke icons drawn the way the library draws them.
const LIB_ICONS = {
  check: svg('<path d="M20 6 9 17l-5-5"/>', STROKE),
  search: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', STROKE),
  square: svg('<rect width="18" height="18" x="3" y="3" rx="2"/>', STROKE),
  plus: svg('<path d="M5 12h14"/><path d="M12 5v14"/>', STROKE),
};

function fixtureLibrary(id, name, defaults, icons = LIB_ICONS, variant = 'outline') {
  const { lines } = signEntries(Object.entries(icons).map(([n, s]) => ({ name: n, variant, svg: s })), [variant]);
  return indexLibrary({ id, name, url: 'https://example.test', license: 'MIT', version: '1', defaults, variants: [variant], icons: lines });
}

const fixtures = {
  fixa: fixtureLibrary('fixa', 'Fixture A', { style: 'stroke', strokeWidth: 2, linecap: 'round', grid: 24 }),
  fixb: fixtureLibrary('fixb', 'Fixture B', { style: 'stroke', strokeWidth: 1, linecap: 'butt', grid: 24 }, { plus: LIB_ICONS.plus }),
};
const load = async (id) => fixtures[id] || null;

function iconsFrom(rawList) {
  const out = dedupeIcons(rawList.map((s) => ({ svg: s })));
  return out.icons.map((i) => ({ id: i.id, sig: i.signature, style: { mode: i.style.mode, strokeWidth: i.style.strokeWidth24, linecap: i.style.linecap, grid: i.style.grid } }));
}

test('the same shape drawn differently is an exact match', async () => {
  // check as polyline, search with a path circle at another scale, square as a polygon.
  const drawn = [
    svg('<polyline points="20 6 9 17 4 12"/>', STROKE),
    svg('<path d="M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0z"/><path d="M21 21L16.7 16.7"/>', 'viewBox="0 0 48 48" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"').replace('viewBox="0 0 48 48"', 'viewBox="0 0 24 24"'),
    svg('<polygon points="3,3 21,3 21,21 3,21"/>', STROKE),
  ];
  const { perIcon } = await matchIcons(iconsFrom(drawn), { libraries: ['fixa'], load });
  const hits = [...perIcon.values()];
  assert.equal(hits[0].name, 'check');
  assert.equal(hits[0].tier, 'exact');
  assert.equal(hits[1].name, 'search');
  assert.ok(hits[1].d <= CLOSE, `search distance ${hits[1].d}`);
  // A sharp-cornered polygon is only close to a rounded rect, which is the honest answer.
  assert.equal(hits[2].name, 'square');
  assert.ok(hits[2].similarity > 60);
});

test('a scaled, shifted, cropped copy still matches', async () => {
  const moved = svg('<g transform="translate(40 -10) scale(3)"><path d="M20 6 9 17l-5-5"/></g>', 'viewBox="0 0 300 100" fill="none" stroke="#000" stroke-width="6"');
  const { perIcon } = await matchIcons(iconsFrom([moved]), { libraries: ['fixa'], load });
  assert.equal([...perIcon.values()][0].name, 'check');
  assert.equal([...perIcon.values()][0].tier, 'exact');
});

test('an unrelated shape does not match', async () => {
  const star = svg('<path d="M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>');
  const { perIcon, verdict, libraries } = await matchIcons(iconsFrom([star]), { libraries: ['fixa', 'fixb'], load });
  assert.equal([...perIcon.values()][0], null);
  assert.equal(verdict, null);
  assert.deepEqual(libraries, []);
});

test('a site that uses one library: verdict, vote share and per-icon names', async () => {
  const drawn = [LIB_ICONS.check, LIB_ICONS.search, LIB_ICONS.square, svg('<path d="M2 2l20 20"/>', STROKE)];
  const m = await matchIcons(iconsFrom(drawn), { libraries: ['fixa'], load });
  assert.equal(m.verdict.library, 'fixa');
  assert.equal(m.verdict.exact, 3);
  assert.equal(m.verdict.total, 4);
  assert.ok(m.verdict.confidence >= 0.75);
  assert.equal(m.libraries[0].share, 0.75);
});

test('exact matches on shapes every library draws alike are no verdict (apple.com: chevron, x, play)', async () => {
  const generic = { 'chevron-down': svg('<path d="m6 9 6 6 6-6"/>', STROKE), x: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', STROKE), plus: LIB_ICONS.plus };
  const lib = { gen: fixtureLibrary('gen', 'Generic', { style: 'stroke', strokeWidth: 2, linecap: 'round', grid: 24 }, generic) };
  const m = await matchIcons(iconsFrom(Object.values(generic)), { libraries: ['gen'], load: async (id) => lib[id] });
  assert.equal(m.libraries[0].exact, 3);
  assert.equal(m.libraries[0].specific, 0);
  assert.equal(m.verdict, null);
});

test('a shape two libraries draw the same splits its vote, and the site style breaks the tie', async () => {
  const roundPlus = iconsFrom([LIB_ICONS.plus]);
  const a = await matchIcons(roundPlus, { libraries: ['fixa', 'fixb'], load });
  assert.equal([...a.perIcon.values()][0].library, 'fixa', 'round caps at 2px agree with Fixture A');
  assert.equal(a.libraries.length, 2);
  assert.ok(a.libraries[0].votes > a.libraries[1].votes);
  assert.ok(Math.abs(a.libraries[0].votes + a.libraries[1].votes - 1) < 0.01, 'one icon is one vote');

  const thinPlus = [{ ...roundPlus[0], style: { mode: 'stroke', strokeWidth: 1, linecap: 'butt', grid: 24 } }];
  const b = await matchIcons(thinPlus, { libraries: ['fixa', 'fixb'], load });
  assert.equal([...b.perIcon.values()][0].library, 'fixb');
});

test('tiers and similarity follow the distance', () => {
  assert.equal(tierOf(0), 'exact');
  assert.equal(tierOf(EXACT), 'exact');
  assert.equal(tierOf(EXACT + 0.001), 'close');
  assert.equal(tierOf(CLOSE + 0.001), 'none');
  assert.equal(similarityOf(0), 100);
  assert.equal(similarityOf(0.03), 50);
  assert.equal(similarityOf(0.2), 0);
});

test('signatures are the same size for any icon and chamfer is symmetric', () => {
  const a = signatureOfTree(sanitizeSvg(LIB_ICONS.search).root);
  const b = signatureOfTree(sanitizeSvg(LIB_ICONS.check).root);
  assert.equal(a.length, SIGNATURE_POINTS * 2);
  assert.equal(b.length, SIGNATURE_POINTS * 2);
  assert.equal(chamfer(a, a), 0);
  assert.equal(chamfer(a, b), chamfer(b, a));
  assert.ok(chamfer(a, b) > 0.04);
});

test('a dot (a zero-length subpath) still gets a point', () => {
  const pts = outlinePoints([{ pts: [[5, 5]], closed: false }, { pts: [[0, 0], [10, 0]], closed: false }], 10);
  assert.equal(pts.length, 10);
});

// ---- the bundled sets ----

test('every bundled library loads and carries its licence and counts', async () => {
  for (const id of LIBRARY_IDS) {
    const lib = await loadLibrary(id);
    assert.ok(lib.icons.length > 300, `${id} has ${lib.icons.length} icons`);
    assert.ok(lib.license && lib.version && lib.name);
    assert.equal(lib.icons[0].sig.length, SIGNATURE_POINTS * 2);
  }
  assert.equal(await loadLibrary('nope'), null);
  assert.deepEqual(SOURCES.map((s) => s.id).sort(), [...LIBRARY_IDS].sort());
});

test('real icons are recognised in the bundled sets', async () => {
  const drawn = [
    svg('<path d="M20 6 9 17l-5-5"/>', STROKE), // Lucide check
    svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', STROKE), // Lucide search
    svg('<path d="m4.5 12.75 6 6 9-13.5"/>', 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'), // Heroicons check
  ];
  const m = await matchIcons(iconsFrom(drawn));
  const [check, search, heroCheck] = [...m.perIcon.values()];
  assert.equal(check.tier, 'exact');
  assert.equal(search.library, 'lucide');
  assert.equal(search.name, 'search');
  assert.equal(heroCheck.tier, 'exact');
  assert.ok(m.libraries.length >= 2);
  const lucide = await loadLibrary('lucide');
  assert.equal(bestInLibrary(iconsFrom([drawn[0]])[0].sig, lucide).name, 'check');
});

test('the signature builder folds identical shapes into aliases and skips unusable files', () => {
  const same = svg('<path d="M1 1h10v10z"/>');
  const { lines, stats } = signEntries([
    { name: 'a', variant: 'v', svg: same },
    { name: 'b', variant: 'v', svg: same },
    { name: 'c', variant: 'w', svg: same },
    { name: 'bad', variant: 'v', svg: 'nope' },
  ], ['v', 'w']);
  assert.equal(stats.signed, 2);
  assert.equal(stats.aliases, 1);
  assert.equal(stats.skipped, 1);
  assert.match(lines[0], /^a\|0\|[A-Za-z0-9+/=]+\|b$/);
  assert.match(lines[1], /^c\|1\|/);
});
