// Colour helpers for Brand Check: parse a CSS colour literal to sRGB and
// measure distance in OKLab (dE = 100 x Euclidean distance), the same metric
// the snapshot diff uses. Pure functions, no dependencies.

const NAMED = {
  white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000', blue: '#0000ff',
  yellow: '#ffff00', orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', gray: '#808080',
  grey: '#808080', silver: '#c0c0c0', maroon: '#800000', navy: '#000080', teal: '#008080',
  aqua: '#00ffff', cyan: '#00ffff', lime: '#00ff00', fuchsia: '#ff00ff', magenta: '#ff00ff',
  olive: '#808000', brown: '#a52a2a', gold: '#ffd700', indigo: '#4b0082', violet: '#ee82ee',
  crimson: '#dc143c', coral: '#ff7f50', salmon: '#fa8072', tomato: '#ff6347', turquoise: '#40e0d0',
  lightgray: '#d3d3d3', lightgrey: '#d3d3d3', darkgray: '#a9a9a9', darkgrey: '#a9a9a9',
  whitesmoke: '#f5f5f5', ivory: '#fffff0', beige: '#f5f5dc',
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const hex2 = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');

export function isHex6(s) {
  return typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);
}

// '#abc' / '#aabbcc' / '#aabbccdd' -> { hex: '#aabbcc', alpha }, else null.
function parseHex(raw) {
  const m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(raw);
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
  const alpha = h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1;
  return { hex: `#${h.slice(0, 6)}`, alpha };
}

function channel(s) {
  const t = String(s).trim();
  return t.endsWith('%') ? (parseFloat(t) / 100) * 255 : parseFloat(t);
}

function parseAlpha(s) {
  if (s == null || s === '') return 1;
  const t = String(s).trim();
  const v = t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t);
  return Number.isFinite(v) ? clamp(v, 0, 1) : 1;
}

function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

// Parse a CSS colour literal. Returns { hex, alpha } or null when it is not a
// literal we can read (var(), oklch(), a keyword...).
export function parseColor(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s[0] === '#') return parseHex(s);

  const fn = /^(rgba?|hsla?)\(\s*([^)]*)\)$/i.exec(s);
  if (fn) {
    const parts = fn[2].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 3) return null;
    const alpha = parseAlpha(parts[3]);
    if (/^rgb/i.test(fn[1])) {
      const [r, g, b] = parts.slice(0, 3).map(channel);
      if (![r, g, b].every(Number.isFinite)) return null;
      return { hex: `#${hex2(r)}${hex2(g)}${hex2(b)}`, alpha };
    }
    const h = parseFloat(parts[0]);
    const sat = parseFloat(parts[1]) / 100;
    const lig = parseFloat(parts[2]) / 100;
    if (![h, sat, lig].every(Number.isFinite)) return null;
    const [r, g, b] = hslToRgb(((h % 360) + 360) % 360, clamp(sat, 0, 1), clamp(lig, 0, 1));
    return { hex: `#${hex2(r)}${hex2(g)}${hex2(b)}`, alpha };
  }

  const named = NAMED[s.toLowerCase()];
  return named ? { hex: named, alpha: 1 } : null;
}

export function isNamedColor(word) {
  return Object.hasOwn(NAMED, String(word).toLowerCase());
}

function toLinear(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex) {
  const n = parseInt(String(hex).slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// sRGB hex -> OKLab [L, a, b].
export function toOklab(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

// Perceptual distance, 100 x OKLab Euclidean. Identical colours give 0.
export function deltaE(hexA, hexB) {
  if (!isHex6(hexA) || !isHex6(hexB)) return Infinity;
  const a = toOklab(hexA);
  const b = toOklab(hexB);
  return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function relLum(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fg, bg) {
  if (!isHex6(fg) || !isHex6(bg)) return null;
  const la = relLum(fg);
  const lb = relLum(bg);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
