// The document a docs site is drawn from. Built from a canonical snapshot
// (src/snapshot) plus the small extras only a full extraction has (voice,
// icons). It is a bounded, sanitised copy: the public never reads snapshots,
// so pruning one cannot break a published site. Derived things (ramps,
// contrast, names, downloads) are computed from it when a page is drawn.

import { contentHash } from '../vault/core.js';
import { isHex } from './color.js';
import { safeEasing } from './easing.js';
import { sanitizeSvg } from './svg.js';

export const DOC_VERSION = 1;
const num = (n) => (n != null && n !== '' && Number.isFinite(Number(n)) ? Number(n) : null);
const nums = (a, max) => (Array.isArray(a) ? a : []).map(num).filter((n) => n != null && n >= 0 && n < 5000).slice(0, max);
const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

// Only plain font names make it into CSS (letters, digits, space, hyphen, dot).
export const safeFont = (f) => {
  const v = String(f ?? '').replace(/^["']|["']$/g, '').trim();
  return /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,60}$/.test(v) ? v : null;
};

const layerOk = (l) => l && ['x', 'y', 'blur', 'spread'].every((k) => num(l[k] ?? 0) != null) && isHex(l.color);

export function buildDoc(snapshot, { title, extras = {} } = {}) {
  const s = snapshot || {};
  const roles = {};
  for (const [k, v] of Object.entries(s.roles || {})) {
    roles[k] = k.startsWith('font') ? safeFont(v) : (isHex(v) ? v.toLowerCase() : null);
  }
  const doc = {
    v: DOC_VERSION,
    title: text(title, 80),
    url: text(s.finalUrl || s.url, 300),
    capturedAt: s.capturedAt || null,
    engine: text(s.engine, 40),
    roles,
    colors: (s.colors || []).filter((c) => isHex(c?.hex)).slice(0, 40)
      .map((c) => ({ hex: c.hex.toLowerCase(), share: num(c.share) ?? 0, count: num(c.count) ?? 0 })),
    fonts: (s.fonts || []).map((f) => ({ family: safeFont(f?.family), share: num(f?.share) ?? 0 }))
      .filter((f) => f.family).slice(0, 8),
    sizes: nums(s.sizes, 24),
    spacing: { base: num(s.spacing?.base), scale: nums(s.spacing?.scale, 24) },
    radii: nums(s.radii, 12),
    shadows: (s.shadows || []).map((sh) => ({
      layers: (sh?.layers || []).filter(layerOk).slice(0, 4).map((l) => ({
        x: num(l.x) ?? 0, y: num(l.y) ?? 0, blur: num(l.blur) ?? 0, spread: num(l.spread) ?? 0,
        color: l.color.toLowerCase(), a: l.a == null ? 1 : Math.min(1, Math.max(0, num(l.a) ?? 1)), inset: !!l.inset,
      })),
    })).filter((sh) => sh.layers.length).slice(0, 12),
    motion: {
      durations: nums(s.motion?.durations, 12),
      easings: [...new Set((s.motion?.easings || []).map(safeEasing).filter(Boolean))].slice(0, 12),
    },
    components: Object.fromEntries(Object.entries(s.components || {}).slice(0, 40)
      .filter(([k, v]) => /^[a-z][\w-]{0,30}$/i.test(k) && num(v) != null).map(([k, v]) => [k, num(v)])),
    componentStyles: Object.fromEntries(Object.entries(s.componentStyles || {}).slice(0, 10)
      .filter(([k, v]) => /^[a-z][\w-]{0,30}$/i.test(k) && num(v?.radius) != null).map(([k, v]) => [k, { radius: num(v.radius) }])),
    scores: { overall: num(s.scores?.overall), a11y: num(s.scores?.a11y) },
    tokens: Object.fromEntries(Object.entries(s.tokens || {}).slice(0, 400)
      .filter(([k, v]) => /^[\w.-]{1,120}$/.test(k) && v && typeof v.type === 'string')
      .map(([k, v]) => [k, { type: v.type, value: v.value }])),
  };
  const voice = extras.voice;
  if (voice) {
    doc.voice = {
      tone: text(voice.tone, 30),
      ctaVerbs: (voice.ctaVerbs || []).map((x) => text(x, 24)).filter(Boolean).slice(0, 12),
      buttonPatterns: (voice.buttonPatterns || []).map((x) => text(x, 60)).filter(Boolean).slice(0, 12),
      sampleHeadings: (voice.sampleHeadings || []).map((x) => text(x, 120)).filter(Boolean).slice(0, 8),
    };
  }
  // Icons are sanitised again here, so nothing unclean can reach a page.
  const icons = (extras.icons || [])
    .map((i) => ({ svg: sanitizeSvg(i?.svg), style: text(i?.style, 12), size: text(i?.size, 4) }))
    .filter((i) => i.svg).slice(0, 24);
  if (icons.length) {
    doc.icons = icons;
    if (extras.iconLibrary) doc.iconLibrary = text(extras.iconLibrary, 40);
  }
  return doc;
}

// Carry voice and icons forward when a new snapshot (a monitor check) has none.
export function withCarriedExtras(doc, prev) {
  if (!prev) return doc;
  const out = { ...doc };
  if (!out.voice && prev.voice) out.voice = prev.voice;
  if (!out.icons && prev.icons) {
    out.icons = prev.icons;
    if (prev.iconLibrary) out.iconLibrary = prev.iconLibrary;
  }
  return out;
}

// Hash of what the pages show, not when it was captured.
export const docHash = (doc) => contentHash(doc);
