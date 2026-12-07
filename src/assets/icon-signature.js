// Shape signatures for icons.
//
// A signature is POINTS evenly spaced along an icon's outline (all subpaths
// together), normalised to the icon's own bounding box (centred, scaled by the
// longer side), one byte per coordinate. Two icons drawn from the same shape
// get close signatures whatever their markup, viewBox, precision, command
// style or element type, which is what "path similarity" needs. Stroke icons
// are signed by their centre line, fills by their outline, so a stroke icon
// matches the stroke variant of a library best.
//
// The bundled library sets in ./signatures/ are made with the same function by
// scripts/build-icon-signatures.mjs, so what is compared always matches.

import { bboxOf, collectShapes, flattenShapes } from './svg-path.js';

export const SIGNATURE_POINTS = 40;
const COARSE = 5; // coarse grid for the cheap first pass

function lengthOf(p) {
  let len = 0;
  for (let i = 1; i < p.pts.length; i++) len += Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1]);
  if (p.closed && p.pts.length > 1) {
    len += Math.hypot(p.pts[0][0] - p.pts[p.pts.length - 1][0], p.pts[0][1] - p.pts[p.pts.length - 1][1]);
  }
  return len;
}

// n points spaced evenly along one polyline.
function resample(p, n) {
  const pts = p.closed && p.pts.length > 1 ? [...p.pts, p.pts[0]] : p.pts;
  if (n <= 1 || pts.length === 1) return [pts[0]];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  if (total === 0) return [pts[0]];
  const step = total / (p.closed ? n : n - 1);
  const out = [];
  let seg = 1;
  for (let k = 0; k < n; k++) {
    const at = Math.min(k * step, total);
    while (seg < pts.length - 1 && cum[seg] < at) seg++;
    const d = cum[seg] - cum[seg - 1];
    const t = d === 0 ? 0 : (at - cum[seg - 1]) / d;
    out.push([pts[seg - 1][0] + (pts[seg][0] - pts[seg - 1][0]) * t, pts[seg - 1][1] + (pts[seg][1] - pts[seg - 1][1]) * t]);
  }
  return out;
}

/**
 * Normalised points for polylines: [[x, y]...] in 0..1, `n` of them, or null
 * when there is nothing to sign.
 */
export function outlinePoints(polys, n = SIGNATURE_POINTS) {
  const live = polys.filter((p) => p.pts.length);
  if (!live.length) return null;
  const box = bboxOf(live);
  if (!box) return null;
  const size = Math.max(box.w, box.h) || 1;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;

  const lens = live.map(lengthOf);
  const total = lens.reduce((a, b) => a + b, 0);
  let counts = live.map((_, i) => (total === 0 ? 1 : Math.max(1, Math.round((n * lens[i]) / total))));
  // Settle the sum on n by adjusting the longest subpaths.
  let sum = counts.reduce((a, b) => a + b, 0);
  const order = lens.map((l, i) => [l, i]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  let guard = 0;
  while (sum !== n && guard++ < 500) {
    for (const i of order) {
      if (sum === n) break;
      if (sum < n) { counts[i]++; sum++; } else if (counts[i] > 1) { counts[i]--; sum--; }
    }
    if (sum > n && counts.every((c) => c === 1)) { counts = counts.slice(0, n); break; }
  }

  const pts = [];
  live.forEach((p, i) => {
    for (const q of resample({ ...p, pts: [...p.pts] }, counts[i] || 1)) pts.push(q);
  });
  while (pts.length < n) pts.push(pts[pts.length - 1]);
  return pts.slice(0, n).map(([x, y]) => [(x - cx) / size + 0.5, (y - cy) / size + 0.5]);
}

const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));

/** A signature (Uint8Array of 2n bytes) for an sanitised svg tree, or null. */
export function signatureOfTree(root, opts = {}) {
  const shapes = collectShapes(root, opts);
  if (!shapes.length) return null;
  const pts = outlinePoints(flattenShapes(shapes), opts.points || SIGNATURE_POINTS);
  if (!pts) return null;
  const out = new Uint8Array(pts.length * 2);
  pts.forEach(([x, y], i) => { out[2 * i] = clampByte(x); out[2 * i + 1] = clampByte(y); });
  return out;
}

export function signatureToBase64(sig) {
  return Buffer.from(sig).toString('base64');
}

export function signatureFromBase64(b64) {
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

/** Coarse point-density histogram, for ranking candidates cheaply. */
export function coarseOf(sig) {
  const h = new Uint8Array(COARSE * COARSE);
  for (let i = 0; i < sig.length; i += 2) {
    const cx = Math.min(COARSE - 1, Math.floor((sig[i] / 256) * COARSE));
    const cy = Math.min(COARSE - 1, Math.floor((sig[i + 1] / 256) * COARSE));
    h[cy * COARSE + cx]++;
  }
  return h;
}

export function coarseDistance(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
  return d;
}

/**
 * Mean nearest-point distance between two signatures, both ways averaged,
 * in units of the icon size (0 = identical, 0.1 = a tenth of the icon off).
 */
export function chamfer(a, b) {
  const na = a.length / 2;
  const nb = b.length / 2;
  let sa = 0;
  const bestB = new Float64Array(nb).fill(Infinity);
  for (let i = 0; i < na; i++) {
    const ax = a[2 * i], ay = a[2 * i + 1];
    let best = Infinity;
    for (let j = 0; j < nb; j++) {
      const dx = ax - b[2 * j], dy = ay - b[2 * j + 1];
      const d = dx * dx + dy * dy;
      if (d < best) best = d;
      if (d < bestB[j]) bestB[j] = d;
    }
    sa += Math.sqrt(best);
  }
  let sb = 0;
  for (let j = 0; j < nb; j++) sb += Math.sqrt(bestB[j]);
  return (sa / na + sb / nb) / 2 / 255;
}
