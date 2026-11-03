// Raster handling for the logo kit: decode, work out which pixels are the logo
// (alpha, or a flat background keyed out), trace a flat logo into a vector,
// draw monochrome and plated PNG versions, and measure how a shape survives
// being drawn small.
//
// The tracer is imagetracerjs (Unlicense, no dependencies). It is only used
// when the image looks like a flat logo (few solid colours on a transparent or
// plain background) and only kept when the traced vector, drawn back, covers
// the same pixels as the original. Anything else stays a raster.

import sharp from 'sharp';
import ImageTracer from 'imagetracerjs';
import { parseXml, serializeXml, walk } from '../../../src/assets/svg-parse.js';
import { sanitizeSvg } from '../../../src/assets/svg-sanitize.js';
import { fitViewBox } from '../../../src/assets/svg-recolor.js';

export const SURVIVAL_WIDTHS = [16, 24, 32, 48, 64, 96, 128, 192, 256];
const REF = 512;

/** { data (RGBA), width, height, scale } at most `maxSide` on the long side, or null if it cannot be read. */
export async function decodeRgba(buffer, maxSide = 1024) {
  try {
    const img = sharp(buffer, { limitInputPixels: 64_000_000, failOn: 'none' });
    const meta = await img.metadata();
    const { data, info } = await img
      .resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height, nativeWidth: meta.width || info.width, nativeHeight: meta.height || info.height };
  } catch {
    return null;
  }
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / Math.sqrt(3);

/**
 * Which pixels are the logo: { alpha (Uint8Array, one byte per pixel), keyed }
 * from the image's own transparency, or by keying out a flat background colour
 * when all the corners and edge midpoints agree. null when neither works (a
 * photograph or a busy background).
 */
export function deriveAlpha({ data, width, height }) {
  const n = width * height;
  let see = 0;
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 250) see++;
  if (see / n > 0.02) {
    const alpha = new Uint8Array(n);
    for (let i = 0; i < n; i++) alpha[i] = data[i * 4 + 3];
    return { alpha, keyed: false };
  }
  const at = (x, y) => { const o = (y * width + x) * 4; return [data[o], data[o + 1], data[o + 2]]; };
  const pts = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1], [width >> 1, 0], [width >> 1, height - 1], [0, height >> 1], [width - 1, height >> 1]];
  const samples = pts.map(([x, y]) => at(x, y));
  const bg = samples[0];
  if (!samples.every((s) => dist(s, bg) < 20)) return null;
  const alpha = new Uint8Array(n);
  let ink = 0;
  for (let i = 0; i < n; i++) {
    const d = dist([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]], bg);
    const a = Math.max(0, Math.min(1, (d - 18) / 70));
    alpha[i] = Math.round(a * 255);
    if (a > 0.5) ink++;
  }
  const share = ink / n;
  if (share < 0.005 || share > 0.9) return null; // nothing there, or it is all "ink"
  return { alpha, keyed: true, background: bg };
}

