import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSystem } from '../../src/rebuild/system.js';
import {
  CONTROLS, EXPORT_FORMATS, controlValue, paramsChanged, previewVars, matrixRows, failingCount, stepsOf, fileName,
} from './systems/view.js';

const snap = {
  v: 1, url: 'https://example.com/',
  roles: { primary: '#635bff', fontHeading: 'Inter', fontBody: 'Inter', background: '#ffffff' },
  colors: [{ hex: '#ffffff', share: 0.6 }, { hex: '#635bff', share: 0.05 }],
  sizes: [14, 16, 24], spacing: { base: 4, scale: [4, 8] }, radii: [8],
};
const sys = buildSystem(snap);

test('sliders start at what the extraction gave, and at the saved value once set', () => {
  assert.equal(controlValue({}, sys, 'hue'), Math.round(sys.checks.darkHue[0].rampHue));
  assert.equal(controlValue({}, sys, 'contrast'), 4.5);
  assert.equal(controlValue({ hue: 12 }, sys, 'hue'), 12);
  for (const c of CONTROLS) assert.ok(c.min < c.max && c.help.length > 10);
});

test('unsaved changes are detected, null and missing count the same', () => {
  assert.equal(paramsChanged({}, { hue: null }), false);
  assert.equal(paramsChanged({ hue: 10 }, { hue: 10 }), false);
  assert.equal(paramsChanged({ hue: 10 }, {}), true);
});

test('the sample UI is themed only by prefixed variables', () => {
  for (const mode of ['light', 'dark']) {
    const v = previewVars(sys, mode);
    assert.ok(Object.keys(v).every((k) => k.startsWith('--s-')));
    assert.equal(v['--s-bg'], sys.resolved[mode].bg);
    assert.equal(v['--s-primary'], sys.resolved[mode].primary);
    assert.match(v['--s-font-body'], /^"Inter", system-ui/);
  }
  assert.notEqual(previewVars(sys, 'light')['--s-bg'], previewVars(sys, 'dark')['--s-bg']);
});

test('the matrix lines up light and dark rows pair for pair', () => {
  const rows = matrixRows(sys);
  assert.equal(rows.length, sys.matrix.light.length);
  for (const r of rows) {
    assert.equal(r.light.fg, r.dark.fg);
    assert.equal(r.light.bg, r.dark.bg);
  }
  assert.equal(failingCount(sys), 0);
  assert.ok(failingCount({ matrix: { light: [{ pass: false }], dark: [{ pass: true }] } }) === 1);
});

test('every export format renders text, and every ramp has eleven steps', () => {
  for (const f of EXPORT_FORMATS) {
    const out = f.make(sys);
    assert.ok(typeof out === 'string' && out.length > 100, f.id);
    if (f.ext === 'json') JSON.parse(out);
  }
  for (const g of ['brand', 'accent', 'neutral', 'success', 'warning', 'danger']) assert.equal(stepsOf(sys, g).length, 11);
  assert.equal(fileName('example.com', 'tailwind'), 'example.com-system-tailwind.css');
});
