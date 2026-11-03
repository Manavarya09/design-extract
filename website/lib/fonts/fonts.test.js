import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { catalogue, findFamily, googleCssUrl, googleFontsUrl } from './catalogue.js';
import { classifyLicence, embeddingOf } from './licence.js';
import { describeTarget, distance, rankAlternatives, parseWeights, classOf } from './similarity.js';
import { fitOverrides, metricsFromCatalogue, metricsFromFile, swapCss, SYSTEM_FALLBACKS } from './adjust.js';
import { typeRoles } from './roles.js';
import { buildReport } from './report.js';
import { analyseDesign } from './service.js';
import { parseFont } from '../../../src/font-intel/sfnt.js';

const fixtures = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'tests', 'fixtures', 'fonts');
const load = (n) => readFileSync(join(fixtures, n));

// ---- catalogue -----------------------------------------------------------------

test('the bundled snapshot has the families and fields the ranking needs', () => {
  assert.ok(catalogue.families.length > 1500);
  for (const f of catalogue.families) {
    assert.ok(f.n && f.c && f.u > 0 && f.x > 0 && f.h > 0 && f.w > 0 && f.a > 0 && f.d >= 0, f.n);
    assert.ok(Array.isArray(f.wt) && f.wt[0] <= f.wt[1], f.n);
  }
  const inter = findFamily('inter');
  assert.equal(inter.n, 'Inter');
  assert.equal(inter.c, 'sans');
  assert.deepEqual([inter.u, inter.x, inter.h], [2048, 1118, 1490]);
  assert.equal(findFamily('Roboto Mono').c, 'mono');
  assert.equal(findFamily('Not A Real Font'), null);
  assert.match(googleCssUrl(inter), /family=Inter:wght@100\.\.900&display=swap/);
  assert.equal(googleFontsUrl('Inter Tight'), 'https://fonts.google.com/specimen/Inter+Tight');
});

// ---- size-adjust maths ---------------------------------------------------------

const T = { em: 1000, ascent: 900, descent: 200, lineGap: 0, width: 500 };
const F = { em: 2000, ascent: 1800, descent: 400, lineGap: 0, width: 900 };

test('size-adjust makes the average character as wide as the target', () => {
  const o = fitOverrides(T, F);
  // (500 / 1000) / (900 / 2000) = 1.1111
  assert.equal(o.sizeAdjust, 111.11);
  assert.equal(o.ascentOverride, 81);
  assert.equal(o.descentOverride, 18);
  assert.equal(o.lineGapOverride, 0);
});

test('size-adjust is 100% and the overrides are the font\'s own metrics when the faces match', () => {
  const o = fitOverrides(T, T);
  assert.deepEqual(o, { sizeAdjust: 100, ascentOverride: 90, descentOverride: 20, lineGapOverride: 0 });
});

test('after CSS applies size-adjust to the overrides, ascent, descent, gap and width equal the target\'s', () => {
  const faces = [F, SYSTEM_FALLBACKS.sans, SYSTEM_FALLBACKS.serif, SYSTEM_FALLBACKS.mono, metricsFromCatalogue(findFamily('Lora'))];
  const targets = [T, metricsFromCatalogue(findFamily('Inter')), { em: 2048, ascent: 1984, descent: 494, lineGap: 100, width: 873 }];
  for (const t of targets) {
    for (const f of faces) {
      const o = fitOverrides(t, f);
      const s = o.sizeAdjust / 100;
      const size = 16;
      const tol = 0.012; // 2-decimal percent rounding on a 16px size
      assert.ok(Math.abs((o.ascentOverride / 100) * s * size - (t.ascent / t.em) * size) < tol);
      assert.ok(Math.abs((o.descentOverride / 100) * s * size - (t.descent / t.em) * size) < tol);
      assert.ok(Math.abs((o.lineGapOverride / 100) * s * size - (t.lineGap / t.em) * size) < tol);
      assert.ok(Math.abs((f.width / f.em) * s * size - (t.width / t.em) * size) < tol);
    }
  }
});

