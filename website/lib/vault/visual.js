// Screenshot diff for the Vault compare view (plan section 6.4).
//
// Both images are decoded with sharp and compared with pixelmatch (threshold
// 0.1, anti-aliased pixels ignored). Changed pixels are bucketed into a 12x8
// grid; a cell counts as changed above 5% differing pixels. The caller decides
// what to do with the numbers: the plan treats under 0.5% changed pixels with
// no token change as unchanged. Nothing is stored, the diff is computed on
// demand.

import sharp from 'sharp';
import pixelmatch from 'pixelmatch';

export const GRID_COLS = 12;
export const GRID_ROWS = 8;
export const CELL_CHANGED_PCT = 5;
const MAX_PIXELS = 16_000_000;

async function decode(buf, size) {
  if (!Buffer.isBuffer(buf) && !(buf instanceof Uint8Array)) {
    throw new TypeError('diffScreenshots needs two image buffers');
  }
  let img = sharp(buf, { limitInputPixels: MAX_PIXELS }).ensureAlpha();
  if (size) img = img.resize(size.width, size.height, { fit: 'fill' });
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/**
 * @param {Buffer} bufA  earlier screenshot (any format sharp reads)
 * @param {Buffer} bufB  later screenshot. Resized to A's size when they differ.
 * @returns {Promise<{ changedPct: number, cells: {x:number,y:number,pct:number}[], diffPng: Buffer, width: number, height: number }>}
 *   changedPct is 0..100. cells lists only changed cells (x 0..11, y 0..7,
 *   pct 0..100 of that cell's pixels). diffPng highlights changed pixels in red.
 */
export async function diffScreenshots(bufA, bufB, { threshold = 0.1 } = {}) {
  const a = await decode(bufA);
  const b = await decode(bufB, a);
  const { width, height } = a;
  const out = Buffer.alloc(width * height * 4);

  pixelmatch(a.data, b.data, out, width, height, {
    threshold,
    includeAA: false,
    diffColor: [255, 0, 0],
    aaColor: [255, 255, 0],
  });

  // Changed pixels are drawn pure red; everything else is a faded copy.
  const cellChanged = new Uint32Array(GRID_COLS * GRID_ROWS);
  const cellTotal = new Uint32Array(GRID_COLS * GRID_ROWS);
  let changed = 0;
  const colOf = x => Math.min(GRID_COLS - 1, Math.floor((x * GRID_COLS) / width));
  for (let y = 0; y < height; y++) {
    const row = Math.min(GRID_ROWS - 1, Math.floor((y * GRID_ROWS) / height));
    for (let x = 0; x < width; x++) {
      const cell = row * GRID_COLS + colOf(x);
      cellTotal[cell]++;
      const i = (y * width + x) * 4;
      if (out[i] === 255 && out[i + 1] === 0 && out[i + 2] === 0) { changed++; cellChanged[cell]++; }
    }
  }

  const cells = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      const c = y * GRID_COLS + x;
      const pct = cellTotal[c] ? (100 * cellChanged[c]) / cellTotal[c] : 0;
      if (pct > CELL_CHANGED_PCT) cells.push({ x, y, pct: Math.round(pct * 100) / 100 });
    }
  }

  const diffPng = await sharp(out, { raw: { width, height, channels: 4 } }).png().toBuffer();
  return {
    changedPct: Math.round((100 * changed * 1000) / (width * height)) / 1000,
    cells,
    diffPng,
    width,
    height,
  };
}
