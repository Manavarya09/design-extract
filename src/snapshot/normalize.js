// Normalisation: this is where measurement noise is removed before diffing.
// Everything here is pure and deterministic.

import { parseHex, toHex, compositeOver } from './color.js';
import { parseColor } from '../utils.js';

export const MAX_TOKEN_LENGTH_PX = 128;      // above this a length is a layout width, not a token
export const MIN_ALPHA = 0.05;               // fainter colours are invisible
export const MIN_COLOR_SHARE = 0.001;        // colours below this share AND below MIN_COLOR_COUNT are dropped
export const MIN_COLOR_COUNT = 3;

const GENERIC_FONTS = new Set([
  'sans-serif', 'serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif',
  'ui-serif', 'ui-monospace', 'ui-rounded', '-apple-system', 'blinkmacsystemfont',
  'emoji', 'math', 'fangsong',
]);

// Lowercase #rrggbb from a hex string or an extraction colour object, with
// translucent values composited onto `backdrop`. Returns null for colours that
// are unparseable or effectively invisible.
export function normalizeColor(value, backdrop = '#ffffff') {
  if (value == null) return null;
  let rgb = null;
  if (typeof value === 'string') rgb = parseHex(value);
  else if (typeof value === 'object') {
    if (value.rgb && typeof value.rgb.r === 'number') rgb = { r: value.rgb.r, g: value.rgb.g, b: value.rgb.b, a: value.rgb.a ?? 1 };
    else if (typeof value.hex === 'string') rgb = parseHex(value.hex);
  }
  if (!rgb) return null;
  if (rgb.a < MIN_ALPHA) return null;
  if (rgb.a < 1) return compositeOver(rgb, backdrop);
  return toHex(rgb);
}

export function normalizeFont(name) {
  if (name == null) return null;
  const first = String(typeof name === 'object' ? name.name : name).split(',')[0];
  let f = first.trim().replace(/^['"]+|['"]+$/g, '').trim().toLowerCase();
  f = f.replace(/\s+(variable|vf)$/i, '').trim();
  if (!f || GENERIC_FONTS.has(f)) return null;
  return f;
}

// Round to the nearest 0.5 px.
export function roundLength(n) {
  return Math.round(n * 2) / 2;
}

// '16px' | 16 | { value: 16 } -> number or null. rem/em are not resolved.
export function parsePx(v) {
  if (v == null) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'object') return parsePx(v.value ?? v.size ?? null);
  const m = String(v).trim().match(/^(-?\d*\.?\d+)\s*(px)?$/i);
  return m ? Number(m[1]) : null;
}

// Lengths that can be design tokens: positive, at most 128 px, rounded to 0.5.
// Sorted ascending and de-duplicated.
export function normalizeLengths(list, { allowZero = false } = {}) {
  const out = new Set();
  for (const raw of list || []) {
    const n = parsePx(raw);
    if (n == null) continue;
    if (n < 0 || n > MAX_TOKEN_LENGTH_PX) continue;
    if (n === 0 && !allowZero) continue;
    out.add(roundLength(n));
  }
  return [...out].sort((a, b) => a - b);
}

// '0.24s' | '240ms' | 240 -> ms (integer) or null.
export function parseDurationMs(v) {
  if (v == null) return null;
  if (typeof v === 'number') return Math.round(v);
  if (typeof v === 'object') return parseDurationMs(v.ms ?? v.value ?? v.css ?? null);
  const m = String(v).trim().match(/^(-?\d*\.?\d+)\s*(ms|s)?$/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Math.round((m[2] || '').toLowerCase() === 's' ? n * 1000 : n);
}

// 'rgba(23, 23, 23, 0.06)' | '#fff' -> { hex, a } or null.
export function parseCssColor(str) {
  if (typeof str !== 'string') return null;
  const s = str.trim();
  const rgba = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
  if (rgba) {
    let a = 1;
    if (rgba[4] != null) a = rgba[4].endsWith('%') ? parseFloat(rgba[4]) / 100 : Number(rgba[4]);
    return { hex: toHex({ r: +rgba[1], g: +rgba[2], b: +rgba[3] }), a: Math.round(a * 100) / 100 };
  }
  const p = parseHex(s);
  if (p) return { hex: toHex(p), a: Math.round(p.a * 100) / 100 };
  // oklab()/lab()/color() and the rest: Chrome emits these for modern palettes.
  const q = parseColor(s);
  return q ? { hex: toHex(q), a: Math.round((q.a ?? 1) * 100) / 100 } : null;
}

export const round1 = n => Math.round(n * 10) / 10;
export const round3 = n => Math.round(n * 1000) / 1000;
