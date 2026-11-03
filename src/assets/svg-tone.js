// What colours an svg is drawn in, and whether it is a light, dark or coloured
// mark. Used to tell a logo meant for dark backgrounds from one meant for
// light ones, whatever the file is called.

import { parseColor, rgbToHex, rgbToHsl } from '../utils.js';
import { bboxOf, collectShapes, flattenPath, parsePath } from './svg-path.js';

function luminance({ r, g, b }) {
  const f = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export { luminance };

function weightOf(shape) {
  const polys = flattenPath(parsePath(shape.d), shape.matrix);
  const box = bboxOf(polys);
  if (!box) return 0;
  const area = box.w * box.h;
  if (shape.fill !== 'none') return Math.max(area, 1e-6);
  const sw = (shape.strokeWidth || 1) * Math.abs(Math.sqrt(Math.abs(shape.matrix[0] * shape.matrix[3] - shape.matrix[1] * shape.matrix[2])) || 1);
  return Math.max((box.w + box.h) * 2 * sw, 1e-6);
}

/**
 * The paints of an svg tree: [{ hex, weight }] (strongest first), plus whether
 * any shape uses currentColor and whether any uses a gradient or pattern.
 */
export function svgPaints(root, opts) {
  const byHex = new Map();
  let current = false;
  let gradient = false;
  for (const s of collectShapes(root, opts)) {
    const w = weightOf(s);
    const paint = s.fill !== 'none' ? s.fill : s.stroke;
    if (!paint || paint === 'none') continue;
    if (/^url\(/i.test(paint)) { gradient = true; continue; }
    if (/^currentcolor$/i.test(paint)) { current = true; continue; }
    const c = parseColor(paint);
    if (!c || c.a === 0) continue;
    const hex = rgbToHex(c);
    byHex.set(hex, (byHex.get(hex) || 0) + w);
  }
  const total = [...byHex.values()].reduce((a, b) => a + b, 0) || 1;
  const colors = [...byHex.entries()].map(([hex, w]) => ({ hex, weight: Number((w / total).toFixed(3)) })).sort((a, b) => b.weight - a.weight);
  return { colors, currentColor: current, gradient };
}

/**
 * 'light' (made for dark backgrounds), 'dark' (made for light ones), 'colour',
 * 'adaptive' (currentColor, takes the page's text colour) or 'unknown'.
 */
export function toneOfPaints({ colors, currentColor, gradient }) {
  if (!colors.length) return currentColor ? 'adaptive' : gradient ? 'colour' : 'unknown';
  let lum = 0;
  let sat = 0;
  for (const { hex, weight } of colors) {
    const c = parseColor(hex);
    lum += luminance(c) * weight;
    sat += (rgbToHsl(c).s / 100) * weight;
  }
  if (sat > 0.35 && lum > 0.06 && lum < 0.7) return 'colour';
  if (lum >= 0.6) return 'light';
  if (lum <= 0.12) return 'dark';
  return 'colour';
}

export function svgTone(root, opts) {
  const paints = svgPaints(root, opts);
  return { tone: toneOfPaints(paints), ...paints };
}
