// Canonical snapshot (schema v1) and diff engine.
//
//   toSnapshot(design, { url, viewport }) -> Snapshot      ~10-15 KB, versionable
//   diffSnapshots(a, b, { volatileKeys })  -> diff         noise-filtered change list
//   changeKeys(diff)                       -> string[]     for the confirm-and-suppress step
//   summarizeDiff(diff)                    -> string[]     human-readable lines
//
// Pure functions, no network, no clock: the same input always gives the same
// output. The hosted screenshot diff lives in website/lib/vault/visual.js.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { formatDtcgTokens } from '../formatters/dtcg-tokens.js';
import { stackSnapshotFields } from '../stack-xray/snapshot.js';
import {
  normalizeColor, normalizeFont, normalizeLengths, parsePx, parseDurationMs, parseCssColor,
  roundLength, round3, MIN_COLOR_SHARE, MIN_COLOR_COUNT,
} from './normalize.js';

export { diffSnapshots, changeKeys, summarizeDiff, describeChange, changeLabel, headlineOf, annotateDiff } from './diff.js';
export { deltaE, hexToOklab, matchColors } from './color.js';

export const SCHEMA_VERSION = 1;
// Bump when the engine starts measuring the same page differently (a parser
// fix, a new role rule). Monitors re-baseline silently across a bump instead
// of alerting on the engine's own change. 1 = snapshots without the field.
export const CALIBRATION = 2;
const DEFAULT_VIEWPORT = { w: 1440, h: 900 };
const MAX_COLORS = 40;
const MAX_SHADOWS = 12;

let engineVersion;
function getEngine() {
  if (!engineVersion) {
    try {
      const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
      engineVersion = `designlang@${pkg.version}`;
    } catch { engineVersion = 'designlang@unknown'; }
  }
  return engineVersion;
}

function flattenTokens(tree, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(tree || {})) {
    if (k.startsWith('$')) continue;
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && '$value' in v) out[path] = { type: v.$type, value: v.$value };
    else if (v && typeof v === 'object') flattenTokens(v, path, out);
  }
  return out;
}

function buildColors(design, backdrop) {
  const out = new Map();
  for (const c of design.colors?.all || []) {
    const hex = normalizeColor(c, backdrop);
    if (!hex) continue;
    const share = c.areaShare || 0;
    const count = c.count || 0;
    if (share < MIN_COLOR_SHARE && count < MIN_COLOR_COUNT) continue;   // widgets, ads, tracking pixels
    const prev = out.get(hex);
    if (prev) { prev.share += share; prev.count += count; }
    else out.set(hex, { hex, share, count });
  }
  return [...out.values()]
    .map(c => ({ hex: c.hex, share: round3(c.share), count: c.count }))
    .sort((a, b) => b.share - a.share || b.count - a.count || (a.hex < b.hex ? -1 : 1))
    .slice(0, MAX_COLORS);
}

function pickRoles(design, backdrop) {
  const c = design.colors || {};
  const pair = role => (c.pairs || []).find(p => p.role === role);
  const surface = pair('surface.raised') || pair('surface.card');
  const fam = (design.typography?.families || []).map(f => ({
    name: normalizeFont(f), usage: f?.usage || '', count: f?.count || 0,
  })).filter(f => f.name);
  // Families arrive most-used first. The body face is the most-used family
  // that sets body copy, whether or not it also sets headings: on arc.net one
  // stray <p> in Avenir Next (count 1, 'body') must not outrank ABC Oracle,
  // which sets 107 text elements ('all').
  const byCount = [...fam].sort((x, y) => y.count - x.count);
  const body = byCount.find(f => f.usage === 'body' || f.usage === 'all')
    || fam.find(f => f.usage !== 'mono' && f.usage !== 'display') || fam[0];
  const heading = fam.find(f => f.usage === 'heading' || f.usage === 'display') || body;
  return {
    primary: normalizeColor(c.primary, backdrop),
    secondary: normalizeColor(c.secondary, backdrop),
    accent: normalizeColor(c.accent, backdrop),
    text: normalizeColor(c.text?.[0], backdrop),
    background: backdrop,
    surface: surface ? normalizeColor(surface.background, backdrop) : null,
    fontHeading: heading?.name || null,
    fontBody: body?.name || null,
  };
}

// The size a page sets each text role in: h1-h3 from the largest scale entry
// used on that tag, body from the extractor's body style. Read by tag, not by
// the role scale's labels, which shift when content adds or drops a size.
function buildTypeRoles(design) {
  const t = design.typography || {};
  const out = {};
  for (const tag of ['h1', 'h2', 'h3']) {
    const sizes = (t.scale || []).filter(e => (e.tags || []).includes(tag)).map(e => parsePx(e.size)).filter(n => n != null);
    if (sizes.length) out[tag] = roundLength(Math.max(...sizes));
  }
  const body = parsePx(t.body?.size);
  if (body != null) out.body = roundLength(body);
  return out;
}

