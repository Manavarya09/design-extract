import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampPages, deepCredits, DEEP_MAX_PAGES, DEEP_MIN_PAGES } from './deep/limits.js';
import { skeletonOfHtml, extractNavLinks, normalizePageUrl, pathTemplate, pickSamples } from './deep/structure.js';
import { profilePage, styleOf, kindOf } from './deep/profile.js';
import { clusterVariants, nearDuplicate, buildInventory } from './deep/cluster.js';
import { mergeTokens, findInconsistencies, detectBase, confidenceOf } from './deep/merge.js';
import { buildReport, deepSnapshot, cleanupPlanMarkdown } from './deep/report.js';

// ---- pricing ----------------------------------------------------------------

test('pages are clamped to 50..200 and priced at 1 credit per 10', () => {
  assert.equal(clampPages(10), DEEP_MIN_PAGES);
  assert.equal(clampPages(999), DEEP_MAX_PAGES);
  assert.equal(clampPages('120'), 120);
  assert.equal(clampPages('x'), 50);
  assert.equal(deepCredits(50), 5);
  assert.equal(deepCredits(51), 6);
  assert.equal(deepCredits(200), 20);
  assert.equal(deepCredits(0), 1);
});

// ---- template dedupe -------------------------------------------------------

const shell = (items, extra = '') => `<html><body><header><nav><ul>${'<li><a href="/x">x</a></li>'.repeat(5)}</ul></nav></header>
<main><h1>T</h1>${items}${extra}</main><footer>${'<a href="/f">f</a>'.repeat(6)}</footer></body></html>`;
const post = (n) => shell(`<article>${'<p>text</p>'.repeat(n)}<img src="a"></article>`);

test('pages with the same template hash the same whatever their text', () => {
  const a = skeletonOfHtml(post(5));
  const b = skeletonOfHtml(post(6)); // same log2 bucket of paragraphs
  assert.equal(a.hash, b.hash);
  assert.equal(a.ok, true);
});

test('different templates hash differently', () => {
  const article = skeletonOfHtml(post(5));
  const form = skeletonOfHtml(shell('<form><input><input><input><button>go</button></form><table><tr><td>1</td></tr></table>'));
  assert.notEqual(article.hash, form.hash);
});

test('an empty client-rendered shell is not hashable', () => {
  const r = skeletonOfHtml('<html><body><div id="root"></div><script>app()</script></body></html>');
  assert.equal(r.ok, false);
});

test('scripts, styles and comments do not change the hash', () => {
  const plain = skeletonOfHtml(post(5));
  const noisy = skeletonOfHtml(post(5).replace('<main>', '<!-- x --><style>a{}</style><script>var a="<div><div>";</script><main>'));
  assert.equal(plain.hash, noisy.hash);
});

test('pickSamples takes one per template before repeating, and honours the limit', () => {
  const pages = [
    { url: 'https://e.com/', hash: 'home', ok: true },
    ...Array.from({ length: 30 }, (_, i) => ({ url: `https://e.com/blog/post-number-${i}`, hash: 'post', ok: true })),
    { url: 'https://e.com/pricing', hash: 'pricing', ok: true },
    ...Array.from({ length: 10 }, (_, i) => ({ url: `https://e.com/docs/page-name-${i}`, hash: 'doc', ok: true })),
  ];
  const { selected, templates } = pickSamples(pages, { limit: 50, perTemplate: 3 });
  assert.equal(templates.length, 4);
  // 1 home + 3 posts + 1 pricing + 3 docs
  assert.equal(selected.length, 8);
  assert.deepEqual(selected.slice(0, 4), ['https://e.com/', 'https://e.com/blog/post-number-0', 'https://e.com/pricing', 'https://e.com/docs/page-name-0']);
  assert.equal(templates.find((t) => t.hash === 'post').pages, 30);

  const small = pickSamples(pages, { limit: 3, perTemplate: 3 });
  assert.equal(small.selected.length, 3);
  assert.equal(new Set(small.selected.map((u) => pages.find((p) => p.url === u).hash)).size, 3, 'three different templates first');
});

test('unhashable pages fall back to their path template', () => {
  const pages = Array.from({ length: 10 }, (_, i) => ({ url: `https://e.com/shop/product-title-${i}-blue`, hash: 'same', ok: false }));
  pages.push({ url: 'https://e.com/about', hash: 'same', ok: false });
  const { templates, selected } = pickSamples(pages, { limit: 50, perTemplate: 2 });
  assert.equal(templates.length, 2);
  assert.equal(selected.length, 3);
});

test('path templates collapse ids and slugs', () => {
  assert.equal(pathTemplate('https://e.com/p/123'), '/p/:id');
  assert.equal(pathTemplate('https://e.com/blog/my-first-post'), '/blog/:slug');
  assert.equal(pathTemplate('https://e.com/pricing'), '/pricing');
  assert.equal(pathTemplate('https://e.com/'), '/');
});

