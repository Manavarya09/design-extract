// Easing curves for the motion page: parse a CSS timing function into the four
// control points of a cubic Bezier so the page can draw it, and name common ones.

const KEYWORDS = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

const NUM = '(-?\\d*\\.?\\d+)';
const BEZIER = new RegExp(`^cubic-bezier\\(\\s*${NUM}\\s*,\\s*${NUM}\\s*,\\s*${NUM}\\s*,\\s*${NUM}\\s*\\)$`, 'i');

// [x1, y1, x2, y2] or null (steps(), spring, anything we cannot draw).
// x values must lie in 0..1 for a valid CSS curve.
export function easingPoints(css) {
  const v = String(css || '').trim().toLowerCase();
  if (KEYWORDS[v]) return KEYWORDS[v];
  const m = BEZIER.exec(v);
  if (!m) return null;
  const p = m.slice(1, 5).map(Number);
  if (p[0] < 0 || p[0] > 1 || p[2] < 0 || p[2] > 1) return null;
  return p;
}

// A normalised CSS timing function that is safe in an attribute and a style
// value, or null.
export function safeEasing(css) {
  const v = String(css || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const p = easingPoints(v);
  return p ? (KEYWORDS[v] ? v : `cubic-bezier(${p.join(', ')})`) : null;
}

export function easingName(css) {
  const p = easingPoints(css);
  if (!p) return 'custom';
  const key = String(css).trim().toLowerCase();
  if (KEYWORDS[key]) return key;
  const [x1, y1, x2, y2] = p;
  if (y1 > 1 || y2 > 1 || y1 < 0 || y2 < 0) return 'springy';
  if (x1 < 0.1 && x2 > 0.5) return 'ease-out';
  if (x1 > 0.3 && x2 > 0.9) return 'ease-in';
  return 'custom';
}

// SVG path for the curve in a 100 x 100 box (y up).
export function curvePath([x1, y1, x2, y2]) {
  const f = (n) => Math.round(n * 1000) / 10;
  return `M0 100 C${f(x1)} ${100 - f(y1)} ${f(x2)} ${100 - f(y2)} 100 0`;
}