function buildFonts(design) {
  const map = new Map();
  let total = 0;
  for (const f of design.typography?.families || []) {
    const name = normalizeFont(f);
    if (!name) continue;
    const count = f?.count || 1;
    map.set(name, (map.get(name) || 0) + count);
    total += count;
  }
  return [...map.entries()]
    .map(([family, n]) => ({ family, share: round3(total ? n / total : 0) }))
    .sort((a, b) => b.share - a.share || (a.family < b.family ? -1 : 1));
}

function buildShadows(design, backdrop) {
  const out = [];
  for (const s of design.shadows?.values || []) {
    const rawLayers = s.layers?.length ? s.layers : [s];
    const layers = [];
    for (const l of rawLayers) {
      const col = parseCssColor(l.color) || { hex: '#000000', a: 1 };
      // Placeholder layers (Tailwind's `0 0 #0000` ring stack) paint nothing.
      const geometry = [l.offsetX, l.offsetY, l.blur, l.spread].map(v => parsePx(v) || 0);
      if (col.a === 0 || geometry.every(v => v === 0)) continue;
      layers.push({
        x: roundLength(parsePx(l.offsetX) || 0),
        y: roundLength(parsePx(l.offsetY) || 0),
        blur: roundLength(parsePx(l.blur) || 0),
        spread: roundLength(parsePx(l.spread) || 0),
        color: col.hex,
        ...(col.a < 1 ? { a: col.a } : {}),
        ...(l.inset ? { inset: true } : {}),
      });
    }
    if (layers.length) out.push({ layers, n: s.count || 0 });
  }
  // Same layers after normalisation: one shadow, usage summed.
  const byKey = new Map();
  for (const sh of out) {
    const k = JSON.stringify(sh.layers);
    if (byKey.has(k)) byKey.get(k).n += sh.n; else byKey.set(k, sh);
  }
  return [...byKey.values()]
    .map(sh => (sh.n ? sh : { layers: sh.layers }))
    .sort((a, b) => (JSON.stringify(a.layers) < JSON.stringify(b.layers) ? -1 : 1))
    .slice(0, MAX_SHADOWS);
}

function buildMotion(design) {
  const named = (design.motion?.durations || []).map(parseDurationMs);
  const raw = (design.animations?.durations || []).map(parseDurationMs);
  const list = named.some(n => n != null) ? named : raw;
  const durations = [...new Set(list.filter(n => n != null && n > 0))].sort((a, b) => a - b);
  const easingSrc = (design.motion?.easings?.length ? design.motion.easings : design.animations?.easings) || [];
  const easings = [...new Set(easingSrc.map(e => (typeof e === 'string' ? e : e?.raw || e?.value)).filter(Boolean)
    .map(e => String(e).replace(/\s+/g, ' ').trim().toLowerCase()))].sort();
  return { durations, easings };
}

function buildComponents(design) {
  const counts = {}, styles = {};
  for (const [name, c] of Object.entries(design.components || {})) {
    if (!c || !(c.count > 0)) continue;
    counts[name] = c.count;
    const radius = parsePx(c.baseStyle?.borderRadius);
    if (radius != null && ['buttons', 'inputs', 'cards'].includes(name)) styles[name] = { radius: roundLength(radius) };
  }
  return { counts, styles };
}

export function toSnapshot(design, { url, viewport, capturedAt } = {}) {
  design = design || {};
  const meta = design.meta || {};
  const backdrop = normalizeColor(design.colors?.dominance?.[0]?.hex)
    || normalizeColor(design.colors?.backgrounds?.[0]) || '#ffffff';
  const { counts, styles } = buildComponents(design);
  const spacingBase = parsePx(design.spacing?.base);

  return {
    v: SCHEMA_VERSION,
    calibration: CALIBRATION,
    url: url || meta.url || null,
    finalUrl: meta.finalUrl || meta.url || url || null,
    capturedAt: capturedAt || meta.timestamp || null,
    engine: getEngine(),
    viewport: { ...DEFAULT_VIEWPORT, ...(viewport || {}) },
    roles: pickRoles(design, backdrop),
    colors: buildColors(design, backdrop),
    fonts: buildFonts(design),
    sizes: normalizeLengths((design.typography?.scale || []).map(s => s.size)),
    typeRoles: buildTypeRoles(design),
    spacing: { base: spacingBase, scale: normalizeLengths(design.spacing?.scale) },
    radii: normalizeLengths((design.borders?.radii || []).map(r => r.value ?? r), { allowZero: false }),
    shadows: buildShadows(design, backdrop),
    motion: buildMotion(design),
    components: counts,
    componentStyles: styles,
    scores: {
      overall: design.score?.overall ?? null,
      a11y: design.accessibility?.score ?? null,
    },
    tokens: flattenTokens(formatDtcgTokens(design)),
    ...stackSnapshotFields(design.stackXray),
  };
}

// Stable content hash for exact-duplicate detection. Ignores capture time and
// engine version so re-capturing an unchanged site hashes the same. Stack
// evidence (build ids, confidence) is left out too: it changes on every deploy.
export function hashSnapshot(snapshot) {
  const { capturedAt, engine, stackEvidence, ...rest } = snapshot || {};
  return createHash('sha256').update(stableStringify(rest)).digest('hex');
}

function stableStringify(v) {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stableStringify(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v);
}