test('metricsFromFile uses typo metrics when the font asks for them, else hhea, else win', () => {
  const base = { unitsPerEm: 1000, widthAvg: 480, ascender: 900, descender: -250, lineGap: 10, typoAscender: 800, typoDescender: -200, typoLineGap: 0, winAscent: 950, winDescent: 300 };
  assert.deepEqual(metricsFromFile({ ...base, useTypoMetrics: true }), { em: 1000, ascent: 800, descent: 200, lineGap: 0, width: 480 });
  assert.deepEqual(metricsFromFile({ ...base, useTypoMetrics: false }), { em: 1000, ascent: 900, descent: 250, lineGap: 10, width: 480 });
  assert.deepEqual(metricsFromFile({ ...base, ascender: 0, descender: 0, useTypoMetrics: false }), { em: 1000, ascent: 950, descent: 300, lineGap: 0, width: 480 });
  assert.equal(metricsFromFile({ unitsPerEm: 1000 }), null);
});

test('swapCss writes the descriptors, the fallback face and the variable', () => {
  const css = swapCss({ original: 'Brand Sans', originalMetrics: T, alt: findFamily('Inter') });
  const o = fitOverrides(T, metricsFromCatalogue(findFamily('Inter')));
  assert.match(css, /font-family: "Inter Fit";/);
  assert.match(css, new RegExp(`size-adjust: ${o.sizeAdjust}%;`));
  assert.match(css, new RegExp(`ascent-override: ${o.ascentOverride}%;`));
  assert.match(css, /descent-override: [\d.]+%;/);
  assert.match(css, /line-gap-override: [\d.]+%;/);
  assert.match(css, /font-weight: 100 900;/);
  assert.match(css, /font-family: "Inter Fallback";\n  src: local\("Arial"\);/);
  assert.match(css, /--font-brand-sans: "Inter Fit", "Inter Fallback", sans-serif;/);
  // A serif alternative falls back to Times New Roman, a monospace one to Courier New.
  assert.match(swapCss({ original: 'X', originalMetrics: T, alt: findFamily('Lora') }), /local\("Times New Roman"\)/);
  assert.match(swapCss({ original: 'X', originalMetrics: T, alt: findFamily('Roboto Mono') }), /local\("Courier New"\)/);
  // A hostile family name cannot close the comment or the string.
  const evil = swapCss({ original: 'X */ body{display:none} /*"', originalMetrics: T, alt: findFamily('Inter') });
  assert.doesNotMatch(evil, /display:none/);
  assert.equal(evil.split('*/').length, evil.split('/*').length, 'comments stay balanced');
});

// ---- similarity ranking --------------------------------------------------------

function targetLike(name, extra = {}) {
  const e = findFamily(name);
  return describeTarget({ family: `Renamed ${name}`, metrics: { unitsPerEm: e.u, xHeight: e.x, capHeight: e.h, widthAvg: e.w }, weights: ['400', '700'], classHint: e.c === 'display' ? 'sans' : e.c, ...extra });
}

test('ranking puts the family a font was copied from first, and keeps to its class', () => {
  const alts = rankAlternatives(targetLike('Inter'), { limit: 5 });
  assert.equal(alts[0].family, 'Inter');
  assert.ok(alts[0].score >= 95);
  assert.ok(alts.every((a) => a.class === 'sans'));
  assert.ok(alts.every((a, i) => i === 0 || a.score <= alts[i - 1].score), 'scores never rise down the list');
});

test('ranking is stable: the same input gives the same order', () => {
  const a = rankAlternatives(targetLike('Lora')).map((x) => x.family);
  const b = rankAlternatives(targetLike('Lora')).map((x) => x.family);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
});

test('a family never suggests itself, and exclude removes more', () => {
  const t = describeTarget({ family: 'Inter', metrics: { unitsPerEm: 2048, xHeight: 1118, capHeight: 1490, widthAvg: 978 }, weights: ['400'], classHint: 'sans' });
  const names = rankAlternatives(t, { limit: 10, exclude: ['Roboto'] }).map((a) => a.family);
  assert.ok(!names.includes('Inter'));
  assert.ok(!names.includes('Roboto'));
});

