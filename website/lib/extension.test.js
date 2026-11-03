// The Chrome extension's pure functions: colour maths, the page analyser, the
// formatters and the API client (with a fake fetch and fake storage).
// Run with: node --test website/lib/*.test.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, deltaE, inkOn, isChromatic, normalizeColor, parseCssColor } from '../../chrome-extension/lib/color.js';
import {
  analyzeFonts, analyzeRadii, analyzeSpacing, analyzeSizes, buildPreview, contrastGrade, detectScale,
  displayFont, isUsable, naturalBreakCluster, normalizeFont,
} from '../../chrome-extension/lib/analyze.js';
import {
  cleanUrl, hostOf, isPreviewableUrl, isSavableUrl, percent, projectLink, toCssVariables, toPaletteText, tokenChips,
} from '../../chrome-extension/lib/format.js';
import {
  checkKey, clearKey, describeFailure, loadKey, looksLikeKey, saveKey, saveToProjects,
} from '../../chrome-extension/lib/api.js';

const KEY = `dlx_${'a'.repeat(43)}`;

// ---- colour -----------------------------------------------------------

test('parseCssColor reads rgb, rgba, slash alpha and hex', () => {
  assert.deepEqual(parseCssColor('rgb(10, 20, 30)'), { r: 10, g: 20, b: 30, a: 1 });
  assert.deepEqual(parseCssColor('rgba(10, 20, 30, 0.5)'), { r: 10, g: 20, b: 30, a: 0.5 });
  assert.deepEqual(parseCssColor('rgb(10 20 30 / 25%)'), { r: 10, g: 20, b: 30, a: 0.25 });
  assert.equal(parseCssColor('#fff').r, 255);
  assert.equal(parseCssColor('oklch(0.5 0.1 200)'), null);
  assert.equal(parseCssColor(null), null);
});

test('normalizeColor composites translucent colours and drops invisible ones', () => {
  assert.equal(normalizeColor('rgb(138, 79, 224)'), '#8a4fe0');
  assert.equal(normalizeColor('rgba(0, 0, 0, 0.5)', '#ffffff'), '#808080');
  assert.equal(normalizeColor('rgba(0, 0, 0, 0.01)'), null);
  assert.equal(normalizeColor('not a colour'), null);
});

test('deltaE is zero for equal colours and large across hues', () => {
  assert.equal(deltaE('#8a4fe0', '#8a4fe0'), 0);
  assert.ok(deltaE('#ffffff', '#fefefe') < 1);
  assert.ok(deltaE('#8a4fe0', '#d4f56b') > 30);
  assert.equal(deltaE('#8a4fe0', 'nope'), Infinity);
});

test('isChromatic follows the engine: saturated and not near black or white', () => {
  assert.equal(isChromatic('#8a4fe0'), true);
  assert.equal(isChromatic('#f2f2f4'), false);
  assert.equal(isChromatic('#1b1d3a'), true);
  assert.equal(isChromatic('#808080'), false);
  assert.equal(isChromatic('#000000'), false);
});

test('contrastRatio and inkOn', () => {
  assert.ok(Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 0.01);
  assert.equal(inkOn('#1b1d3a'), '#ffffff');
  assert.equal(inkOn('#d4f56b'), '#1b1d3a');
});

// ---- the analyser -------------------------------------------------------

const rgb = (hex) => {
  const c = parseCssColor(hex);
  return `rgb(${c.r}, ${c.g}, ${c.b})`;
};

function fixture() {
  const body = (extra) => ({ bg: null, c: rgb('#1c1f3b'), ff: 'Inter, sans-serif', fs: 16, k: 200, a: 0, br: 0, sp: [8, 16], i: 0, h: 0, ...extra });
  return [
    // A big grey surface and a white page.
    body({ bg: rgb('#f2f2f4'), a: 600000, k: 0 }),
    body({ bg: rgb('#ffffff'), a: 1500000, k: 0 }),
    // A navy hero.
    body({ bg: rgb('#1b1d3a'), c: rgb('#ffffff'), a: 400000, h: 1, ff: '"Plus Jakarta Sans", sans-serif', fs: 48, k: 60, sp: [16, 32] }),
    // Purple buttons: small area, but interactive.
    ...Array.from({ length: 4 }, () => body({ bg: rgb('#8a4fe0'), c: rgb('#ffffff'), a: 9000, i: 1, br: 999, k: 12, sp: [8, 16, 24] })),
    // Body copy.
    ...Array.from({ length: 6 }, () => body({ k: 400, sp: [8, 16, 24, 32], br: 12 })),
  ];
}

