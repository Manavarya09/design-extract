// Fidelity: how close a rendered component is to the crop of the real thing.
//
// Three measurements on the same pair of images, blended into one 0 to 100:
//
//   pixel       share of pixels that differ (the Vault's pixelmatch diff,
//               visual.js), 0% differing = 100, 60% or more = 0
//   perceptual  mean OKLab colour distance over a 16x16 block average of both
//               images, so a different font that paints the same shapes costs
//               little but a wrong fill costs a lot; 0 = 100, 25 or more = 0
//   geometry    width and height against the crop's; 0% off = 100, 50% off = 0
//
//   score = 0.35 pixel + 0.45 perceptual + 0.20 geometry
//
// The render uses the source's own text but not its web fonts (the render has
// no network), so text edges always differ somewhat. The score is a measured
// number for this render, not a claim about the page.

import sharp from 'sharp';
import { diffScreenshots } from '../vault/visual.js';
import { deltaE, toHex } from '../../../src/snapshot/color.js';

export const WEIGHTS = { pixel: 0.35, perceptual: 0.45, geometry: 0.2 };
const clamp01 = (n) => Math.max(0, Math.min(1, n));
const r1 = (n) => Math.round(n * 10) / 10;

export async function blocks(buf, cols, rows) {
  const { data } = await sharp(buf).flatten({ background: '#ffffff' }).resize(cols, rows, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = [];
  for (let i = 0; i < cols * rows; i++) out.push(toHex({ r: data[i * 3], g: data[i * 3 + 1], b: data[i * 3 + 2] }));
  return out;
}

async function size(buf) {
  const m = await sharp(buf).metadata();
  return { w: m.width || 0, h: m.height || 0 };
}

/**
 * @param {Buffer} source   the crop of the real element
 * @param {Buffer} rendered the render of the generated component
 */
export async function scorePair(source, rendered) {
  const [sa, sb] = await Promise.all([size(source), size(rendered)]);
  const [diff, a16, b16, a3, b3] = await Promise.all([
    diffScreenshots(source, rendered),
    blocks(source, 16, 16), blocks(rendered, 16, 16),
    blocks(source, 3, 3), blocks(rendered, 3, 3),
  ]);

  let sum = 0;
  for (let i = 0; i < a16.length; i++) sum += deltaE(a16[i], b16[i]);
  const meanDeltaE = sum / a16.length;

  const pixel = clamp01(1 - diff.changedPct / 60);
  const perceptual = clamp01(1 - meanDeltaE / 25);
  const err = Math.abs(sa.w - sb.w) / Math.max(1, sa.w) + Math.abs(sa.h - sb.h) / Math.max(1, sa.h);
  const geometry = clamp01(1 - err * 2);
  const score = Math.round(100 * (WEIGHTS.pixel * pixel + WEIGHTS.perceptual * perceptual + WEIGHTS.geometry * geometry));

  const regions = [];
  for (let i = 0; i < 9; i++) {
    const d = deltaE(a3[i], b3[i]);
    if (d > 4) regions.push({ x: i % 3, y: Math.floor(i / 3), source: a3[i], rendered: b3[i], deltaE: r1(d) });
  }
  regions.sort((x, y) => y.deltaE - x.deltaE);

  return {
    score,
    pixel: Math.round(pixel * 100),
    perceptual: Math.round(perceptual * 100),
    geometry: Math.round(geometry * 100),
    changedPct: r1(diff.changedPct),
    meanDeltaE: r1(meanDeltaE),
    size: { source: sa, rendered: sb },
    regions: regions.slice(0, 5),
    diffPng: diff.diffPng,
  };
}

// A small WebP data URL for the gallery (stored with the kit).
export async function thumb(buf, { width = 420 } = {}) {
  const out = await sharp(buf).flatten({ background: '#ffffff' }).resize({ width, withoutEnlargement: true }).webp({ quality: 62 }).toBuffer();
  return `data:image/webp;base64,${out.toString('base64')}`;
}

/** What the model is told about a miss: numbers and hex only. */
export function repairReport(sample) {
  const r = sample.result;
  return {
    id: sample.id,
    variant: sample.variant ?? null,
    score: r.score,
    pixel: r.pixel,
    perceptual: r.perceptual,
    geometry: r.geometry,
    changedPct: r.changedPct,
    sourceSize: r.size.source,
    renderedSize: r.size.rendered,
    regions: r.regions,
  };
}
