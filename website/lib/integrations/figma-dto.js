// The Figma sync payload: validated DTCG for one saved snapshot.
//
// A snapshot comes from an arbitrary third-party site, and the Figma plugin
// writes what we send into a designer's file, so nothing is passed through
// as free text. Every token is re-validated by type (hex by regex, lengths
// by pattern, font names by the strict font rule in src/check/system.js) and
// anything that fails is dropped and counted. Aliases ({path}) are kept only
// when they resolve to a valid token of the same type, which is what lets
// the plugin rebuild primitive -> semantic as Figma variable aliases.

import { safeFontName, safeNumber, safeHex, safeHost, safeIsoDate } from '../../../src/check/system.js';

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/;
const ALIAS = /^\{([A-Za-z0-9._-]{1,160})\}$/;
const COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/;
const DIMENSION = /^-?\d{1,4}(\.\d{1,3})?(px|rem)$/;
const DURATION = /^\d{1,5}(\.\d{1,3})?(ms|s)$/;
const TYPES = new Set(['color', 'dimension', 'fontFamily', 'fontWeight', 'number', 'duration', 'typography', 'shadow']);
const ROOTS = new Set(['primitive', 'semantic']);
export const MAX_TOKENS = 600;

export function validPath(p) {
  if (typeof p !== 'string' || p.length > 120) return false;
  const parts = p.split('.');
  return parts.length >= 2 && parts.length <= 7 && ROOTS.has(parts[0]) && parts.every((s) => SEGMENT.test(s));
}

const lower = (v) => (typeof v === 'string' ? v.trim().toLowerCase() : '');

function leafValue(type, v) {
  switch (type) {
    case 'color': { const s = lower(v); return COLOR.test(s) ? s : null; }
    case 'dimension': { const s = lower(v); return DIMENSION.test(s) ? s : null; }
    case 'duration': { const s = lower(v); return DURATION.test(s) ? s : null; }
    case 'fontFamily': return safeFontName(Array.isArray(v) ? v[0] : String(v ?? '').split(',')[0]);
    case 'fontWeight': return safeNumber(typeof v === 'string' ? Number(v) : v, 1, 1000);
    case 'number': return safeNumber(typeof v === 'string' ? Number(v) : v, -100000, 100000);
    case 'typography': {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
      const family = safeFontName(Array.isArray(v.fontFamily) ? v.fontFamily[0] : String(v.fontFamily ?? '').split(',')[0]);
      const size = leafValue('dimension', v.fontSize);
      const weight = leafValue('fontWeight', v.fontWeight ?? 400);
      if (!family || !size || weight == null) return null;
      const lh = typeof v.lineHeight === 'string' && DIMENSION.test(lower(v.lineHeight)) ? lower(v.lineHeight) : safeNumber(typeof v.lineHeight === 'string' ? Number(v.lineHeight) : v.lineHeight, 0.5, 5);
      const ls = v.letterSpacing != null ? leafValue('dimension', v.letterSpacing) : null;
      return { fontFamily: family, fontSize: size, fontWeight: weight, ...(lh != null && { lineHeight: lh }), ...(ls && { letterSpacing: ls }) };
    }
    default: return null;
  }
}

// Structured shadow layers from the snapshot (already numbers), re-validated.
function shadowTokens(shadows) {
  const out = [];
  for (const sh of (Array.isArray(shadows) ? shadows : []).slice(0, 12)) {
    const layers = [];
    for (const l of (Array.isArray(sh?.layers) ? sh.layers : []).slice(0, 6)) {
      const hex = safeHex(l?.color);
      const [x, y, blur, spread] = ['x', 'y', 'blur', 'spread'].map((k) => safeNumber(l?.[k], -512, 512));
      if (!hex || [x, y, blur, spread].some((n) => n == null) || blur < 0) continue;
      const a = l.a == null ? 1 : safeNumber(l.a, 0, 1);
      if (a == null) continue;
      const alpha = a < 1 ? Math.round(a * 255).toString(16).padStart(2, '0') : '';
      layers.push({
        color: `${hex}${alpha}`, offsetX: `${x}px`, offsetY: `${y}px`, blur: `${blur}px`, spread: `${spread}px`,
        ...(l.inset === true && { inset: true }),
      });
    }
    if (layers.length) out.push(layers);
  }
  return out;
}

