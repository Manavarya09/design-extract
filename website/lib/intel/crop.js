// Before/after crops for a change: the region the change lives in (the hero,
// the pricing card, the nav), cut from each capture's page screenshot, with
// some room around it, at a width an email can show. sharp is already a
// website dependency (thumbnails, PDFs).

import sharp from 'sharp';

export const CROP_WIDTH = 640;
const PAD = 32;
const MIN_H = 220;
const MAX_H = 1100;

/**
 * The rectangle to cut, clamped to the image. Without a box, the top of the
 * page (the first screen) is used.
 *   box    [x, y, w, h] in page pixels, or null
 *   size   { width, height } of the screenshot
 */
export function cropRect(box, size) {
  const W = size.width, H = size.height;
  if (!W || !H) return null;
  let [x, y, w, h] = Array.isArray(box) && box.length === 4 && box[2] > 20 && box[3] > 10 ? box : [0, 0, W, Math.min(900, H)];
  x -= PAD; y -= PAD; w += PAD * 2; h += PAD * 2;
  // A tall region (a whole pricing table) is cut to its top, a thin one (a nav bar) grows to a readable band.
  if (h > MAX_H) h = MAX_H;
  if (h < MIN_H) { y -= (MIN_H - h) / 2; h = MIN_H; }
  // Never narrower than half the page: a crop of one button is unreadable out of context.
  if (w < W / 2) { x -= (W / 2 - w) / 2; w = W / 2; }
  x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y));
  w = Math.round(Math.min(w, W - x)); h = Math.round(Math.min(h, H - y));
  return w > 0 && h > 0 ? { left: x, top: y, width: w, height: h } : null;
}

/** Crop and shrink one screenshot to a WebP buffer, or null. */
export async function cropShot(buf, box) {
  if (!buf) return null;
  try {
    const img = sharp(buf);
    const meta = await img.metadata();
    const rect = cropRect(box, { width: meta.width, height: meta.height });
    if (!rect) return null;
    return await sharp(buf).extract(rect).resize({ width: Math.min(CROP_WIDTH, rect.width), withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  } catch {
    return null;
  }
}

/**
 * Both sides of a change. `before`/`after` are the page screenshots of the
 * baseline and the confirming capture; the region box is from the newer page,
 * and the older page's own box for the same element when it moved.
 */
export async function cropPair({ before, after, box, beforeBox = null }) {
  const [b, a] = await Promise.all([cropShot(before, beforeBox || box), cropShot(after, box)]);
  return { before: b, after: a };
}