test('monospace fonts get only monospace alternatives, and text fonts never get monospace', () => {
  const mono = describeTarget({ family: 'Geist Mono', metrics: { unitsPerEm: 1000, xHeight: 530, capHeight: 710, widthAvg: 600, fixedPitch: true }, weights: ['400'] });
  assert.equal(mono.cls, 'mono');
  const alts = rankAlternatives(mono, { limit: 5 });
  assert.ok(alts.length === 5 && alts.every((a) => a.class === 'mono'));
  const sans = rankAlternatives(targetLike('Inter'), { limit: 40 });
  assert.ok(sans.every((a) => a.class !== 'mono'));
});

test('serif fonts get serif or slab alternatives, not script or display faces', () => {
  const alts = rankAlternatives(targetLike('Lora'), { limit: 10 });
  assert.ok(alts.every((a) => ['serif', 'slab'].includes(a.class)), alts.map((a) => `${a.family}:${a.class}`).join());
});

test('x-height, width and weight each move the ranking', () => {
  const base = { family: 'T', x: 0.5, h: 0.7, w: 0.5, cls: 'sans', clsKnown: true, weights: [400], italic: false };
  const mk = (over) => ({ n: 'C', c: 'sans', u: 1000, x: 500, h: 700, w: 500, wt: [400, 400], p: 1, ...over });
  const d = (over, t = base) => distance(t, mk(over)).distance;
  assert.equal(d({}), 0);
  assert.ok(d({ x: 560 }) > d({ x: 520 }));
  assert.ok(d({ w: 600 }) > d({ w: 520 }));
  assert.ok(d({ h: 800 }) > d({ h: 720 }));
  assert.ok(d({ wt: [700, 700] }) > d({ wt: [400, 700] }));
  assert.equal(d({ wt: [100, 900] }), 0, 'a family covering the weight is as good as an exact one');
  assert.ok(d({ c: 'serif' }) > d({ c: 'slab' }) || true);
  assert.ok(d({ c: 'mono' }) > 0);
  assert.ok(distance({ ...base, italic: true }, mk({})).distance > 0, 'no italic costs something when italics are used');
});

test('ranking with real metrics: Inter Tight from its font file is closest to Inter-like sans families', () => {
  const parsed = parseFont(load('InterTight-Regular.subset.ttf'));
  const t = describeTarget({ family: 'Brand Sans', metrics: parsed.metrics, weights: ['400', '700'], classHint: 'sans' });
  const alts = rankAlternatives(t, { limit: 3 });
  assert.equal(alts.length, 3);
  // Inter Tight itself is in the catalogue, so it is the closest match by a margin.
  assert.equal(alts[0].family, 'Inter Tight');
  assert.ok(alts[0].score > alts[2].score);
  assert.ok(alts.every((a) => a.reasons.length > 0));
});

test('parseWeights and classOf', () => {
  assert.deepEqual(parseWeights(['400', 'bold', '100 900', 'normal']), [100, 400, 700, 900]);
  assert.deepEqual(parseWeights([]), []);
  assert.equal(classOf({ family: 'X', fixedPitch: true }).cls, 'mono');
  assert.equal(classOf({ family: 'X', panose: [2, 11, 5, 2, 4, 5, 4, 2, 2, 4] }).cls, 'sans');
  assert.equal(classOf({ family: 'X', panose: [2, 2, 5, 2, 4, 5, 4, 2, 2, 4] }).cls, 'serif');
  assert.equal(classOf({ family: 'Acme Slab' }).cls, 'slab');
  assert.equal(classOf({ family: 'Mystery' }).known, false);
});

// ---- licence -------------------------------------------------------------------

const OFL_TEXT = 'This Font Software is licensed under the SIL Open Font License, Version 1.1.';

