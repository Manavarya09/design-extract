// Measured facts the saved snapshot does not carry (logo and brand assets,
// brand voice, type weights, motion character, layout), reduced to validated
// typed fields. Built from a full extraction when a snapshot is saved and kept
// in the Vault bundle as brand-facts.json.
//
// Same rule as src/check/system.js: the site is hostile. Nothing here passes
// free text through. Words are checked against fixed lists, numbers against
// ranges, hex by regex. Anything else is dropped. sanitizeExtras() is idempotent,
// so the reader runs it again on whatever it loads.

import { safeHex, safeNumber } from '../check/system.js';

export const EXTRAS_FILE = 'brand-facts.json';

const TONES = new Set(['friendly', 'formal', 'technical', 'playful', 'neutral']);
const PRONOUNS = new Set(['we→you', 'you-only', 'we-only', 'third-person']);
const HEADING_STYLES = new Set(['Title Case', 'Sentence case', 'all-lowercase', 'unknown']);
const HEADING_LENGTHS = new Set(['tight', 'balanced', 'verbose']);
// The call-to-action verbs voice.js looks for. A site cannot add to this list.
export const CTA_VERBS = new Set([
  'get', 'start', 'try', 'build', 'create', 'ship', 'deploy', 'launch', 'learn', 'read',
  'buy', 'shop', 'explore', 'discover', 'join', 'sign', 'subscribe', 'book', 'download',
  'install', 'contact', 'talk', 'request', 'view', 'see', 'watch', 'meet',
]);
const FEELS = new Set(['springy', 'responsive', 'smooth', 'mechanical', 'mixed']);
const DURATION_NAMES = new Set(['instant', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl']);
const EASING_FAMILIES = new Set(['linear', 'ease-in', 'ease-out', 'ease-in-out', 'spring', 'steps', 'custom']);
const ICON_KINDS = new Set(['favicon', 'apple-touch', 'mask', 'manifest', 'maskable', 'other']);
const HINT_SOURCES = new Set(['mask-icon', 'msapplication-TileColor', 'manifest.theme_color', 'meta.theme-color', 'manifest.background_color', 'logo-svg']);
const IMAGE_TYPES = new Map([
  ['image/svg+xml', 'svg'], ['image/png', 'png'], ['image/jpeg', 'jpeg'], ['image/webp', 'webp'],
  ['image/x-icon', 'ico'], ['image/vnd.microsoft.icon', 'ico'], ['image/gif', 'gif'],
]);
const CLEARSPACE_SIDES = ['top', 'right', 'bottom', 'left'];

const arr = (v, cap) => (Array.isArray(v) ? v.slice(0, cap) : []);
const oneOf = (set, v, fallback = null) => (typeof v === 'string' && set.has(v) ? v : fallback);
const px = (v) => {
  if (typeof v === 'number') return v;
  const m = /^(-?\d{1,5}(?:\.\d+)?)px$/.exec(typeof v === 'string' ? v.trim() : '');
  return m ? Number(m[1]) : null;
};

function cleanLogo(logo) {
  const l = logo && typeof logo === 'object' ? logo : {};
  if (l.found !== true) return null;
  const width = safeNumber(l.width, 1, 2000);
  const height = safeNumber(l.height, 1, 2000);
  if (width == null || height == null) return null;
  const cs = l.clearspace && typeof l.clearspace === 'object' ? l.clearspace.margin || l.clearspace : null;
  const clearspace = {};
  for (const side of CLEARSPACE_SIDES) {
    const n = safeNumber(cs?.[side], 0, 400);
    if (n != null) clearspace[side] = n;
  }
  return {
    found: true,
    kind: oneOf(new Set(['svg', 'img']), l.kind),
    width,
    height,
    aspect: safeNumber(l.aspect, 0.05, 50),
    clearspace: Object.keys(clearspace).length === 4 ? clearspace : null,
  };
}

function cleanAssets(a) {
  const src = a && typeof a === 'object' ? a : {};
  const icons = [];
  for (const i of arr(src.icons, 24)) {
    const kind = oneOf(ICON_KINDS, i?.kind);
    if (!kind) continue;
    const size = safeNumber(i?.size, 0, 4096) ?? 0;
    const format = typeof i?.type === 'string' ? IMAGE_TYPES.get(i.type.toLowerCase()) || null : (typeof i?.format === 'string' && ['svg', 'png', 'jpeg', 'webp', 'ico', 'gif'].includes(i.format) ? i.format : null);
    icons.push({ kind, size, format });
  }
  const hints = [];
  for (const h of arr(src.allColorHints ?? src.hints, 16)) {
    const hex = safeHex(h?.hex);
    // Sources look like "meta.theme-color(prefers-color-scheme: dark)": keep the part before "(".
    const source = oneOf(HINT_SOURCES, typeof h?.source === 'string' ? h.source.split('(')[0] : null);
    if (hex && source) hints.push({ source, hex, neutral: h.neutral === true });
  }
  return {
    found: src.found === true || icons.length > 0 || hints.length > 0,
    icons,
    hints,
    hasManifest: src.hasManifest === true || (src.manifest != null && typeof src.manifest === 'object'),
    hasOgImage: src.hasOgImage === true || (typeof src.ogImage === 'string' && src.ogImage.length > 0),
  };
}

function cleanVoice(v) {
  const s = v && typeof v === 'object' ? v : {};
  const tone = oneOf(TONES, s.tone);
  if (!tone) return null;
  const ctaVerbs = [];
  for (const e of arr(s.ctaVerbs, 12)) {
    const raw = typeof e?.value === 'string' ? e.value : typeof e?.verb === 'string' ? e.verb : '';
    const verb = raw.toLowerCase();
    const count = safeNumber(e?.count, 1, 100000);
    if (CTA_VERBS.has(verb) && count != null) ctaVerbs.push({ verb, count });
  }
  return {
    tone,
    pronoun: oneOf(PRONOUNS, s.pronoun),
    headingStyle: oneOf(HEADING_STYLES, s.headingStyle),
    headingLength: oneOf(HEADING_LENGTHS, s.headingLengthClass ?? s.headingLength),
    ctaVerbs,
    buttons: safeNumber(s.stats?.buttons ?? s.buttons, 0, 100000),
    headings: safeNumber(s.stats?.headings ?? s.headings, 0, 100000),
  };
}

function cleanType(t) {
  const s = t && typeof t === 'object' ? t : {};
  const weights = [];
  for (const w of arr(s.weights, 9)) {
    const weight = safeNumber(Number(w?.weight), 100, 900);
    const count = safeNumber(w?.count, 1, 1e7);
    if (weight != null && count != null) weights.push({ weight, count });
  }
  const r = s.ratio && typeof s.ratio === 'object' ? s.ratio : {};
  const ratio = safeNumber(r.value, 1.01, 3);
  const measure = s.measure && typeof s.measure === 'object' ? s.measure : null;
  return {
    weights,
    ratio: ratio != null ? { value: ratio, fit: safeNumber(r.fit, 0, 1) ?? 0 } : null,
    charsPerLine: safeNumber(measure?.charsPerLine ?? s.charsPerLine, 10, 200),
    fluid: s.system?.fluid?.isFluid === true || s.fluid === true,
  };
}

function cleanMotion(m) {
  const s = m && typeof m === 'object' ? m : {};
  const named = [];
  for (const d of arr(s.durations, 12)) {
    const name = oneOf(DURATION_NAMES, d?.name);
    const ms = safeNumber(d?.ms, 1, 20000);
    if (name && ms != null) named.push({ name, ms });
  }
  const families = [];
  for (const e of arr(s.easings, 16)) {
    const family = oneOf(EASING_FAMILIES, e?.family);
    const count = safeNumber(e?.count, 0, 1e7);
    if (family && count != null) families.push({ family, count });
  }
  return {
    feel: oneOf(FEELS, s.feel),
    durations: named,
    easings: families,
    springs: safeNumber(Array.isArray(s.springs) ? s.springs.length : s.springs, 0, 1000) ?? 0,
    keyframes: safeNumber(s.stats?.keyframeCount ?? s.keyframes, 0, 100000),
    scrollLinked: s.scrollLinked?.present === true || s.scrollLinked === true,
  };
}

function cleanLayout(l) {
  const s = l && typeof l === 'object' ? l : {};
  const containers = [...new Set(arr(s.containerWidths ?? s.containers, 12).map((c) => px(c?.maxWidth ?? c)).filter((n) => n != null && n >= 200 && n <= 4000))].sort((a, b) => a - b);
  const columns = [];
  for (const g of arr(s.gridColumns ?? s.columns, 12)) {
    const n = safeNumber(Number(g?.columns), 1, 24);
    const count = safeNumber(g?.count, 1, 1e6);
    if (n != null && count != null && Number.isInteger(n)) columns.push({ columns: n, count });
  }
  const gaps = [...new Set(arr(s.gaps, 40).map(px).filter((n) => n != null && n > 0 && n <= 200))].sort((a, b) => a - b);
  return { containers, columns, gaps };
}

export function sanitizeExtras(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    v: 1,
    logo: cleanLogo(s.logo),
    assets: cleanAssets(s.assets ?? s.brandAssets),
    voice: cleanVoice(s.voice),
    type: cleanType(s.type ?? s.typography),
    motion: cleanMotion(s.motion),
    layout: cleanLayout(s.layout),
  };
}

// From a full extraction (the object the CLI and the engine produce).
export function buildExtras(design) {
  const d = design && typeof design === 'object' ? design : {};
  return sanitizeExtras({ logo: d.logo, assets: d.brandAssets, voice: d.voice, type: d.typography, motion: d.motion, layout: d.layout });
}
