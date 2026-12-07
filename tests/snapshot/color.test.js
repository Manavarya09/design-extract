import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deltaE, hexToOklab, matchColors, parseHex, toHex, compositeOver } from '../../src/snapshot/color.js';

test('deltaE is 0 for identical colours and 100 between black and white', () => {
  assert.equal(deltaE('#533afd', '#533afd'), 0);
  assert.ok(Math.abs(deltaE('#ffffff', '#000000') - 100) < 0.01);
});

test('deltaE is symmetric and ignores case and short hex', () => {
  assert.equal(deltaE('#533AFD', '#6a52fd'), deltaE('#6a52fd', '#533afd'));
  assert.equal(deltaE('#fff', '#ffffff'), 0);
});

test('deltaE returns Infinity for unparseable input', () => {
  assert.equal(deltaE('red', '#fff'), Infinity);
  assert.equal(deltaE(null, '#fff'), Infinity);
});

test('deltaE tracks perceived difference, not RGB distance', () => {
  // Same RGB step in a dark and a light grey: a tiny shift each, the same order of size.
  assert.ok(deltaE('#808080', '#818181') < 1);
  assert.ok(deltaE('#808080', '#8a8a8a') > 3);
  // OKLab reference: sRGB white is L = 1, a = b = 0.
  const w = hexToOklab('#ffffff');
  assert.ok(Math.abs(w.L - 1) < 1e-3 && Math.abs(w.a) < 1e-3 && Math.abs(w.b) < 1e-3);
});

test('parseHex handles 3, 4, 6 and 8 digit forms', () => {
  assert.deepEqual(parseHex('#f00'), { r: 255, g: 0, b: 0, a: 1 });
  assert.equal(parseHex('#ff000080').a.toFixed(2), '0.50');
  assert.equal(parseHex('nope'), null);
  assert.equal(toHex({ r: 83, g: 58, b: 253 }), '#533afd');
});

test('compositeOver blends a translucent colour onto a backdrop', () => {
  assert.equal(compositeOver({ r: 0, g: 0, b: 0, a: 0.5 }, '#ffffff'), '#808080');
  assert.equal(compositeOver('#533afd', '#000000'), '#533afd');
});

test('matchColors pairs one-to-one, closest first', () => {
  const m = matchColors(['#533afd', '#ff6118'], ['#5a40fd', '#ff6a22', '#00d66f']);
  assert.equal(m.matches.length, 2);
  assert.deepEqual(m.matches.map(x => [x.a, x.b]), [['#533afd', '#5a40fd'], ['#ff6118', '#ff6a22']]);
  assert.deepEqual(m.unmatchedB, ['#00d66f']);
  assert.deepEqual(m.unmatchedA, []);
});

test('matchColors never uses an item twice', () => {
  const m = matchColors(['#533afd', '#563cfd'], ['#5a40fd']);
  assert.equal(m.matches.length, 1);
  assert.equal(m.unmatchedA.length, 1);
  assert.equal(m.matches[0].a, '#563cfd');
});

test('matchColors leaves far colours unmatched', () => {
  const m = matchColors(['#533afd'], ['#3a8afd']);
  assert.equal(m.matches.length, 0);
  assert.equal(m.unmatchedA.length + m.unmatchedB.length, 2);
});