test('nav links are same-origin pages only', () => {
  const html = `<header><nav><a href="/pricing">p</a><a href="https://evil.com/x">e</a><a href="/a.pdf">pdf</a>
    <a href="mailto:a@b.c">m</a><a href="/docs/?x=1#top">d</a><a href="/login">l</a><a href="/pricing/">dup</a></nav></header>`;
  assert.deepEqual(extractNavLinks(html, 'https://e.com/'), ['https://e.com/pricing', 'https://e.com/docs']);
  assert.equal(normalizePageUrl('//evil.com/a', 'https://e.com/'), null);
  assert.equal(normalizePageUrl('javascript:alert(1)', 'https://e.com/'), null);
});

// ---- profiles --------------------------------------------------------------

const el = (o) => ({
  tag: 'div', classList: '', role: '', hasText: true, width: 100, height: 40, color: 'rgb(20, 20, 20)', backgroundColor: 'rgba(0, 0, 0, 0)',
  borderColor: 'rgb(0, 0, 0)', borderWidth: '0px', borderRadius: '0px', boxShadow: 'none', fontSize: '16px', fontWeight: '400',
  paddingTop: '0px', paddingRight: '0px', paddingBottom: '0px', paddingLeft: '0px', marginTop: '0px', marginBottom: '0px', gap: 'normal', fontFamily: 'Inter, sans-serif',
  ...o,
});
const btn = (bg, extra = {}) => el({
  tag: 'button', backgroundColor: bg, color: 'rgb(255, 255, 255)', borderRadius: '8px', paddingTop: '12px', paddingBottom: '12px', paddingLeft: '20px', paddingRight: '20px', fontSize: '14px', fontWeight: '600', ...extra,
});

test('profilePage inventories components, colours, sizes and spacing', () => {
  const p = profilePage([
    btn('rgb(79, 70, 229)'), btn('rgb(79, 70, 229)'), btn('rgb(79, 70, 229)'),
    el({ tag: 'input', borderWidth: '1px', borderColor: 'rgb(200, 200, 200)', borderRadius: '6px' }),
    el({ tag: 'nav' }),
    el({ tag: 'span', classList: 'badge', height: 20, backgroundColor: 'rgb(220, 252, 231)' }),
    el({ classList: 'card', boxShadow: 'rgba(0,0,0,0.1) 0px 4px 8px', borderRadius: '12px', backgroundColor: 'rgb(255, 255, 255)' }),
    el({ width: 0, height: 0 }),
  ], { url: 'https://e.com/' });
  const byKind = Object.groupBy(p.variants, (v) => v.kind);
  assert.equal(byKind.button.length, 1);
  assert.equal(byKind.button[0].count, 3);
  assert.ok(byKind.input && byKind.nav && byKind.badge && byKind.card);
  assert.equal(p.colors['#4f46e5'], 3);
  assert.equal(p.sizes[14], 3);
  assert.equal(p.spacing[12], 6 + 0 * 1);
  assert.equal(p.fonts.Inter > 0, true);
  assert.equal(p.elements, 8);
  assert.equal(kindOf(el({ tag: 'p' })), null);
  assert.equal(styleOf(btn('rgb(1, 2, 3)')).fontWeight, 600);
});

// ---- clustering ------------------------------------------------------------

const S = (o = {}) => ({
  bg: '#4f46e5', color: '#ffffff', border: null, radius: 8, pad: [12, 20, 12, 20], fontSize: 14, fontWeight: 600, shadow: false, ...o,
});
const V = (style, count, pages = ['p1']) => ({ style, count, pages });

test('near-duplicate styles merge, distinct ones do not', () => {
  assert.ok(nearDuplicate(S(), S({ bg: '#4f46e6', radius: 9, pad: [13, 20, 12, 21] })));
  assert.ok(!nearDuplicate(S(), S({ bg: '#dc2626' })));
  assert.ok(!nearDuplicate(S(), S({ radius: 16 })));
  assert.ok(!nearDuplicate(S(), S({ fontSize: 18 })));
  assert.ok(!nearDuplicate(S(), S({ shadow: true })));
  assert.ok(nearDuplicate(S({ radius: 999 }), S({ radius: 9999 })), 'pill radii are one radius');
});