/** The main flat colours of the ink pixels: [{ rgb: [r,g,b], hex, share }], most used first. */
export function inkColors({ data, width, height }, alpha, { minShare = 0.04 } = {}) {
  const n = width * height;
  const buckets = new Map();
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (alpha[i] < 230) continue; // edges are blends, not colours
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 };
    e.r += r; e.g += g; e.b += b; e.n++;
    buckets.set(key, e);
    total++;
  }
  if (!total) return [];
  const list = [...buckets.values()].map((e) => ({ rgb: [Math.round(e.r / e.n), Math.round(e.g / e.n), Math.round(e.b / e.n)], n: e.n }));
  list.sort((a, b) => b.n - a.n);
  // Merge buckets that are close together (one colour spread over two buckets).
  const merged = [];
  for (const c of list) {
    const hit = merged.find((m) => dist(m.rgb, c.rgb) < 28);
    if (hit) hit.n += c.n; else merged.push({ ...c });
  }
  const hex = (c) => `#${c.rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  return merged.filter((c) => c.n / total >= minShare).map((c) => ({ rgb: c.rgb, hex: hex(c), share: Number((c.n / total).toFixed(3)) }));
}

// One byte per pixel from a sharp raw result, whatever channel count it came back with.
function oneChannel(data, info) {
  if (info.channels === 1) return data;
  const out = Buffer.alloc(info.width * info.height);
  for (let i = 0; i < out.length; i++) out[i] = data[i * info.channels];
  return out;
}

async function alphaRaw(svg, width) {
  const vb = /viewBox="\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(svg);
  const vbw = vb ? Number(vb[1]) : width;
  const density = Math.max(1, Math.min(2400, (72 * width) / (vbw || width)));
  const { data, info } = await sharp(Buffer.from(svg), { density })
    .resize({ width })
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data: oneChannel(data, info), width: info.width, height: info.height };
}

/** Render an svg string to a transparent PNG `width` px wide. */
export async function renderSvgPng(svg, width) {
  const vb = /viewBox="\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(svg);
  const vbw = vb ? Number(vb[1]) : width;
  const density = Math.max(1, Math.min(2400, (72 * width) / (vbw || width)));
  return sharp(Buffer.from(svg), { density }).resize({ width }).png().toBuffer();
}

/**
 * Trace a flat raster logo into an svg.
 * Returns { ok: true, svg, colors, iou, width, height } or { ok: false, reason }.
 */
export async function traceRaster(buffer, { maxSide = 512 } = {}) {
  const img = await decodeRgba(buffer, maxSide);
  if (!img) return { ok: false, reason: 'unreadable' };
  if (img.width < 48 && img.height < 48) return { ok: false, reason: 'too_small' };
  const der = deriveAlpha(img);
  if (!der) return { ok: false, reason: 'busy_background' };
  const colors = inkColors(img, der.alpha);
  if (!colors.length) return { ok: false, reason: 'no_ink' };
  if (colors.length > 6) return { ok: false, reason: 'too_many_colours' };

  // A clean image for the tracer: every ink pixel snapped to its nearest flat colour.
  const n = img.width * img.height;
  const clean = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const a = der.alpha[i];
    if (a < 128) continue; // transparent
    const px = [img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]];
    let best = colors[0];
    let bd = Infinity;
    for (const c of colors) { const d = dist(px, c.rgb); if (d < bd) { bd = d; best = c; } }
    clean[i * 4] = best.rgb[0]; clean[i * 4 + 1] = best.rgb[1]; clean[i * 4 + 2] = best.rgb[2]; clean[i * 4 + 3] = 255;
  }
  const pal = [{ r: 0, g: 0, b: 0, a: 0 }, ...colors.map((c) => ({ r: c.rgb[0], g: c.rgb[1], b: c.rgb[2], a: 255 }))];
  let raw;
  try {
    raw = ImageTracer.imagedataToSVG({ width: img.width, height: img.height, data: clean }, {
      pal, colorsampling: 0, numberofcolors: pal.length, ltres: 1, qtres: 1, pathomit: 8, rightangleenhance: true,
      strokewidth: 0, linefilter: false, scale: 1, roundcoords: 2, viewbox: true, desc: false, blurradius: 0, layering: 0,
    });
  } catch {
    return { ok: false, reason: 'trace_failed' };
  }

  // Tidy: drop the transparent layer, tracer strokes and rgb() notation.
  const parsed = parseXml(raw);
  if (!parsed) return { ok: false, reason: 'trace_failed' };
  for (const el of walk(parsed)) {
    el.children = (el.children || []).filter((c) => c.text !== undefined || !(c.attrs && (c.attrs.opacity === '0' || c.attrs['fill-opacity'] === '0')));
    if (el.attrs) {
      delete el.attrs.stroke; delete el.attrs['stroke-width']; delete el.attrs.opacity;
      if (el.attrs.fill) el.attrs.fill = el.attrs.fill.replace(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/, (m, r, g, b) => `#${[r, g, b].map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`);
    }
  }
  const cleaned = sanitizeSvg(serializeXml(parsed));
  if (!cleaned.ok) return { ok: false, reason: 'trace_empty' };

  // Does it cover the same pixels as the original?
  let iou = 0;
  try {
    const back = await alphaRaw(cleaned.svg, img.width);
    if (back.width === img.width && back.height === img.height) {
      let inter = 0, uni = 0;
      for (let i = 0; i < n; i++) {
        const a = der.alpha[i] >= 128;
        const b = back.data[i] >= 128;
        if (a && b) inter++;
        if (a || b) uni++;
      }
      iou = uni ? inter / uni : 0;
    }
  } catch { /* leave iou at 0 */ }
  if (iou < 0.88) return { ok: false, reason: 'trace_inaccurate', iou: Number(iou.toFixed(3)) };

  const fit = fitViewBox(cleaned.root);
  const svg = fit ? fit.svg : cleaned.svg;
  return { ok: true, svg, colors: colors.map((c) => c.hex), iou: Number(iou.toFixed(3)), width: img.width, height: img.height };
}