test('buildPreview picks the purple button as primary, not the big grey surface', () => {
  const p = buildPreview({ url: 'https://example.com/', title: 'Example', rootBackground: rgb('#ffffff') }, fixture());
  assert.equal(p.roles.primary, '#8a4fe0');
  assert.equal(p.roles.background, '#ffffff');
  assert.equal(p.roles.text, '#1c1f3b');
  assert.ok(p.palette.length >= 4);
  assert.ok(p.palette.every((c) => /^#[0-9a-f]{6}$/.test(c.hex)));
  assert.equal(p.fonts.body, 'inter');
  assert.equal(p.fonts.heading, 'plus jakarta sans');
  assert.ok([4, 8].includes(p.spacing.base));
  assert.ok(p.radii.includes(12));
  assert.equal(p.contrast.grade, 'AAA');
  assert.equal(p.dark, false);
  assert.equal(isUsable(p), true);
});

test('buildPreview is deterministic and handles empty input', () => {
  const a = buildPreview({ rootBackground: rgb('#ffffff') }, fixture());
  const b = buildPreview({ rootBackground: rgb('#ffffff') }, fixture());
  assert.deepEqual(a, b);
  const empty = buildPreview({}, []);
  assert.equal(empty.sampled, 0);
  assert.equal(isUsable(empty), false);
  assert.equal(empty.roles.primary, null);
  assert.equal(buildPreview(null, null).palette.length, 1); // just the backdrop
});

test('near-identical colours merge into one swatch', () => {
  const s = (hex, a) => ({ bg: rgb(hex), c: null, ff: '', fs: 16, k: 0, a, br: 0, sp: [], i: 0, h: 0 });
  const p = buildPreview({ rootBackground: rgb('#ffffff') }, [s('#8a4fe0', 5000), s('#8b4fe1', 4000), s('#8a50e0', 3000), s('#d4f56b', 1000)]);
  const purples = p.palette.filter((c) => deltaE(c.hex, '#8a4fe0') < 5);
  assert.equal(purples.length, 1);
});

test('dark pages are detected from the backdrop', () => {
  const p = buildPreview({ rootBackground: rgb('#0b0b14') }, fixture());
  assert.equal(p.dark, true);
  assert.equal(p.roles.background, '#0b0b14');
});

test('faint colours below the alpha floor never reach the palette', () => {
  const s = [{ bg: 'rgba(255, 0, 0, 0.01)', c: null, ff: '', fs: 16, k: 0, a: 900000, br: 0, sp: [], i: 0, h: 0 }, ...fixture()];
  const p = buildPreview({ rootBackground: rgb('#ffffff') }, s);
  assert.ok(!p.palette.some((c) => c.hex === '#ff0000'));
});

test('normalizeFont matches the engine: first family, lowercase, no generics', () => {
  assert.equal(normalizeFont('"Inter Variable", system-ui, sans-serif'), 'inter');
  assert.equal(normalizeFont("'Plus Jakarta Sans', sans-serif"), 'plus jakarta sans');
  assert.equal(normalizeFont('system-ui, sans-serif'), null);
  assert.equal(normalizeFont('-apple-system'), null);
  assert.equal(normalizeFont(undefined), null);
  assert.equal(displayFont('plus jakarta sans'), 'Plus Jakarta Sans');
});

test('analyzeFonts weights by text and finds a separate heading font', () => {
  const f = analyzeFonts([
    { ff: 'Inter', k: 900, h: 0 }, { ff: 'Lora, serif', k: 100, h: 1 }, { ff: 'sans-serif', k: 500, h: 0 },
  ]);
  assert.equal(f.body, 'inter');
  assert.equal(f.heading, 'lora');
  assert.equal(f.families[0].share, 0.9);
});

test('analyzeSizes keeps sizes that carry at least 1% of the text', () => {
  assert.deepEqual(analyzeSizes([{ fs: 16, k: 900 }, { fs: 32, k: 90 }, { fs: 70, k: 1 }, { fs: 3, k: 500 }]), [16, 32]);
});

test('naturalBreakCluster and detectScale find a 4px or 8px base', () => {
  assert.deepEqual(naturalBreakCluster([4, 8, 12, 16, 24, 32, 48]).length > 0, true);
  assert.equal(detectScale([8, 16, 24, 32, 48]).base, 4); // 4 and 8 tie; the engine keeps the first
  assert.equal(detectScale([4, 8, 12, 20, 28]).base, 4);
  assert.equal(detectScale([7, 11, 13, 17, 19]).base, null);
  assert.equal(detectScale([8, 16]).base, null);
});

test('analyzeSpacing ignores values seen once', () => {
  const s = analyzeSpacing([{ sp: [8, 16, 24, 999] }, { sp: [8, 16, 24, 32] }, { sp: [8, 16, 24, 32, 48] }, { sp: [32, 48] }]);
  assert.ok(s.scale.length > 0);
  assert.ok(!s.scale.includes(999));
});

test('analyzeRadii returns the most used radii in order', () => {
  assert.deepEqual(analyzeRadii([{ br: 8 }, { br: 8 }, { br: 8 }, { br: 22 }, { br: 22 }, { br: 4 }, { br: 0 }]), [4, 8, 22]);
});

test('contrastGrade thresholds', () => {
  assert.equal(contrastGrade(3), 'Fail');
  assert.equal(contrastGrade(4.5), 'AA');
  assert.equal(contrastGrade(7), 'AAA');
});

// ---- formatters ---------------------------------------------------------

test('hostOf, isPreviewableUrl and isSavableUrl', () => {
  assert.equal(hostOf('https://www.stripe.com/pricing'), 'stripe.com');
  assert.equal(hostOf('nope'), '');
  assert.equal(isPreviewableUrl('http://localhost:3000/'), true);
  assert.equal(isPreviewableUrl('chrome://extensions'), false);
  assert.equal(isPreviewableUrl('file:///a.html'), false);
  assert.equal(isSavableUrl('https://example.com/a?b=1'), true);
  assert.equal(isSavableUrl('http://localhost:3000/'), false);
  assert.equal(isSavableUrl('http://127.0.0.1/'), false);
  assert.equal(isSavableUrl('http://[::1]/'), false);
  assert.equal(isSavableUrl('http://intranet.internal/'), false);
  assert.equal(isSavableUrl('chrome://settings'), false);
});

test('cleanUrl drops the fragment and credentials but keeps the query', () => {
  assert.equal(cleanUrl('https://user:pw@example.com/a?b=1#top'), 'https://example.com/a?b=1');
});

test('toCssVariables names roles first and lists the rest', () => {
  const p = buildPreview({ rootBackground: rgb('#ffffff') }, fixture());
  const css = toCssVariables(p);
  assert.match(css, /^:root \{/);
  assert.match(css, /--color-primary: #8a4fe0;/);
  assert.match(css, /--color-background: #ffffff;/);
  assert.match(css, /--font-heading: "plus jakarta sans";/);
  assert.match(css, /--font-body: inter;/);
  assert.match(css, /--space-base: [48]px;/);
  // A role colour is not repeated in the numbered list.
  assert.equal((css.match(/#8a4fe0/g) || []).length, 1);
  assert.equal(toCssVariables(null), '');
});

test('font names cannot break out of the CSS declaration', () => {
  const css = toCssVariables({ roles: {}, palette: [], fonts: { heading: 'evil"; } body { x: y', body: 'a' }, spacing: {}, radii: [], sizes: [] });
  assert.ok(!css.includes('"; }'));
  assert.ok(!css.includes('{ x'));
});

test('toPaletteText, percent, tokenChips and projectLink', () => {
  const p = buildPreview({ rootBackground: rgb('#ffffff') }, fixture());
  assert.equal(toPaletteText(p).split('\n').length, p.palette.length);
  assert.equal(percent(0), '');
  assert.equal(percent(0.004), '<1%');
  assert.equal(percent(0.424), '42%');
  const chips = tokenChips(p);
  assert.ok(chips.some((c) => c.label === 'Spacing base'));
  assert.equal(projectLink('https://designlang.app/', 'abc def'), 'https://designlang.app/projects/view?id=abc%20def');
});

// ---- the API client -----------------------------------------------------

function fakeStorage() {
  const data = {};
  return {
    data,
    async get(k) { return k in data ? { [k]: data[k] } : {}; },
    async set(o) { Object.assign(data, o); },
    async remove(k) { delete data[k]; },
  };
}

function fakeFetch(status, body, seen = []) {
  return async (url, init) => {
    seen.push({ url, init });
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
}

test('keys: validated before they are stored, and read back only when valid', async () => {
  const st = fakeStorage();
  assert.equal(looksLikeKey(KEY), true);
  assert.equal(looksLikeKey('dlk_' + 'a'.repeat(43)), false); // a Brand Context key is not an extension key
  assert.equal(looksLikeKey('dlx_short'), false);
  await assert.rejects(() => saveKey(st, 'nope'));
  assert.equal(await loadKey(st), null);
  await saveKey(st, `  ${KEY}\n`);
  assert.equal(await loadKey(st), KEY);
  st.data.designlangKey = 'tampered';
  assert.equal(await loadKey(st), null);
  await saveKey(st, KEY);
  await clearKey(st);
  assert.equal(await loadKey(st), null);
});

test('saveToProjects sends the cleaned url with the bearer key and maps the answer', async () => {
  const seen = [];
  const res = await saveToProjects(KEY, 'https://example.com/pricing#plans', {
    fetchImpl: fakeFetch(201, { project: { id: 'p1', name: 'example.com' }, created: true, duplicate: false, used: 1, limit: 3 }, seen),
  });
  assert.equal(res.ok, true);
  assert.equal(res.projectId, 'p1');
  assert.equal(res.created, true);
  assert.equal(res.used, 1);
  assert.equal(seen[0].url, 'https://api.designlang.app/api/extension/save');
  assert.equal(seen[0].init.method, 'POST');
  assert.equal(seen[0].init.headers.authorization, `Bearer ${KEY}`);
  assert.deepEqual(JSON.parse(seen[0].init.body), { url: 'https://example.com/pricing' });
});

test('saveToProjects refuses pages that cannot be saved without calling the network', async () => {
  const seen = [];
  const res = await saveToProjects(KEY, 'http://localhost:3000/', { fetchImpl: fakeFetch(200, {}, seen) });
  assert.equal(res.ok, false);
  assert.equal(seen.length, 0);
});

test('saveToProjects turns API refusals into plain messages', async () => {
  const quota = await saveToProjects(KEY, 'https://example.com/', { fetchImpl: fakeFetch(402, { code: 'quota', error: 'x' }) });
  assert.equal(quota.ok, false);
  assert.match(quota.error, /credits/);
  const bad = await saveToProjects(KEY, 'https://example.com/', { fetchImpl: fakeFetch(401, { code: 'invalid_key' }) });
  assert.equal(bad.status, 401);
  assert.match(bad.error, /not valid/);
  const down = await saveToProjects(KEY, 'https://example.com/', { fetchImpl: async () => { throw new Error('offline'); } });
  assert.equal(down.ok, false);
  assert.match(down.error, /Could not reach/);
  const odd = await saveToProjects(KEY, 'https://example.com/', { fetchImpl: fakeFetch(200, {}) });
  assert.equal(odd.ok, false);
});

test('checkKey rejects malformed keys locally and reads the plan', async () => {
  const seen = [];
  assert.equal((await checkKey('nope', { fetchImpl: fakeFetch(200, {}, seen) })).ok, false);
  assert.equal(seen.length, 0);
  const ok = await checkKey(KEY, { fetchImpl: fakeFetch(200, { plan: 'pro', projects: 2, max_projects: 10 }, seen) });
  assert.deepEqual(ok, { ok: true, plan: 'pro', projects: 2, maxProjects: 10 });
  assert.equal(seen[0].url, 'https://api.designlang.app/api/extension/me');
  const no = await checkKey(KEY, { fetchImpl: fakeFetch(401, { code: 'invalid_key' }) });
  assert.equal(no.ok, false);
});

test('describeFailure falls back by status', () => {
  assert.match(describeFailure(429, null), /Slow down/);
  assert.match(describeFailure(503, null), /unavailable/);
  assert.match(describeFailure(0, null), /Could not reach/);
  assert.equal(describeFailure(400, { error: 'Bad thing.' }), 'Bad thing.');
});