test('7 styles: 3 core cover 94%, 4 are one-offs', () => {
  const variants = [
    V(S(), 60, ['a', 'b', 'c']),
    V(S({ bg: '#ffffff', color: '#111111', border: { w: 1, color: '#cccccc' } }), 24, ['a', 'b']),
    V(S({ bg: '#111111' }), 10, ['a']),
    V(S({ bg: '#dc2626' }), 2, ['c']),
    V(S({ radius: 24 }), 2, ['b']),
    V(S({ fontSize: 20 }), 1, ['c']),
    V(S({ bg: '#16a34a' }), 1, ['a']),
  ];
  const r = clusterVariants(variants, { kind: 'button' });
  assert.equal(r.total, 7);
  assert.equal(r.core, 3);
  assert.equal(r.oneOffs, 4);
  assert.equal(Math.round(r.coverage * 100), 94);
  assert.equal(r.sentence, '7 button styles; these 3 cover 94% of uses; these 4 are one-offs');
  assert.deepEqual(r.clusters.map((c) => c.role), ['core', 'core', 'core', 'one-off', 'one-off', 'one-off', 'one-off']);
});

test('a drifting style folds into its neighbour and its pages are unioned', () => {
  const r = clusterVariants([V(S(), 10, ['a', 'b']), V(S({ radius: 9 }), 3, ['c']), V(S({ bg: '#4f46e6' }), 2, ['a', 'd'])], { kind: 'button' });
  assert.equal(r.total, 1);
  assert.equal(r.clusters[0].count, 15);
  assert.equal(r.clusters[0].members, 3);
  assert.equal(r.clusters[0].pages, 4);
  assert.equal(r.sentence, '1 button style covers 100% of uses');
});

test('an empty kind says so', () => {
  const r = clusterVariants([], { kind: 'badge' });
  assert.equal(r.total, 0);
  assert.equal(r.sentence, 'No badge styles found');
});

test('buildInventory counts uses and pages across profiles', () => {
  const mk = (url, count) => ({ url, variants: [{ kind: 'button', key: 'k1', style: S(), count }] });
  const inv = buildInventory([mk('a', 2), mk('b', 5)]);
  assert.equal(inv.button.clusters[0].count, 7);
  assert.equal(inv.button.clusters[0].pages, 2);
  assert.equal(inv.card.total, 0);
});

// ---- tokens and inconsistencies --------------------------------------------

function profileFor(url, extra = {}) {
  return {
    url,
    colors: { '#4f46e5': 40, '#ffffff': 200, '#111111': 120 },
    sizes: { 14: 30, 16: 80, 24: 10 },
    spacing: { 8: 50, 16: 40, 24: 20 },
    radii: { 8: 10 },
    variants: [],
    ...extra,
  };
}

test('merged tokens carry a confidence that rises with page coverage', () => {
  const profiles = Array.from({ length: 10 }, (_, i) => profileFor(`p${i}`, i === 0 ? { colors: { '#4f46e5': 40, '#ffffff': 200, '#111111': 120, '#ff00aa': 5 } } : {}));
  const t = mergeTokens(profiles);
  const indigo = t.colors.find((c) => c.hex === '#4f46e5');
  assert.equal(indigo.pages, 10);
  assert.ok(indigo.confidence > 0.8);
  const pink = t.colors.find((c) => c.hex === '#ff00aa');
  assert.ok(!pink, 'a colour on one page of ten is not a token');
  assert.equal(t.spacing.base, 8);
  assert.deepEqual(t.sizes.map((s) => s.value), [14, 16, 24]);
  assert.ok(confidenceOf({ pages: 10, total: 10, share: 0.2 }) <= 1);
  assert.ok(confidenceOf({ pages: 1, total: 10, share: 0.001 }) < 0.25);
});

test('near-identical colours merge into one token', () => {
  const profiles = [profileFor('a', { colors: { '#4f46e5': 20, '#4f46e6': 20 } }), profileFor('b', { colors: { '#4f46e5': 20 } })];
  const t = mergeTokens(profiles);
  assert.equal(t.colors.length, 1);
  assert.equal(t.colors[0].merged, 2);
});

test('base unit detection prefers the grid most values sit on', () => {
  assert.equal(detectBase([{ value: 8, uses: 5 }, { value: 16, uses: 5 }, { value: 24, uses: 5 }]), 8);
  assert.equal(detectBase([{ value: 4, uses: 9 }, { value: 12, uses: 9 }, { value: 20, uses: 2 }]), 4);
});

test('off-token colours, spacing and type sizes are found per page', () => {
  const clean = Array.from({ length: 9 }, (_, i) => profileFor(`p${i}`));
  const messy = profileFor('messy', {
    colors: { '#4f46e5': 10, '#e11d48': 30 },
    spacing: { 8: 10, 13: 20, 7: 5 },
    sizes: { 16: 10, 17: 20, 31: 4 },
  });
  const profiles = [...clean, messy];
  const tokens = mergeTokens(profiles);
  const inc = findInconsistencies(profiles, tokens);
  const row = inc.pages.find((p) => p.url === 'messy');
  assert.ok(row.colors.examples.some((e) => e.value === '#e11d48'));
  assert.equal(row.colors.off, 1);
  assert.ok(row.spacing.examples.some((e) => e.value === 13 && e.nearest === 16));
  assert.ok(row.type.examples.some((e) => e.value === 17 && e.nearest === 16));
  assert.equal(inc.pages.find((p) => p.url === 'p0').score, 0);
  assert.equal(inc.worst[0].url, 'messy');
  assert.ok(inc.offenders.colors.some((o) => o.value === '#e11d48' && o.pages === 1));
});