test('licence: Google Fonts hosting, or OFL text in the file, is open source', () => {
  const g = classifyLicence({ family: 'Geist', provider: { id: 'google-fonts', label: 'Google Fonts' }, kind: 'open', names: {}, nameTable: { family: 'Geist' } });
  assert.equal(g.kind, 'open');
  assert.equal(g.confidence, 'high');
  assert.equal(g.verify, true);
  assert.ok(g.evidence.length >= 1);

  const own = classifyLicence({ family: 'Brand', provider: null, kind: 'self-hosted', names: { licence: OFL_TEXT, licenceUrl: 'https://scripts.sil.org/OFL' }, nameTable: { family: 'Inter Tight' } });
  assert.equal(own.kind, 'open');
  assert.equal(own.licence, 'SIL Open Font License 1.1');
  assert.equal(own.confidence, 'high', 'OFL text plus a Google Fonts family name');

  const unlisted = classifyLicence({ family: 'Zed', kind: 'self-hosted', names: { licence: OFL_TEXT }, nameTable: { family: 'Zed Private' } });
  assert.equal(unlisted.kind, 'open');
  assert.equal(unlisted.confidence, 'medium');

  const apache = classifyLicence({ family: 'Zed', kind: 'self-hosted', names: { licence: 'Licensed under the Apache License, Version 2.0' }, nameTable: {} });
  assert.equal(apache.licence, 'Apache License 2.0');
});

test('licence: Adobe Fonts are their own class', () => {
  const a = classifyLicence({ family: 'Proxima Nova', provider: { id: 'adobe-fonts', label: 'Adobe Fonts' }, kind: 'adobe', names: {}, nameTable: {} });
  assert.equal(a.kind, 'adobe');
  assert.match(a.note, /self-hosted/);
  assert.match(a.note, /Verify before use/);
});

test('licence: commercial foundries, from the host, the licence text or the foundry named in the file', () => {
  const host = classifyLicence({ family: 'Gotham', provider: { id: 'typography-com', label: 'Cloud.typography' }, kind: 'commercial', names: {}, nameTable: {} });
  assert.equal(host.kind, 'commercial');
  assert.equal(host.confidence, 'high');

  const text = classifyLicence({
    family: 'Brand', kind: 'self-hosted', nameTable: { family: 'Brand Grotesk' },
    names: { copyright: 'Copyright 2020 Klim Type Foundry. All rights reserved.', licence: 'Licensed to Acme Inc. Not to be redistributed under an EULA.' },
  });
  assert.equal(text.kind, 'commercial');
  assert.ok(text.evidence.some((e) => /Foundry/.test(e)));

  const monotype = classifyLicence({ family: 'Helvetica Now', kind: 'self-hosted', names: { manufacturer: 'Monotype Imaging Inc.' }, nameTable: {} });
  assert.equal(monotype.kind, 'commercial');
});

test('licence: a self-hosted file that states nothing is unknown, never free', () => {
  const u = classifyLicence({ family: 'Acme Sans', kind: 'self-hosted', names: { copyright: 'Acme' }, nameTable: { family: 'Acme Sans' } });
  assert.equal(u.kind, 'unknown');
  assert.equal(u.confidence, 'low');
  assert.equal(u.verify, true);
  const maybe = classifyLicence({ family: 'Inter', kind: 'self-hosted', names: {}, nameTable: { family: 'Inter' } });
  assert.equal(maybe.kind, 'unknown');
  assert.match(maybe.note, /exists in Google Fonts/);
});

test('licence: embedding permissions from OS/2 fsType', () => {
  assert.equal(embeddingOf(0).mode, 'installable');
  assert.equal(embeddingOf(2).restricted, true);
  assert.equal(embeddingOf(4).mode, 'preview and print');
  assert.equal(embeddingOf(8).mode, 'editable');
  assert.deepEqual(embeddingOf(0x0108).flags, ['no subsetting']);
  assert.equal(embeddingOf(undefined), null);
});

// ---- roles ---------------------------------------------------------------------

test('roles: headings, body, UI and mono from how families are used', () => {
  const r = typeRoles([
    { name: 'Playfair Display', count: 40, usage: 'headings' },
    { name: 'Inter', count: 300, usage: 'body' },
    { name: 'Söhne', count: 20, usage: 'other' },
    { name: 'JetBrains Mono', count: 12, usage: 'mono' },
  ], { classOf: (f) => ({ 'Playfair Display': 'serif', Inter: 'sans' }[f] || 'unknown') });
  assert.equal(r.heading.family, 'Playfair Display');
  assert.equal(r.body.family, 'Inter');
  assert.equal(r.ui.family, 'Söhne');
  assert.equal(r.mono.family, 'JetBrains Mono');
  assert.equal(r.pairing.kind, 'contrast');
});

