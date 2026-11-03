import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { diffScreenshots, GRID_COLS, GRID_ROWS } from './visual.js';

const W = 480, H = 320;   // 12x8 grid of 40x40 cells

async function image({ width = W, height = H, background = '#ffffff', boxes = [], format = 'png' } = {}) {
  const overlays = boxes.map(b => ({
    input: { create: { width: b.w, height: b.h, channels: 3, background: b.color } },
    left: b.x, top: b.y,
  }));
  const img = sharp({ create: { width, height, channels: 3, background } }).composite(overlays);
  return format === 'jpeg' ? img.jpeg({ quality: 95 }).toBuffer() : img.png().toBuffer();
}

test('identical screenshots have no changed pixels and no changed cells', async () => {
  const a = await image({ boxes: [{ x: 40, y: 40, w: 200, h: 80, color: '#533afd' }] });
  const r = await diffScreenshots(a, Buffer.from(a));
  assert.equal(r.changedPct, 0);
  assert.deepEqual(r.cells, []);
  assert.equal(r.width, W);
  assert.equal(r.height, H);
});

test('a changed block is measured and located on the grid', async () => {
  const a = await image();
  // 80x80 block exactly covering grid cells x 2..3, y 1..2 (cells are 40x40)
  const b = await image({ boxes: [{ x: 80, y: 40, w: 80, h: 80, color: '#000000' }] });
  const r = await diffScreenshots(a, b);
  assert.equal(r.changedPct, +((100 * 80 * 80) / (W * H)).toFixed(3));
  assert.deepEqual(r.cells.map(c => [c.x, c.y, c.pct]), [[2, 1, 100], [3, 1, 100], [2, 2, 100], [3, 2, 100]]);
});

test('a cell needs more than 5% differing pixels to count as changed', async () => {
  const a = await image();
  // 4x40 strip is 10% of one cell; 2x40 strip is 5%, not enough
  const tenPct = await diffScreenshots(a, await image({ boxes: [{ x: 0, y: 0, w: 4, h: 40, color: '#000000' }] }));
  assert.deepEqual(tenPct.cells.map(c => [c.x, c.y]), [[0, 0]]);
  const fivePct = await diffScreenshots(a, await image({ boxes: [{ x: 0, y: 0, w: 2, h: 40, color: '#000000' }] }));
  assert.deepEqual(fivePct.cells, []);
  assert.ok(fivePct.changedPct > 0);
});

test('invisible compression noise is not a change', async () => {
  const a = await image({ boxes: [{ x: 40, y: 40, w: 200, h: 80, color: '#533afd' }], format: 'png' });
  const b = await image({ boxes: [{ x: 40, y: 40, w: 200, h: 80, color: '#533afd' }], format: 'jpeg' });
  const r = await diffScreenshots(a, b);
  assert.ok(r.changedPct < 0.5, `changedPct ${r.changedPct}`);
});

test('a one-step colour change stays under the 0.1 threshold', async () => {
  const a = await image({ background: '#808080' });
  const b = await image({ background: '#818181' });
  assert.equal((await diffScreenshots(a, b)).changedPct, 0);
});

test('diffPng is a PNG of the same size with changed pixels in red', async () => {
  const a = await image();
  const b = await image({ boxes: [{ x: 0, y: 0, w: 40, h: 40, color: '#000000' }] });
  const r = await diffScreenshots(a, b);
  const meta = await sharp(r.diffPng).metadata();
  assert.equal(meta.format, 'png');
  assert.deepEqual([meta.width, meta.height], [W, H]);
  const { data } = await sharp(r.diffPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([...data.subarray(0, 3)], [255, 0, 0]);
});

test('different sizes are compared at the first image size', async () => {
  const a = await image();
  const b = await image({ width: 960, height: 640 });
  const r = await diffScreenshots(a, b);
  assert.equal(r.width, W);
  assert.equal(r.changedPct, 0);
});

test('grid constants match the plan (12 x 8)', () => {
  assert.equal(GRID_COLS, 12);
  assert.equal(GRID_ROWS, 8);
});

test('rejects non-image input', async () => {
  const a = await image();
  await assert.rejects(diffScreenshots('nope', a), TypeError);
  await assert.rejects(diffScreenshots(a, Buffer.from('not an image')));
});