/**
 * Validate a snapshot's flat token map ({ path: { type, value } }).
 * Returns { tokens: Map<path, { type, value, alias? }>, dropped }.
 * `alias` is set on tokens whose $value is a reference; `value` is then the
 * reference string, and `resolved` holds the final literal.
 */
export function sanitizeTokens(flat, { shadows = [] } = {}) {
  const dropped = { tokens: 0, aliases: 0 };
  const raw = new Map();
  for (const [path, t] of Object.entries(flat && typeof flat === 'object' ? flat : {}).slice(0, MAX_TOKENS)) {
    if (!validPath(path) || !t || typeof t !== 'object' || !TYPES.has(t.type)) { dropped.tokens++; continue; }
    if (t.type === 'shadow') { dropped.tokens++; continue; } // raw CSS strings; structured shadows are added below
    const a = typeof t.value === 'string' ? ALIAS.exec(t.value.trim()) : null;
    if (a) { raw.set(path, { type: t.type, alias: a[1] }); continue; }
    const value = leafValue(t.type, t.value);
    if (value == null) { dropped.tokens++; continue; }
    raw.set(path, { type: t.type, value });
  }
  shadowTokens(shadows).forEach((layers, i) => raw.set(`primitive.shadow.e${i + 1}`, { type: 'shadow', value: layers }));

  const resolve = (path, seen = new Set()) => {
    const t = raw.get(path);
    if (!t || seen.has(path) || seen.size > 8) return null;
    if (!t.alias) return t;
    seen.add(path);
    const target = resolve(t.alias, seen);
    return target && target.type === t.type ? target : null;
  };

  const tokens = new Map();
  for (const [path, t] of raw) {
    const end = resolve(path);
    if (!end) { dropped.aliases += t.alias ? 1 : 0; dropped.tokens += t.alias ? 0 : 1; continue; }
    if (t.alias) tokens.set(path, { type: t.type, value: `{${t.alias}}`, alias: t.alias, resolved: end.value });
    else tokens.set(path, { type: t.type, value: t.value, resolved: t.value });
  }
  return { tokens, dropped };
}

export function toTree(tokens) {
  const root = {};
  for (const [path, t] of tokens) {
    const parts = path.split('.');
    let node = root;
    for (const p of parts.slice(0, -1)) node = (node[p] ??= {});
    node[parts[parts.length - 1]] = { $value: t.value, $type: t.type };
  }
  return root;
}

/**
 * snapshot      the light snapshot to sync
 * darkSnapshot  optional second capture of the same site in dark mode; its
 *               literal colours become the "dark" mode of matching paths
 * info          { snapshotId }
 */
export function buildFigmaDto({ snapshot, darkSnapshot = null, info = {} }) {
  const light = sanitizeTokens(snapshot?.tokens, { shadows: snapshot?.shadows });
  const dark = {};
  if (darkSnapshot) {
    const d = sanitizeTokens(darkSnapshot.tokens, { shadows: darkSnapshot.shadows });
    for (const [path, t] of light.tokens) {
      const dt = d.tokens.get(path);
      if (t.type === 'color' && !t.alias && dt && dt.type === 'color' && !dt.alias && dt.value !== t.value) dark[path] = dt.value;
    }
  }
  const hasDark = Object.keys(dark).length > 0;
  return {
    kind: 'designlang.figma',
    v: 1,
    site: safeHost(snapshot?.finalUrl) || safeHost(snapshot?.url),
    capturedAt: safeIsoDate(snapshot?.capturedAt),
    snapshotId: typeof info.snapshotId === 'string' && /^[0-9a-f-]{36}$/i.test(info.snapshotId) ? info.snapshotId : null,
    modes: hasDark ? ['light', 'dark'] : ['light'],
    dtcg: toTree(light.tokens),
    ...(hasDark && { dark }),
    counts: { tokens: light.tokens.size, dropped: light.dropped.tokens + light.dropped.aliases, darkOverrides: Object.keys(dark).length },
  };
}