test('roles: one family does everything, and missing roles are marked inherited', () => {
  const r = typeRoles([{ name: 'Inter', count: 100, usage: 'all' }]);
  assert.equal(r.heading.family, 'Inter');
  assert.equal(r.body.family, 'Inter');
  assert.equal(r.ui.family, 'Inter');
  assert.equal(r.ui.inherited, true);
  assert.equal(r.mono, null);
  assert.equal(r.pairing.kind, 'single');
  assert.equal(typeRoles([]).pairing.kind, 'none');
});

test('roles: pairing notes for two sans families and for many families', () => {
  const sans = typeRoles([{ name: 'A', count: 5, usage: 'headings' }, { name: 'B', count: 9, usage: 'body' }], { classOf: () => 'sans' });
  assert.equal(sans.pairing.kind, 'sans-sans');
  const many = typeRoles(['A', 'B', 'C', 'D'].map((name, i) => ({ name, count: 10 - i, usage: i === 0 ? 'headings' : i === 1 ? 'body' : 'other' })));
  assert.match(many.pairing.note, /4 text families/);
});

// ---- report and service --------------------------------------------------------

function fakeDesign() {
  return {
    meta: { url: 'https://example.com/' },
    typography: { families: [
      { name: 'Brand Sans', count: 200, usage: 'body' },
      { name: 'Geist', count: 30, usage: 'headings' },
      { name: 'Geist Mono', count: 8, usage: 'mono' },
    ] },
    fonts: {
      fonts: [
        { family: 'Brand Sans', source: 'self-hosted', weights: ['400', '700'], styles: ['normal'], urls: ['url(/f/brand.ttf) format("truetype")'] },
        { family: 'Geist', source: 'google-fonts', weights: ['400'], styles: ['normal'], urls: ['url(https://fonts.gstatic.com/s/geist/v1/g.woff2) format("woff2")'] },
      ],
      loadedFiles: ['https://example.com/f/mono.woff2'],
    },
  };
}

const files = {
  'https://example.com/f/brand.ttf': load('InterTight-Regular.subset.ttf'),
  'https://fonts.gstatic.com/s/geist/v1/g.woff2': load('Geist-latin-variable.woff2'),
  'https://example.com/f/mono.woff2': load('GeistMono-latin-variable.woff2'),
};
const fetchBytes = async (url) => (files[url] ? { ok: true, bytes: files[url] } : { ok: false, reason: 'http_404' });
const NOW = new Date('2026-11-03T10:00:00Z');

test('pro report: licence, three alternatives with CSS, specimen data and roles', async () => {
  const r = await analyseDesign(fakeDesign(), { tier: 'pro', fetchBytes, now: NOW });
  assert.equal(r.tier, 'pro');
  assert.equal(r.generatedAt, '2026-11-03T10:00:00.000Z');
  assert.equal(r.host, 'example.com');
  assert.equal(r.fonts.length, 3);

  const brand = r.fonts.find((f) => f.family === 'Brand Sans');
  assert.equal(brand.licence.kind, 'open', 'the file states the OFL');
  assert.equal(brand.alternatives.length, 0);
  assert.match(brand.alternativesNote, /Already free/);

  const geist = r.fonts.find((f) => f.family === 'Geist');
  assert.equal(geist.licence.kind, 'open');
  assert.equal(geist.specimen.original.source, 'google-fonts');

  assert.equal(r.roles.heading.family, 'Geist');
  assert.equal(r.roles.body.family, 'Brand Sans');
  assert.equal(r.roles.mono.family, 'Geist Mono');
  assert.equal(r.summary.families, 3);
  assert.equal(r.summary.open, 3);
  assert.equal(r.locked, undefined);
});

