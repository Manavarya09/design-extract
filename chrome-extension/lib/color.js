// Colour helpers for the popup preview. These follow the engine's snapshot
// code (src/snapshot/color.js and normalize.js): colours are #rrggbb, faint
// ones are dropped, translucent ones are composited onto the page background,
// and distance is measured in OKLab (deltaE is 100 x the OKLab distance, so
// 1.0 is about one just-noticeable difference).
//
// Pure ES module with no browser APIs, so website/lib/extension.test.js can
// run it under node:test.

export const MIN_ALPHA = 0.05;

export function parseHex(hex) {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().toLowerCase().replace(/^#/, '');
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(h)) return null;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
  };
}

export function toHex({ r, g, b }) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

// 'rgb(1, 2, 3)', 'rgba(1 2 3 / 50%)', '#fff' -> { r, g, b, a } or null.
export function parseCssColor(value) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  const m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
  if (m) {
    let a = 1;
    if (m[4] != null) a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : Number(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a: Math.max(0, Math.min(1, a)) };
  }
  return parseHex(s);
}

export function compositeOver(fg, bg) {
  const b = bg || { r: 255, g: 255, b: 255 };
  const a = fg.a == null ? 1 : fg.a;
  return toHex({
    r: fg.r * a + b.r * (1 - a),
    g: fg.g * a + b.g * (1 - a),
    b: fg.b * a + b.b * (1 - a),
  });
}

// '#rrggbb' for a CSS colour string, translucent values composited onto
// `backdrop`. Null for unparseable or invisible colours.
export function normalizeColor(value, backdrop = '#ffffff') {
  const rgb = parseCssColor(value);
  if (!rgb || rgb.a < MIN_ALPHA) return null;
  if (rgb.a < 1) return compositeOver(rgb, parseHex(backdrop));
  return toHex(rgb);
}

function srgbToLinear(v) {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function hexToOklab(hex) {
  const rgb = typeof hex === 'string' ? parseHex(hex) : hex;
  if (!rgb) return null;
  const r = srgbToLinear(rgb.r), g = srgbToLinear(rgb.g), b = srgbToLinear(rgb.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

// Infinity when either side is not a colour.
export function deltaE(hexA, hexB) {
  const a = hexToOklab(hexA), b = hexToOklab(hexB);
  if (!a || !b) return Infinity;
  return 100 * Math.sqrt((a.L - b.L) ** 2 + (a.a - b.a) ** 2 + (a.b - b.b) ** 2);
}

// HSL in degrees and percent, as the engine's colour roles use.
export function hsl(hex) {
  const c = parseHex(hex);
  if (!c) return { h: 0, s: 0, l: 0 };
  const r = c.r / 255, g = c.g / 255, b = c.b / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: s * 100, l: l * 100 };
}

// The engine's test for "could be a brand colour": saturated, not near black or white.
export function isChromatic(hex) {
  const { s, l } = hsl(hex);
  return s > 25 && l > 5 && l < 95;
}

function luminance(hex) {
  const c = parseHex(hex);
  if (!c) return 0;
  return 0.2126 * srgbToLinear(c.r) + 0.7152 * srgbToLinear(c.g) + 0.0722 * srgbToLinear(c.b);
}

// WCAG contrast ratio, 1 to 21.
export function contrastRatio(a, b) {
  const la = luminance(a), lb = luminance(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

// White or navy, whichever reads better on `hex`.
export function inkOn(hex) {
  return contrastRatio(hex, '#ffffff') >= contrastRatio(hex, '#1b1d3a') ? '#ffffff' : '#1b1d3a';
}
