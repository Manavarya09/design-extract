// Token values come from someone else's website, and end up inside CSS, SCSS,
// Swift, Kotlin, XML and Dart files and a rendered page. Each value is checked
// against a strict pattern for its type and dropped (null) when it does not
// fit, so nothing like `red; } body { ... }` or a stray quote survives.
// Whole-value references like "{primitive.color.brand.primary}" are allowed.

const NUM = '-?(?:\\d+\\.?\\d*|\\.\\d+)';
const LENGTH = new RegExp(`^${NUM}(?:px|rem|em|%|vw|vh|pt|ch)?$`);
const HEX = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const COLOR_FN = /^(?:rgb|rgba|hsl|hsla)\(\s*[-+0-9.%\s,/]+(?:deg)?\s*\)$/i;
const REF = /^\{[A-Za-z0-9_.-]{1,120}\}$/;
const FAMILY_NAME = /^[A-Za-z0-9][A-Za-z0-9 ._-]{0,60}$/;
const GENERIC_FAMILY = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace']);
const WEIGHT_WORDS = new Set(['normal', 'bold', 'lighter', 'bolder']);
const DURATION = /^\d+(?:\.\d+)?(?:ms|s)$/;
const BORDER_STYLES = new Set(['solid', 'dashed', 'dotted', 'double', 'none']);

export const isRef = (v) => typeof v === 'string' && REF.test(v);

export function cleanColor(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (isRef(s) || HEX.test(s)) return s;
  return COLOR_FN.test(s) && s.length <= 60 ? s : null;
}

export function cleanDimension(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? `${v}px` : null;
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return isRef(s) || (LENGTH.test(s) && s.length <= 20) ? s : null;
}

export function cleanFontFamily(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (isRef(s)) return s;
  const parts = s.split(',').map((p) => p.trim().replace(/^["']|["']$/g, '').trim());
  if (!parts.length || parts.length > 6) return null;
  if (!parts.every((p) => FAMILY_NAME.test(p) || GENERIC_FAMILY.has(p))) return null;
  return parts.join(', ');
}

function splitTop(s, sep) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth += 1;
    if (ch === ')') depth -= 1;
    if (depth < 0) return null;
    if (ch === sep && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (depth !== 0) return null;
  out.push(cur);
  return out;
}

// "0 4px 12px rgba(0,0,0,.1)", "inset 0 1px 0 #fff", layers separated by commas.
export function cleanShadow(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().replace(/\s+/g, ' ');
  if (isRef(s)) return s;
  if (s.length > 300) return null;
  const layers = splitTop(s, ',');
  if (!layers || layers.length > 6) return null;
  for (const layer of layers) {
    const parts = splitTop(layer.trim(), ' ');
    if (!parts || parts.length < 2 || parts.length > 7) return null;
    let lengths = 0;
    for (const p of parts) {
      if (p === 'inset') continue;
      if (LENGTH.test(p)) { lengths += 1; continue; }
      if (HEX.test(p) || COLOR_FN.test(p)) continue;
      return null;
    }
    if (lengths < 2 || lengths > 4) return null;
  }
  return s;
}

export function cleanDuration(v) {
  return typeof v === 'string' && DURATION.test(v.trim()) ? v.trim() : null;
}

export function cleanWeight(v) {
  if (typeof v === 'number') return v >= 1 && v <= 1000 ? String(v) : null;
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return isRef(s) || /^\d{1,4}$/.test(s) || WEIGHT_WORDS.has(s) ? s : null;
}

export function cleanLineHeight(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 && v < 20 ? String(v) : null;
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return isRef(s) || /^(?:\d+\.?\d*|\.\d+)$/.test(s) || cleanDimension(s) ? s : null;
}

function cleanObject(v, spec) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  for (const [k, clean] of Object.entries(spec)) {
    if (v[k] == null) continue;
    const c = clean(v[k]);
    if (c != null) out[k] = c;
  }
  return Object.keys(out).length ? out : null;
}

const TYPOGRAPHY = {
  fontFamily: cleanFontFamily, fontSize: cleanDimension, fontWeight: cleanWeight, lineHeight: cleanLineHeight,
  letterSpacing: cleanDimension,
};
const BORDER = {
  color: cleanColor, width: cleanDimension, style: (s) => (BORDER_STYLES.has(s) ? s : null),
};

/**
 * A token's value cleaned by its type, or null when it must be dropped.
 * Unknown types are dropped: we only publish what we know how to check.
 */
export function cleanTokenValue(type, value) {
  switch (type) {
    case 'color': return cleanColor(value);
    case 'dimension': return cleanDimension(value);
    case 'fontFamily': return cleanFontFamily(value);
    case 'shadow': return typeof value === 'string' ? cleanShadow(value) : null;
    case 'duration': return cleanDuration(value);
    case 'fontWeight': return cleanWeight(value);
    case 'number': return typeof value === 'number' && Number.isFinite(value) ? value : null;
    case 'typography': return cleanObject(value, TYPOGRAPHY);
    case 'border': return cleanObject(value, BORDER);
    default: return null;
  }
}

// A map of dotted names to { type, value }, every value cleaned, bad ones gone.
export function cleanTokenMap(flat, max = 400) {
  const out = {};
  for (const [name, tok] of Object.entries(flat || {}).slice(0, max)) {
    if (!/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(name) || name.length > 120) continue;
    if (/(^|\.)(__proto__|constructor|prototype)(\.|$)/.test(name)) continue;
    if (!tok || typeof tok.type !== 'string') continue;
    const value = cleanTokenValue(tok.type, tok.value);
    if (value != null) out[name] = { type: tok.type, value };
  }
  return out;
}

// For output files. Removes anything that could end a declaration, a string or
// a comment in CSS, SCSS, XML, Swift, Kotlin or Dart, as a second line of
// defence behind the strict patterns above.
// Repeated until nothing changes: one pass can join the halves of "/;/" into
// a "//" that was not there before.
export function inertText(v) {
  let out = String(v);
  for (;;) {
    const next = out.replace(/[\u0000-\u001f\u007f;{}<>\\"'`$]|\/\*|\*\/|\/\//g, '');
    if (next === out) return out;
    out = next;
  }
}