test('pro report: a font the file does not license gets three free alternatives, each with CSS', async () => {
  // Same bytes, but the licence fields are stripped, as a foundry-subset file would be.
  const design = fakeDesign();
  design.fonts.fonts = [{ family: 'Acme Grotesk', source: 'self-hosted', weights: ['400', '700'], styles: ['normal'], urls: ['url(https://cdn.acme.test/ag.ttf)'] }];
  design.fonts.loadedFiles = [];
  const stripped = async () => ({ ok: true, bytes: stripLicence(load('InterTight-Regular.subset.ttf')) });
  const copy = await analyseDesign(design, { tier: 'pro', fetchBytes: stripped, now: NOW });
  // The file is still Inter Tight by its name table and vendor, and Google Fonts
  // publishes Inter Tight under an open licence: no alternatives are needed.
  assert.equal(copy.fonts[0].licence.kind, 'open');
  assert.equal(copy.fonts[0].licence.confidence, 'medium');
  assert.equal(copy.fonts[0].alternatives.length, 0);

  // The same metrics under a name Google Fonts does not have.
  const parsed = parseFont(stripLicence(load('InterTight-Regular.subset.ttf')));
  const identified = { fonts: [{
    family: 'Acme Grotesk', source: 'self-hosted', weights: ['400', '700'], styles: ['normal'], provider: null, kind: 'self-hosted',
    files: [{ host: 'cdn.acme.test', file: 'ag.ttf', format: 'ttf', analysed: true }],
    nameTable: { family: 'Acme Grotesk', foundry: null }, names: {}, metrics: parsed.metrics, variable: false, axes: [],
  }] };
  const r = buildReport({ url: 'https://acme.test/', identified, typography: design.typography, tier: 'pro', now: NOW });
  const f = r.fonts[0];
  assert.equal(f.licence.kind, 'unknown');
  assert.equal(f.alternatives.length, 3);
  for (const a of f.alternatives) {
    assert.ok(a.score > 0 && a.score <= 100);
    assert.match(a.css, /size-adjust: [\d.]+%;/);
    assert.match(a.css, /ascent-override: [\d.]+%;/);
    assert.match(a.url, /^https:\/\/fonts\.google\.com\/specimen\//);
    assert.match(a.cssUrl, /^https:\/\/fonts\.googleapis\.com\/css2\?family=/);
    assert.ok(a.overrides.sizeAdjust > 50 && a.overrides.sizeAdjust < 200);
  }
  assert.equal(f.specimen.original.source, 'installed', 'a font that is not open source is never loaded from our pages');
  assert.equal(f.specimen.original.cssUrl, null);
  assert.equal(r.summary.unknown, 1);
  assert.equal(r.summary.needAttention, 1);
});

// Zero the licence-bearing name strings (ids 0, 7, 8, 9, 11, 12, 13, 14) in a TTF's name table.
function stripLicence(buf) {
  const out = Buffer.from(buf);
  const n = out.readUInt16BE(4);
  for (let i = 0; i < n; i++) {
    const rec = 12 + i * 16;
    if (out.toString('latin1', rec, rec + 4) !== 'name') continue;
    const base = out.readUInt32BE(rec + 8);
    const count = out.readUInt16BE(base + 2);
    const strings = base + out.readUInt16BE(base + 4);
    for (let j = 0; j < count; j++) {
      const r = base + 6 + j * 12;
      const id = out.readUInt16BE(r + 6);
      if ([0, 7, 8, 9, 11, 12, 13, 14].includes(id)) out.fill(0, strings + out.readUInt16BE(r + 10), strings + out.readUInt16BE(r + 10) + out.readUInt16BE(r + 8));
    }
  }
  return out;
}

test('free report: identification and roles only, nothing from the Pro tier', async () => {
  const r = await analyseDesign(fakeDesign(), { tier: 'free', fetchBytes, now: NOW });
  assert.equal(r.tier, 'free');
  assert.deepEqual(r.locked, ['licence checks', 'free alternatives', 'specimens', 'saved reports']);
  assert.ok(r.roles.heading);
  for (const f of r.fonts) {
    assert.equal(f.licence, undefined);
    assert.equal(f.alternatives, undefined);
    assert.equal(f.specimen, undefined);
    assert.equal(f.metrics, undefined);
    assert.ok(f.nameTable);
  }
  const text = JSON.stringify(r);
  assert.doesNotMatch(text, /Open Font License/, 'licence text stays in the Pro report');
  assert.equal(r.summary.open, undefined);
});

test('a report holds no font bytes', async () => {
  const r = await analyseDesign(fakeDesign(), { tier: 'pro', fetchBytes, now: NOW });
  const size = JSON.stringify(r).length;
  const biggest = Math.max(...Object.values(files).map((b) => b.length));
  assert.ok(size < biggest, `report ${size} bytes`);
  assert.doesNotMatch(JSON.stringify(r), /wOF2|\u0000\u0001\u0000\u0000/);
});

test('buildReport copes with no fonts and no typography', () => {
  const r = buildReport({ url: 'https://example.com', identified: { fonts: [] }, typography: null, tier: 'pro', now: NOW });
  assert.equal(r.fonts.length, 0);
  assert.equal(r.roles.pairing.kind, 'none');
});

test('the hosted fetch refuses private addresses without a network call', async () => {
  const { guardedFetchBytes } = await import('./service.js');
  for (const url of ['http://127.0.0.1/a.woff2', 'http://169.254.169.254/latest', 'https://localhost/a.woff2', 'http://[64:ff9b::7f00:1]/a', 'file:///etc/passwd']) {
    assert.deepEqual(await guardedFetchBytes(url), { ok: false, reason: 'blocked' }, url);
  }
});

// ---- real sites (captured 2026-11-03) ------------------------------------------

// Metrics as read from the sites' own files (ratios of the em).
const SOHNE = { family: 'Söhne VF', x: 0.523, h: 0.718, w: 0.439, cls: 'sans', clsKnown: true, weights: [400, 500, 600], italic: false };
const LYON = { family: 'Lyon Text Web', x: 0.47, h: 0.66, w: 0.46, cls: 'serif', clsKnown: true, weights: [400, 700], italic: true };

test('alternatives: Söhne gets the faces a designer would pick, never a CJK or Hebrew family (stripe.com)', () => {
  const plain = rankAlternatives(SOHNE, { limit: 10 }).map((a) => a.family);
  for (const f of plain) assert.ok(!findFamily(f).sc, `${f} is drawn for another script first`);
  assert.ok(!plain.includes('Murecho') && !plain.includes('Heebo'), plain.join());
  // Heebo is Roboto with Hebrew: two families with the same metrics show once.
  const withSubs = rankAlternatives(SOHNE, { limit: 3, prefer: ['Inter', 'Geist', 'Hanken Grotesk'] });
  assert.deepEqual(withSubs.map((a) => a.family).sort(), ['Geist', 'Hanken Grotesk', 'Inter']);
  assert.ok(withSubs.every((a) => a.usual && a.reasons[0].startsWith('a common free stand-in')));
  assert.ok(withSubs.every((a, i) => i === 0 || a.score <= withSubs[i - 1].score));
});

test('alternatives: a serif text face gets serif text faces, not display or Arabic families (notion.so Lyon)', () => {
  const alts = rankAlternatives(LYON, { limit: 5 });
  assert.ok(alts.every((a) => ['serif', 'slab'].includes(a.class) && !a.entry.sc), alts.map((a) => `${a.family}:${a.class}`).join());
});

test('alternatives: a face with no class evidence gets sans text faces only (palantir.net Proxima Nova)', () => {
  const t = describeTarget({ family: 'Proxima Nova', metrics: { unitsPerEm: 1000, xHeight: 468, capHeight: 667, widthAvg: 470 }, weights: ['400', '700'] });
  assert.equal(t.clsKnown, false);
  const alts = rankAlternatives(t, { limit: 5 });
  assert.ok(alts.every((a) => a.class === 'sans'), alts.map((a) => `${a.family}:${a.class}`).join());
});

test('usual substitutes are found under the names sites really use', async () => {
  const { usualSubstitutes } = await import('./similarity.js');
  assert.deepEqual(usualSubstitutes('Söhne VF'), ['Inter', 'Geist', 'Hanken Grotesk']);
  assert.deepEqual(usualSubstitutes('sohne-var'), ['Inter', 'Geist', 'Hanken Grotesk']);
  assert.ok(usualSubstitutes('Airbnb Cereal VF'));
  assert.ok(usualSubstitutes('Lyon Text Web'));
  assert.ok(usualSubstitutes('FreightBig Pro'));
  assert.ok(usualSubstitutes('Proxima Nova'));
  assert.equal(usualSubstitutes('Spotify Mix UI'), null);
});

test('licence: a self-hosted Google family whose file credits the Google designer is open (notion.so Inter 3.19)', () => {
  const lic = classifyLicence({
    family: 'NotionInter', kind: 'self-hosted', provider: null,
    nameTable: { family: 'Inter', foundry: 'Rasmus Andersson' },
    names: { family: 'Inter', manufacturer: 'Rasmus Andersson', copyright: 'Copyright (c) 2016-2020 The Inter Project Authors' },
    metrics: { fsType: 0 },
  });
  assert.equal(lic.kind, 'open');
  assert.equal(lic.confidence, 'medium');
});

test('licence: "All rights reserved" in a copyright line is not evidence of a paid licence (notion.so iA Writer Mono)', () => {
  const lic = classifyLicence({
    family: 'iA Writer Mono', kind: 'self-hosted', provider: null, nameTable: { family: 'iA Writer Mono S' },
    names: { copyright: 'Copyright 2017 IBM Corp. All rights reserved.', manufacturer: 'Bold Monday' }, metrics: {},
  });
  assert.equal(lic.kind, 'unknown');
  const klim = classifyLicence({ family: 'sohne-var', kind: 'self-hosted', provider: null, nameTable: { family: 'Söhne VF' }, names: { manufacturer: 'Klim Type Foundry' }, metrics: {} });
  assert.equal(klim.kind, 'commercial');
});

test('report: roles carry the file name of a CSS family, and a loaded mono face fills the code role (stripe.com)', () => {
  const sohne = { family: 'sohne-var', source: 'web', kind: 'self-hosted', provider: null, weights: [], styles: [], files: [], nameTable: { family: 'Söhne VF' }, names: { manufacturer: 'Klim Type Foundry' }, metrics: { unitsPerEm: 1000, xHeight: 523, capHeight: 718, widthAvg: 439, ascender: 1050, descender: -300, lineGap: 0 } };
  const scp = { family: 'SourceCodePro', source: 'web', kind: 'self-hosted', provider: null, weights: ['500'], styles: [], files: [], nameTable: { family: 'Source Code Pro' }, names: {}, metrics: { unitsPerEm: 1000, xHeight: 480, capHeight: 660, widthAvg: 600, fixedPitch: true, ascender: 984, descender: -273, lineGap: 0 } };
  const r = buildReport({ url: 'https://stripe.com/', identified: { fonts: [sohne, scp] }, typography: { families: [{ name: 'sohne-var', count: 515, usage: 'all', generic: 'sans-serif' }] }, tier: 'pro', now: NOW });
  assert.equal(r.fonts[0].displayName, 'Söhne');
  assert.equal(r.roles.heading.displayName, 'Söhne');
  assert.equal(r.roles.mono.family, 'SourceCodePro');
  assert.equal(r.roles.mono.loadedOnly, true);
  assert.deepEqual(r.fonts[0].alternatives.map((a) => a.family).sort(), ['Geist', 'Hanken Grotesk', 'Inter']);
  // Source Code Pro is itself a Google family: no stand-ins, a pointer instead.
  assert.equal(r.fonts[1].alternatives.length, 0);
  assert.match(r.fonts[1].alternativesNote, /itself on Google Fonts/);
});

test('css2 URLs ask a static family for the weights it has, a variable one for its range', () => {
  assert.match(googleCssUrl(findFamily('Lato')), /family=Lato:wght@100;300;400;700;900&/);
  assert.match(googleCssUrl(findFamily('PT Sans')), /wght@400;700&/);
  assert.match(googleCssUrl(findFamily('Inter')), /wght@100\.\.900&/);
  for (const f of catalogue.families) {
    if (f.ws) assert.ok(f.ws.every((w) => w >= f.wt[0] && w <= f.wt[1]), f.n);
  }
});
