// CSS declarations for the kit, validated one by one.
//
// A component in the kit is a set of declarations (property -> value). Every
// value, whether it was measured on the source site or written by the model,
// passes through here before it is rendered or shipped. The set of properties
// and the shape of every value is fixed, so no declaration can carry a url(),
// an expression, a quote, a semicolon or a brace. That is what lets the
// preview be plain CSS in a sandboxed iframe with no network at all.

const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/;
const COLOR_VAR = /^var\(--color-[a-z0-9-]{1,30}\)$/;
const LEN = /^-?\d{1,4}(\.\d{1,2})?(px|rem|em|%)?$/;
const LEN_VAR = /^var\(--(radius|space|text)-\d{1,3}\)$/;
const EASING = /^(ease|ease-in|ease-out|ease-in-out|linear|cubic-bezier\(-?\d(\.\d{1,3})?, ?-?\d(\.\d{1,3})?, ?-?\d(\.\d{1,3})?, ?-?\d(\.\d{1,3})?\))$/;

export function normalizeColor(v) {
  const s = String(v ?? '').trim();
  const lower = s.toLowerCase();
  if (HEX.test(lower)) return lower;
  if (/^#[0-9a-f]{3}$/.test(lower)) return `#${lower.slice(1).split('').map((c) => c + c).join('')}`;
  if (lower === 'transparent') return 'transparent';
  if (lower === 'currentcolor') return 'currentColor';
  if (COLOR_VAR.test(s)) return s;
  return null;
}

// "rgb(10, 20, 30)" or "rgba(10, 20, 30, 0.5)" from getComputedStyle -> hex.
export function cssColorToHex(raw) {
  const m = /^rgba?\(\s*(\d{1,3})[ ,]+(\d{1,3})[ ,]+(\d{1,3})(?:[ ,/]+([\d.]+%?))?\s*\)$/.exec(String(raw ?? '').trim());
  if (!m) return normalizeColor(raw);
  const h = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
  let a = m[4] == null ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  if (!Number.isFinite(a)) a = 1;
  if (a <= 0.01) return 'transparent';
  const base = `#${h(m[1])}${h(m[2])}${h(m[3])}`;
  return a >= 0.99 ? base : `${base}${h(Math.round(a * 255))}`;
}

function length(v, { min = -2000, max = 4000, allowAuto = false, allowVar = true } = {}) {
  const s = String(v ?? '').trim();
  if (allowAuto && s === 'auto') return s;
  if (allowVar && LEN_VAR.test(s)) return s;
  if (!LEN.test(s)) return null;
  const n = parseFloat(s);
  if (!(n >= min && n <= max)) return null;
  return /^-?0(\.0+)?(px|rem|em|%)?$/.test(s) ? '0' : s;
}

function lengths(v, count, opts) {
  const parts = String(v ?? '').trim().split(/\s+/);
  if (parts.length < 1 || parts.length > count) return null;
  const out = parts.map((p) => length(p, opts));
  return out.every((x) => x != null) ? out.join(' ') : null;
}

const oneOf = (...vals) => (v) => (vals.includes(String(v ?? '').trim()) ? String(v).trim() : null);
const len = (opts) => (v) => length(v, opts);
const len4 = (opts) => (v) => lengths(v, 4, opts);

function unit(min, max) {
  return (v) => {
    const s = String(v ?? '').trim();
    if (!/^\d(\.\d{1,3})?$/.test(s)) return null;
    const n = parseFloat(s);
    return n >= min && n <= max ? String(n) : null;
  };
}

function shadow(v) {
  const s = String(v ?? '').trim();
  if (s === 'none') return 'none';
  const layers = s.split(/,(?![^(]*\))/).map((l) => l.trim());
  if (layers.length > 4) return null;
  const out = [];
  for (const layer of layers) {
    const m = /^(inset )?(-?[\d.]+(?:px)?) (-?[\d.]+(?:px)?)(?: (-?[\d.]+(?:px)?))?(?: (-?[\d.]+(?:px)?))? (#[0-9a-fA-F]{6,8}|var\(--color-[a-z0-9-]{1,30}\))$/.exec(layer);
    if (!m) return null;
    const dims = [m[2], m[3], m[4], m[5]].filter((d) => d != null)
      .map((d) => length(d.endsWith('px') ? d : `${d}px`, { min: -200, max: 400, allowVar: false }));
    if (dims.some((d) => d == null)) return null;
    const c = normalizeColor(m[6]);
    if (!c) return null;
    out.push(`${m[1] || ''}${dims.map((d) => (d === '0' ? '0' : d)).join(' ')} ${c}`);
  }
  return out.join(', ');
}

function transition(v) {
  const s = String(v ?? '').trim();
  if (s === 'none') return s;
  const m = /^(all|color|background-color|border-color|box-shadow|opacity|transform) (\d{1,4}(?:ms|s))(?: ([a-z-]+(?:\([^)]*\))?))?$/.exec(s);
  if (!m) return null;
  if (m[3] && !EASING.test(m[3])) return null;
  return s;
}

const font = (v) => (/^var\(--font-(heading|body|mono)\)$/.test(String(v ?? '').trim()) ? String(v).trim() : null);

function transform(v) {
  const s = String(v ?? '').trim();
  if (s === 'none') return s;
  return /^(translate(X|Y)?\(-?\d{1,3}(\.\d)?px\)|scale\(\d(\.\d{1,3})?\))$/.test(s) ? s : null;
}

function columns(v) {
  const s = String(v ?? '').trim();
  const m = /^repeat\(([1-6]), ?minmax\(0, ?1fr\)\)$/.exec(s);
  return m ? `repeat(${m[1]}, minmax(0, 1fr))` : s === 'none' ? s : null;
}

// property -> validator. Longhands only where a shorthand could hide a url().
export const PROPS = {
  // colour
  'color': normalizeColor,
  'background-color': normalizeColor,
  'border-color': normalizeColor,
  'outline-color': normalizeColor,
  // box
  'padding': len4({ min: 0, max: 400 }),
  'margin': len4({ min: -200, max: 400, allowAuto: true }),
  'margin-bottom': len({ min: 0, max: 400 }),
  'margin-top': len({ min: 0, max: 400 }),
  'gap': len({ min: 0, max: 200 }),
  'width': len({ min: 0, max: 2400, allowAuto: true }),
  'min-width': len({ min: 0, max: 2400 }),
  'max-width': len({ min: 0, max: 2400 }),
  'height': len({ min: 0, max: 1200, allowAuto: true }),
  'min-height': len({ min: 0, max: 1200 }),
  'border-width': len4({ min: 0, max: 20, allowVar: false }),
  'border-style': oneOf('none', 'solid', 'dashed', 'dotted'),
  'border-radius': len4({ min: 0, max: 999 }),
  'box-shadow': shadow,
  'outline-style': oneOf('none', 'solid', 'auto', 'dashed'),
  'outline-width': len({ min: 0, max: 12, allowVar: false }),
  'outline-offset': len({ min: -12, max: 24, allowVar: false }),
  'opacity': unit(0, 1),
  // layout
  'display': oneOf('block', 'flex', 'inline-flex', 'inline-block', 'grid', 'inline'),
  'flex-direction': oneOf('row', 'column'),
  'flex-wrap': oneOf('wrap', 'nowrap'),
  'align-items': oneOf('flex-start', 'center', 'flex-end', 'stretch', 'baseline'),
  'justify-content': oneOf('flex-start', 'center', 'flex-end', 'space-between', 'space-around'),
  'grid-template-columns': columns,
  'text-align': oneOf('left', 'center', 'right'),
  'white-space': oneOf('nowrap', 'normal'),
  'overflow': oneOf('visible', 'hidden'),
  'position': oneOf('static', 'relative', 'sticky'),
  'top': len({ min: 0, max: 200 }),
  // type
  'font-family': font,
  'font-size': len({ min: 6, max: 200 }),
  'font-weight': (v) => (/^[1-9]00$/.test(String(v ?? '').trim()) ? String(v).trim() : null),
  'font-style': oneOf('normal', 'italic'),
  'line-height': (v) => {
    const s = String(v ?? '').trim();
    if (s === 'normal') return s;
    if (/^\d(\.\d{1,3})?$/.test(s) && parseFloat(s) >= 0.8 && parseFloat(s) <= 3) return s;
    return length(s, { min: 6, max: 300, allowVar: false });
  },
  'letter-spacing': len({ min: -5, max: 20, allowVar: false }),
  'text-transform': oneOf('none', 'uppercase', 'lowercase', 'capitalize'),
  'text-decoration-line': oneOf('none', 'underline', 'line-through'),
  'text-underline-offset': len({ min: 0, max: 12, allowVar: false }),
  // motion and feel
  'cursor': oneOf('pointer', 'default', 'not-allowed', 'text'),
  'transition': transition,
  'transform': transform,
  'pointer-events': oneOf('none', 'auto'),
};

export const MAX_DECLS = 40;

/**
 * Keep the declarations that pass. Returns { decl, dropped } where dropped
 * lists the property names that were refused (never their values).
 */
export function sanitizeDecl(input) {
  const decl = {};
  const dropped = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { decl, dropped };
  for (const [rawKey, raw] of Object.entries(input).slice(0, 80)) {
    const key = String(rawKey).toLowerCase();
    const check = Object.hasOwn(PROPS, key) ? PROPS[key] : null;
    const value = check && (typeof raw === 'string' || typeof raw === 'number') ? check(String(raw)) : null;
    if (value == null) { dropped.push(key.slice(0, 40)); continue; }
    if (Object.keys(decl).length >= MAX_DECLS) { dropped.push(key.slice(0, 40)); continue; }
    decl[key] = value;
  }
  return { decl, dropped };
}

export function declToCss(decl) {
  return Object.entries(decl || {}).map(([k, v]) => `${k}:${v}`).join(';');
}
