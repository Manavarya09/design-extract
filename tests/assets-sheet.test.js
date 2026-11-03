import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, inkFor, pickBrandColor } from '../src/assets/brand-color.js';
import { buildUsageSheet } from '../src/assets/usage-sheet.js';
import { computeClearSpace, minimumSize } from '../src/assets/clear-space.js';

test('ink is whichever of white and black reads better', () => {
  assert.equal(inkFor('#6c47ff'), '#ffffff');
  assert.equal(inkFor('#d4f56b'), '#000000');
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
});

test('brand colour: declared hints first, neutrals skipped, then the logo, then the project', () => {
  assert.deepEqual(pickBrandColor({ hints: [{ hex: '#ffffff', source: 'theme' }, { hex: '#6c47ff', source: 'manifest.theme_color' }], logoColors: [{ hex: '#ff0000' }] }), { hex: '#6c47ff', source: 'manifest.theme_color' });
  assert.deepEqual(pickBrandColor({ hints: [], logoColors: [{ hex: '#111111' }, { hex: '#ff0000' }] }), { hex: '#ff0000', source: 'the logo itself' });
  assert.equal(pickBrandColor({ primary: '#00aa55' }).source, 'the project palette');
  // stripe.com declares no theme colour and its logo is currentColor; its buttons are #533afd.
  assert.deepEqual(pickBrandColor({ accents: [{ hex: '#ffffff', weight: 90000 }, { hex: '#533afd', weight: 40000 }] }), { hex: '#533afd', source: "the page's buttons and links" });
  // vercel.com: black and white everywhere, so the plate is black rather than an invented colour.
  assert.equal(pickBrandColor({ accents: [{ hex: '#000000', weight: 9 }] }).hex, '#000000');
  assert.equal(pickBrandColor({}).neutral, true);
});

test('the usage sheet escapes text, embeds only given markup and carries a locked-down CSP', () => {
  const clear = computeClearSpace({ width: 150, height: 40 });
  const html = buildUsageSheet({
    host: '<img src=x onerror=alert(1)>.test', generatedAt: '2026-11-03T00:00:00Z',
    brand: { hex: '#6c47ff', ink: '#ffffff', source: 'a "quoted" <source>' },
    logo: { mark: { svg: '<svg viewBox="0 0 10 10"><path d="M0 0h10v10z"/></svg>' }, w: 150, h: 40 },
    mono: {}, clear, judged: null, minSize: minimumSize({ width: 150, height: 40 }),
    files: [{ name: 'a<b>.svg', note: 'n' }], notes: ['x < y'],
  });
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;\.test/);
  assert.match(html, /a &quot;quoted&quot; &lt;source&gt;|a "quoted" &lt;source&gt;/);
  assert.match(html, /http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"/);
  assert.match(html, /Keep 20px \(x\) free on every side/);
  assert.match(html, /<path d="M0 0h10v10z"\/>/);
  assert.match(html, /a&lt;b&gt;\.svg/);
  assert.doesNotMatch(html, /<script/);
});
