#!/usr/bin/env node
// Builds website/lib/fonts/data/google-fonts-metrics.json, the metadata snapshot
// that Font intelligence compares a site's fonts against.
//
// It joins two public sources:
//   1. The Google Fonts metadata list (https://fonts.google.com/metadata/fonts):
//      family, category, stroke, classifications, styles, axes, popularity.
//   2. @capsizecss/metrics (MIT): per-family unitsPerEm, xHeight, capHeight,
//      ascent, descent, lineGap and the average Latin character width read from
//      the font files themselves.
//
// The snapshot holds numbers and names only. No font file is downloaded, stored
// or redistributed. All Google Fonts families in it are open source.
//
// Usage:
//   npm i --no-save @capsizecss/metrics            # or point --metrics at a checkout
//   node scripts/build-font-catalogue.mjs
//   node scripts/build-font-catalogue.mjs --meta ./fonts.json --metrics ./node_modules/@capsizecss/metrics
//
// The output depends only on its inputs: running it twice on the same inputs
// gives the same bytes. Its `asOf` is the newest lastModified in the Google list.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(root, 'website/lib/fonts/data/google-fonts-metrics.json');
const META_URL = 'https://fonts.google.com/metadata/fonts';

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : null;
}

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

async function loadMeta() {
  const src = arg('meta');
  const text = src ? readFileSync(src, 'utf8') : await (await fetch(META_URL)).text();
  // The endpoint prefixes its JSON with an anti-hijacking line in some responses.
  const json = JSON.parse(text.replace(/^\)\]\}'\s*/, ''));
  if (!Array.isArray(json.familyMetadataList)) throw new Error('Unexpected Google Fonts metadata shape');
  return json.familyMetadataList;
}

async function loadMetrics() {
  const dir = arg('metrics');
  const base = dir ? resolve(dir) : resolve(root, 'node_modules/@capsizecss/metrics');
  let pkg;
  try { pkg = JSON.parse(readFileSync(resolve(base, 'package.json'), 'utf8')); } catch {
    throw new Error(`@capsizecss/metrics not found at ${base}. Run: npm i --no-save @capsizecss/metrics, or pass --metrics <dir>.`);
  }
  const mod = await import(pathToFileURL(resolve(base, 'dist/entireMetricsCollection.mjs')).href);
  return { collection: mod.entireMetricsCollection, version: pkg.version };
}

function classify(f) {
  const stroke = f.stroke === 'Slab Serif' ? 'slab' : f.stroke === 'Serif' ? 'serif' : f.stroke === 'Sans Serif' ? 'sans' : null;
  switch (f.category) {
    case 'Monospace': return { c: 'mono' };
    case 'Handwriting': return { c: 'hand' };
    case 'Display': return stroke ? { c: 'display', s: stroke } : { c: 'display' };
    case 'Serif': return { c: stroke === 'slab' ? 'slab' : 'serif' };
    case 'Sans Serif': return { c: 'sans' };
    default: return null;
  }
}

function weightRange(f) {
  const wght = (f.axes || []).find((a) => a.tag === 'wght');
  if (wght) return [Math.round(wght.min), Math.round(wght.max)];
  const ws = Object.keys(f.fonts || {}).filter((k) => /^\d+$/.test(k)).map(Number);
  return ws.length ? [Math.min(...ws), Math.max(...ws)] : [400, 400];
}

// Upright static weights, for families with no wght axis: the css2 API refuses a
// weight range (or a weight it does not have) for those.
function staticWeights(f) {
  if ((f.axes || []).some((a) => a.tag === 'wght')) return null;
  const ws = Object.keys(f.fonts || {}).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
  return ws.length ? ws : null;
}

function widthRange(f) {
  const wdth = (f.axes || []).find((a) => a.tag === 'wdth');
  return wdth ? [Math.round(wdth.min), Math.round(wdth.max)] : null;
}

const [meta, { collection, version }] = await Promise.all([loadMeta(), loadMetrics()]);

const byName = new Map();
for (const m of Object.values(collection)) byName.set(norm(m.familyName), m);

const families = [];
const skipped = { noClass: 0, noMetrics: 0, symbols: 0 };
let asOf = '';
for (const f of meta) {
  if (f.lastModified && f.lastModified > asOf) asOf = f.lastModified;
  if ((f.classifications || []).includes('Symbols')) { skipped.symbols++; continue; }
  const cls = classify(f);
  if (!cls) { skipped.noClass++; continue; }
  const m = byName.get(norm(f.family));
  if (!m || !m.unitsPerEm || !m.xHeight || !m.capHeight || !m.xWidthAvg) { skipped.noMetrics++; continue; }
  const hasItalic = Object.keys(f.fonts || {}).some((k) => k.endsWith('i'));
  const entry = {
    n: f.family,
    ...cls,
    u: m.unitsPerEm,
    x: m.xHeight,
    h: m.capHeight,
    a: m.ascent,
    d: Math.abs(m.descent),
    g: m.lineGap || 0,
    w: m.xWidthAvg,
    wt: weightRange(f),
    ...(widthRange(f) && { wd: widthRange(f) }),
    ...(staticWeights(f) && { ws: staticWeights(f) }),
    ...(hasItalic && { i: 1 }),
    p: typeof f.popularity === 'number' ? f.popularity : 9999,
    // Families made for another script first (Japanese, Hebrew, Arabic...) are
    // poor stand-ins for a Latin text face even when their Latin metrics fit.
    ...(f.primaryScript && f.primaryScript !== 'Latn' && { sc: f.primaryScript }),
    // Designers, so a self-hosted copy can be recognised as the Google release.
    ...((f.designers || []).length && { dn: f.designers.slice(0, 4) }),
  };
  families.push(entry);
}
families.sort((a, b) => a.p - b.p || (a.n < b.n ? -1 : 1));

const snapshot = {
  about: 'Metrics snapshot of the Google Fonts catalogue for designlang Font intelligence. Numbers and names only, no font files.',
  asOf,
  sources: {
    list: 'fonts.google.com/metadata/fonts',
    metrics: `@capsizecss/metrics@${version} (MIT)`,
  },
  keys: {
    n: 'family', c: 'class: sans serif slab mono display hand', s: 'display faces: sans | serif | slab', u: 'unitsPerEm',
    x: 'xHeight', h: 'capHeight', a: 'ascent', d: 'descent (positive)', g: 'lineGap', w: 'average Latin character width (font units)',
    wt: 'weight range', wd: 'width axis range (percent)', i: 'has italic', p: 'popularity rank, 1 is most used',
    sc: 'primary script when it is not Latin (ISO 15924)', dn: 'designers', ws: 'static upright weights (no wght axis)',
  },
  families,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, `${JSON.stringify(snapshot)}\n`);
console.log(`Wrote ${families.length} families to ${OUT.replace(`${root}/`, '')} (as of ${asOf}).`);
console.log(`Left out: ${skipped.symbols} icon fonts, ${skipped.noClass} unclassified, ${skipped.noMetrics} without metrics.`);
