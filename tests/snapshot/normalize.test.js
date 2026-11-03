import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeColor, normalizeFont, normalizeLengths, parseDurationMs, parseCssColor, parsePx, roundLength,
} from '../../src/snapshot/normalize.js';

test('normalizeColor lowercases and accepts extraction colour objects', () => {
  assert.equal(normalizeColor('#533AFD'), '#533afd');
  assert.equal(normalizeColor({ hex: '#533AFD', rgb: { r: 83, g: 58, b: 253, a: 1 } }), '#533afd');
  assert.equal(normalizeColor('not a colour'), null);
  assert.equal(normalizeColor(null), null);
});

test('normalizeColor drops near-invisible colours (alpha below 0.05)', () => {
  assert.equal(normalizeColor({ rgb: { r: 0, g: 0, b: 0, a: 0.04 } }), null);
  assert.equal(normalizeColor('#00000008'), null);
});

test('normalizeColor composites translucent colours onto the backdrop', () => {
  assert.equal(normalizeColor({ rgb: { r: 0, g: 0, b: 0, a: 0.5 } }, '#ffffff'), '#808080');
  assert.equal(normalizeColor({ rgb: { r: 255, g: 255, b: 255, a: 0.5 } }, '#000000'), '#808080');
});

test('normalizeFont lowercases, strips quotes and variable suffixes', () => {
  assert.equal(normalizeFont('"Inter Variable", sans-serif'), 'inter');
  assert.equal(normalizeFont("'Inter VF'"), 'inter');
  assert.equal(normalizeFont({ name: 'Mona Sans' }), 'mona sans');
  assert.equal(normalizeFont('Inter'), normalizeFont('inter variable'));
});

test('normalizeFont drops generic stack members', () => {
  for (const g of ['sans-serif', 'serif', 'monospace', 'system-ui', '-apple-system', 'BlinkMacSystemFont']) {
    assert.equal(normalizeFont(g), null, g);
  }
});

test('roundLength rounds to 0.5 px', () => {
  assert.equal(roundLength(14.5), 14.5);
  assert.equal(roundLength(14.7), 14.5);
  assert.equal(roundLength(14.8), 15);
  assert.equal(roundLength(16.24), 16);
});

test('normalizeLengths rounds, sorts, de-duplicates and drops layout widths over 128px', () => {
  assert.deepEqual(normalizeLengths([96, 340, 366, 24.2, 24, '16px', 0, -4, 'auto']), [16, 24, 96]);
  assert.deepEqual(normalizeLengths([1, 28, 32, 340, 366]), [1, 28, 32]);
  assert.deepEqual(normalizeLengths([128, 129]), [128]);
});

test('parsePx and parseDurationMs understand the extraction formats', () => {
  assert.equal(parsePx('16px'), 16);
  assert.equal(parsePx({ value: 8 }), 8);
  assert.equal(parsePx('1rem'), null);
  assert.equal(parseDurationMs('0.24s'), 240);
  assert.equal(parseDurationMs('300ms'), 300);
  assert.equal(parseDurationMs({ ms: 200 }), 200);
  assert.equal(parseDurationMs('fast'), null);
});

test('parseCssColor reads rgb, rgba and hex', () => {
  assert.deepEqual(parseCssColor('rgba(23, 23, 23, 0.06)'), { hex: '#171717', a: 0.06 });
  assert.deepEqual(parseCssColor('rgb(255, 0, 0)'), { hex: '#ff0000', a: 1 });
  assert.deepEqual(parseCssColor('#00f'), { hex: '#0000ff', a: 1 });
  assert.equal(parseCssColor('currentColor'), null);
});
