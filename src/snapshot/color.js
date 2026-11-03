// Colour maths for the snapshot diff. Distances are measured in OKLab, which
// tracks perceived difference far better than the RGB Euclidean distance that
// src/drift.js uses. deltaE is 100 x the Euclidean distance in OKLab, so
// 1.0 is about one just-noticeable difference.

export function parseHex(hex) {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().toLowerCase().replace(/^#/, '');
  if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('');
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(h)) return null;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
  };
}

export function toHex({ r, g, b }) {
  const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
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

// Returns Infinity when either value is not a parseable colour.
export function deltaE(hexA, hexB) {
  const a = hexToOklab(hexA), b = hexToOklab(hexB);
  if (!a || !b) return Infinity;
  return 100 * Math.sqrt((a.L - b.L) ** 2 + (a.a - b.a) ** 2 + (a.b - b.b) ** 2);
}

// Composite a translucent colour onto an opaque backdrop and return #rrggbb.
export function compositeOver(fg, bg) {
  const f = typeof fg === 'string' ? parseHex(fg) : fg;
  const b = (typeof bg === 'string' ? parseHex(bg) : bg) || { r: 255, g: 255, b: 255 };
  if (!f) return null;
  const a = f.a == null ? 1 : f.a;
  return toHex({
    r: f.r * a + b.r * (1 - a),
    g: f.g * a + b.g * (1 - a),
    b: f.b * a + b.b * (1 - a),
  });
}

// One-to-one greedy matching. Every pair closer than maxDe is a candidate;
// candidates are taken from the closest up, and each item is used at most once.
// This keeps a hue shift of one swatch from reading as "one removed, one
// added". Ties break on index so the result never depends on call order.
// `a` and `b` are arrays of hex strings (or objects read through `get`).
export function matchColors(a, b, { maxDe = 10, get = x => x } = {}) {
  const pairs = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      const d = deltaE(get(a[i]), get(b[j]));
      if (d < maxDe) pairs.push({ i, j, d });
    }
  }
  pairs.sort((p, q) => p.d - q.d || p.i - q.i || p.j - q.j);
  const usedA = new Set(), usedB = new Set(), matches = [];
  for (const p of pairs) {
    if (usedA.has(p.i) || usedB.has(p.j)) continue;
    usedA.add(p.i); usedB.add(p.j);
    matches.push({ a: a[p.i], b: b[p.j], ai: p.i, bj: p.j, deltaE: p.d });
  }
  matches.sort((p, q) => p.ai - q.ai);
  return {
    matches,
    unmatchedA: a.filter((_, i) => !usedA.has(i)),
    unmatchedB: b.filter((_, j) => !usedB.has(j)),
  };
}
