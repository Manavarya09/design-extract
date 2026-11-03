import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeClearSpace, judgeObserved, logoKind, minimumSize, observedClearSpace } from '../src/assets/clear-space.js';

test('logo kind comes from the aspect ratio', () => {
  assert.equal(logoKind(240, 40), 'wordmark');
  assert.equal(logoKind(100, 50), 'lockup');
  assert.equal(logoKind(60, 60), 'compact');
  assert.equal(logoKind(50, 100), 'compact');
});

test('clear space: wordmark x is half the height, lockup a third, mark a quarter of the short side', () => {
  const w = computeClearSpace({ width: 240, height: 40 });
  assert.equal(w.kind, 'wordmark');
  assert.equal(w.unit, 20);
  assert.deepEqual(w.margin, { top: 20, right: 20, bottom: 20, left: 20 });
  assert.deepEqual(w.padded, { width: 280, height: 80 });
  assert.match(w.rule, /half the logo height/);

  const l = computeClearSpace({ width: 120, height: 60 });
  assert.equal(l.kind, 'lockup');
  assert.equal(l.unit, 20);
  assert.deepEqual(l.padded, { width: 160, height: 100 });

  const m = computeClearSpace({ width: 64, height: 80 });
  assert.equal(m.kind, 'compact');
  assert.equal(m.unit, 16);
  assert.deepEqual(m.padded, { width: 96, height: 112 });
});

test('clear space scales with the logo and rejects empty sizes', () => {
  const small = computeClearSpace({ width: 120, height: 20 });
  const big = computeClearSpace({ width: 240, height: 40 });
  assert.equal(big.unit, small.unit * 2);
  assert.throws(() => computeClearSpace({ width: 0, height: 10 }), RangeError);
  assert.throws(() => computeClearSpace({ width: 10, height: -1 }), RangeError);
});

test('observed clear space: the gap to the nearest content beside the logo on each side', () => {
  const logo = { x: 100, y: 100, w: 120, h: 40 };
  const neighbours = [
    { x: 260, y: 105, w: 80, h: 30 }, // right, gap 40
    { x: 300, y: 100, w: 50, h: 30 }, // right, farther
    { x: 100, y: 40, w: 200, h: 30 }, // above, gap 30
    { x: 40, y: 400, w: 50, h: 50 }, // far below-left, beside nothing
    { x: 150, y: 110, w: 10, h: 10 }, // overlapping the logo: ignored
  ];
  const o = observedClearSpace(logo, neighbours);
  assert.equal(o.right, 40);
  assert.equal(o.top, 30);
  assert.equal(o.left, 160);
  assert.equal(o.bottom, 160);
  assert.deepEqual(o.open, { top: false, right: false, bottom: true, left: true });
  assert.equal(o.min, 30);
});

test('observed clear space with nothing near is open on every side', () => {
  const o = observedClearSpace({ x: 0, y: 0, w: 10, h: 10 }, []);
  assert.equal(o.min, null);
  assert.equal(o.top, 160);
  assert.deepEqual(judgeObserved({ unit: 20 }, o), { observed: o, honoured: null, ratio: null });
});

test('judging the page against the rule', () => {
  const clear = computeClearSpace({ width: 240, height: 40 }); // x = 20
  const tight = judgeObserved(clear, { top: 12, right: 40, bottom: 160, left: 160, min: 12, open: {} });
  assert.equal(tight.honoured, false);
  assert.equal(tight.ratio, 0.6);
  const fine = judgeObserved(clear, { top: 20, right: 40, bottom: 160, left: 160, min: 20, open: {} });
  assert.equal(fine.honoured, true);
  assert.equal(fine.ratio, 1);
});

test('minimum size is the smallest width from which the logo keeps reading', () => {
  const survival = [
    { width: 16, iou: 0.4 }, { width: 24, iou: 0.7 }, { width: 32, iou: 0.9 },
    { width: 48, iou: 0.8 }, // dips again, so 32 is not safe
    { width: 64, iou: 0.95 }, { width: 96, iou: 0.99 },
  ];
  const m = minimumSize({ width: 240, height: 40, survival });
  assert.deepEqual(m, { width: 64, height: 11, basis: 'measured' });
});

test('minimum size: everything passing gives the smallest tested; nothing passing the largest', () => {
  assert.equal(minimumSize({ width: 100, height: 100, survival: [{ width: 16, iou: 0.99 }, { width: 32, iou: 1 }] }).width, 16);
  assert.equal(minimumSize({ width: 100, height: 100, survival: [{ width: 16, iou: 0.1 }, { width: 32, iou: 0.3 }] }).width, 32);
});

test('minimum size without measurements falls back to a share of the native width', () => {
  const m = minimumSize({ width: 200, height: 50 });
  assert.deepEqual(m, { width: 50, height: 13, basis: 'estimated' });
  assert.equal(minimumSize({ width: 40, height: 40 }).width, 24);
  assert.equal(minimumSize({ width: 20, height: 20 }).width, 20, 'never larger than the logo itself');
});

test('minimum size never asks for more than the site itself uses (palantir.net wordmark)', () => {
  // A 6:1 wordmark shown at 212px whose thin strokes only pass the overlap test at 256px.
  const survival = [16, 24, 32, 48, 64, 96, 128, 192, 256].map((width) => ({ width, iou: width >= 256 ? 0.9 : 0.7 }));
  assert.deepEqual(minimumSize({ width: 212.3, height: 33.7, survival }), { width: 212, height: 34, basis: 'site' });
  // A curve that passes below the page size is kept as measured.
  assert.equal(minimumSize({ width: 88, height: 22, survival: survival.map((p) => ({ ...p, iou: p.width >= 48 ? 0.9 : 0.5 })) }).basis, 'measured');
});