// vercel.com and linear.app, 20 pages each: the status pink #bd2864 on 6 pages,
// 14px spacing on 7 and 1px hairlines everywhere were reported as the top
// "inconsistencies". Values a site uses on many pages are its system; only
// one-offs count.
test('site-wide values and hairlines are not inconsistencies; one-offs still are', () => {
  const profiles = Array.from({ length: 20 }, (_, i) => profileFor(`https://vercel.com/p${i}`, {
    colors: { '#4f46e5': 40, '#ffffff': 200, '#111111': 120, ...(i < 6 ? { '#bd2864': 14 } : {}), ...(i === 9 ? { '#00ff05': 16 } : {}) },
    spacing: { 8: 50, 16: 40, 24: 20, 1: 30, ...(i < 7 ? { 14: 80 } : {}), ...(i === 9 ? { 13: 20 } : {}) },
  }));
  const inc = findInconsistencies(profiles, mergeTokens(profiles));
  const colorOff = inc.offenders.colors.map((o) => o.value);
  const spacingOff = inc.offenders.spacing.map((o) => o.value);
  assert.ok(!colorOff.includes('#bd2864'), colorOff.join(' '));
  assert.ok(colorOff.includes('#00ff05'));
  assert.ok(!spacingOff.includes(14) && !spacingOff.includes(1), spacingOff.join(' '));
  assert.ok(spacingOff.includes(13));
  assert.equal(inc.worst[0].url, 'https://vercel.com/p9');
});

// ---- report, snapshot, plan -----------------------------------------------

function sampleReport() {
  const profiles = Array.from({ length: 12 }, (_, i) => profileFor(`https://e.com/p${i}`, {
    variants: [
      { kind: 'button', key: 'a', style: S(), count: 8 },
      { kind: 'button', key: 'b', style: S({ bg: '#dc2626' }), count: i === 3 ? 1 : 0 },
    ].filter((v) => v.count),
    fonts: { Inter: 100 },
    ...(i === 3 ? { spacing: { 8: 5, 13: 9 } } : {}),
  }));
  const shots = { 'https://e.com/p0': 0, 'https://e.com/p3': 1 };
  return buildReport(profiles, { url: 'https://e.com/', shots, templates: [{ id: 't', pages: 12 }], crawl: { ok: 12 } });
}

test('the report ties clusters to screenshots and scores consistency', () => {
  const r = sampleReport();
  assert.equal(r.pages, 12);
  assert.equal(r.inventory.button.total, 2);
  assert.equal(r.inventory.button.clusters[0].shot, 0);
  assert.equal(r.inventory.button.clusters[1].shot, 1);
  assert.ok(r.consistency <= 100 && r.consistency > 80);
  assert.equal(r.inconsistencies.pages.length, 12);
  assert.ok(JSON.stringify(r).length < 1_500_000);
});

test('the deep snapshot has the fields the Vault pages read and fits the 64 KB limit', () => {
  const r = sampleReport();
  const snap = deepSnapshot(r, { fonts: [{ family: 'Inter', count: 100 }], capturedAt: '2026-11-11T00:00:00Z' });
  assert.equal(snap.v, 1);
  assert.equal(snap.kind, 'deep');
  assert.equal(snap.roles.primary, '#4f46e5');
  assert.equal(snap.roles.fontBody, 'Inter');
  assert.deepEqual(snap.spacing.scale, [8, 16, 24]);
  assert.ok(snap.tokens['color.1'].confidence > 0);
  assert.ok(Buffer.byteLength(JSON.stringify(snap)) < 64 * 1024);
});

test('the cleanup plan is markdown with every section', () => {
  const md = cleanupPlanMarkdown(sampleReport(), { host: 'e.com' });
  for (const h of ['# Design cleanup plan: e.com', '## 1. Fix the worst pages first', '## 2. Colours', '## 3. Spacing', '## 4. Type sizes', '## 5. Components', '### Buttons', '## 6. Tokens to adopt']) {
    assert.ok(md.includes(h), h);
  }
  assert.match(md, /Keep: bg #4f46e5/);
  assert.match(md, /Merge into the closest kept style: bg #dc2626/);
  assert.match(md, /\| 13px \| 16px \|/);
});