/** A one-colour PNG of the logo (alpha kept), `color` as #rrggbb. */
export async function monoPng({ alpha, width, height }, color) {
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const out = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    out[i * 4] = rgb[0]; out[i * 4 + 1] = rgb[1]; out[i * 4 + 2] = rgb[2]; out[i * 4 + 3] = alpha[i];
  }
  return sharp(out, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

/** The logo PNG centred on a coloured plate with `pad` px around it. */
export async function plateOnColor(logoPng, color, pad) {
  const meta = await sharp(logoPng).metadata();
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return sharp({ create: { width: meta.width + pad * 2, height: meta.height + pad * 2, channels: 4, background: { r: rgb[0], g: rgb[1], b: rgb[2], alpha: 1 } } })
    .composite([{ input: logoPng, left: pad, top: pad }])
    .png()
    .toBuffer();
}

/** Crop a PNG to the pixels that have ink, with `margin` px kept. */
export async function trimToInk({ alpha, width, height }, margin = 0) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] >= 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - margin); y0 = Math.max(0, y0 - margin); x1 = Math.min(width - 1, x1 + margin); y1 = Math.min(height - 1, y1 + margin);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = alpha[(y + y0) * width + x + x0];
  return { alpha: out, width: w, height: h };
}

/**
 * How much of the logo's shape is left when it is drawn small: for each width,
 * the overlap (0..1) between the small version brought back up to full size and
 * the full-size one, both cut at half coverage. Thin strokes and fine counters
 * are what drops out first.
 * `source` is { svg } or { alpha: {alpha,width,height} }.
 */
export async function survivalCurve(source, widths = SURVIVAL_WIDTHS) {
  let ref;
  if (source.svg) {
    ref = await alphaRaw(source.svg, REF);
  } else {
    const a = source.alpha;
    const resized = await sharp(Buffer.from(a.alpha), { raw: { width: a.width, height: a.height, channels: 1 } }).resize({ width: REF, withoutEnlargement: false }).raw().toBuffer({ resolveWithObject: true });
    ref = { data: oneChannel(resized.data, resized.info), width: resized.info.width, height: resized.info.height };
  }
  const refMask = new Uint8Array(ref.data.length);
  for (let i = 0; i < ref.data.length; i++) refMask[i] = ref.data[i] >= 128 ? 1 : 0;
  const curve = [];
  for (const w of widths) {
    if (w >= ref.width) continue;
    const small = await sharp(Buffer.from(ref.data), { raw: { width: ref.width, height: ref.height, channels: 1 } }).resize({ width: w }).raw().toBuffer({ resolveWithObject: true });
    const upRes = await sharp(oneChannel(small.data, small.info), { raw: { width: small.info.width, height: small.info.height, channels: 1 } }).resize({ width: ref.width, height: ref.height, kernel: 'cubic' }).raw().toBuffer({ resolveWithObject: true });
    const up = oneChannel(upRes.data, upRes.info);
    let inter = 0, uni = 0;
    for (let i = 0; i < up.length; i++) {
      const a = up[i] >= 128 ? 1 : 0;
      if (a && refMask[i]) inter++;
      if (a || refMask[i]) uni++;
    }
    curve.push({ width: w, iou: uni ? Number((inter / uni).toFixed(3)) : 0 });
  }
  return curve;
}
