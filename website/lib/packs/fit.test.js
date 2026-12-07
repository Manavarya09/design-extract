import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inkOn, pickRadii, pickHeading, fitBrand, PICKS, UNFITTED, contrast } from './fit.js';
import { publishedBrands } from '../brands/brands.js';

test('inkOn picks the readable ink', () => {
  assert.equal(inkOn('#533afd'), '#ffffff');
  assert.equal(inkOn('#eb9d2a'), '#000000');
});

test('pickRadii: most used small corner for buttons, largest repeated corner up to 16 for cards', () => {
  const stripe = [{ value: 1, count: 31 }, { value: 4, count: 71 }, { value: 8, count: 5 }, { value: 16, count: 1 }, { value: 100, count: 3 }];
  assert.deepEqual(pickRadii(stripe), { button: 4, card: 8 });
  assert.deepEqual(pickRadii([]), { button: 0, card: 0 });
  assert.deepEqual(pickRadii([{ value: 9999, count: 40 }]), { button: 0, card: 0 });
});

test('pickHeading reads size, weight and spacing; survives "normal" and an empty scale', () => {
  assert.deepEqual(pickHeading([{ px: 56, weight: '300', letterSpacing: '-1.4px' }]), { px: 56, weight: 300, tracking: -0.025, spacing: '-1.4px' });
  assert.equal(pickHeading([{ px: 36, weight: '700', letterSpacing: 'normal' }]).tracking, 0);
  assert.equal(pickHeading([]).px, 48);
});

test('every picked brand fits from its real reading, with readable text and buttons', () => {
  const brands = publishedBrands();
  for (const key of Object.keys(PICKS)) {
    const b = brands.find((x) => x.page === key);
    assert.ok(b, `${key} has a reading`);
    const fit = fitBrand(b);
    assert.ok(fit.contrast.text >= 4.5, `${key} text contrast ${fit.contrast.text}`);
    assert.ok(fit.contrast.button >= 4.5, `${key} button contrast ${fit.contrast.button}`);
    assert.ok(contrast(fit.colours.muted, fit.colours.page) >= 3, `${key} muted text`);
    assert.ok(fit.heading.px > 20 && fit.radii.card >= fit.radii.button);
  }
});

test('a pick that is not in the reading is refused', () => {
  const b = publishedBrands().find((x) => x.page === 'stripe');
  assert.throws(() => fitBrand(b, { ...PICKS.stripe, accent: '#ff00ff' }), /not in the reading/);
});

test('the unfitted theme states true contrast', () => {
  assert.equal(Math.round(contrast(UNFITTED.colours.text, UNFITTED.colours.page) * 10) / 10, UNFITTED.contrast.text);
  assert.equal(Math.round(contrast(UNFITTED.colours.onAccent, UNFITTED.colours.accent) * 10) / 10, UNFITTED.contrast.button);
});
