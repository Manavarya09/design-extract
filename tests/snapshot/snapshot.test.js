import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toSnapshot, hashSnapshot, SCHEMA_VERSION } from '../../src/snapshot/index.js';
import { fixture } from './helpers.js';

const example = JSON.parse(readFileSync(new URL('../fixtures/example-design.json', import.meta.url), 'utf8'));
const stripe = fixture('stripe-design.trimmed.json');

test('toSnapshot follows schema v1', () => {
  const s = toSnapshot(stripe, { url: 'https://stripe.com', viewport: { w: 1440, h: 900 } });
  assert.equal(s.v, SCHEMA_VERSION);
  assert.equal(s.url, 'https://stripe.com');
  assert.deepEqual(s.viewport, { w: 1440, h: 900 });
  assert.match(s.engine, /^designlang@/);
  for (const k of ['roles', 'colors', 'fonts', 'sizes', 'spacing', 'radii', 'shadows', 'motion', 'components', 'scores', 'tokens']) {
    assert.ok(k in s, k);
  }
  for (const k of ['primary', 'secondary', 'accent', 'text', 'background', 'surface', 'fontHeading', 'fontBody']) {
    assert.ok(k in s.roles, k);
  }
});

test('a real extraction becomes a 5-16 KB snapshot', () => {
  const size = JSON.stringify(toSnapshot(stripe, { url: 'https://stripe.com' })).length;
  assert.ok(size > 5000 && size < 16 * 1024, `size ${size}`);
});

test('roles and normalisation on the stripe capture', () => {
  const s = toSnapshot(stripe, { url: 'https://stripe.com' });
  assert.equal(s.roles.primary, '#533afd');
  assert.equal(s.roles.background, '#ffffff');
  assert.equal(s.roles.fontBody, 'sohne-var');
  assert.ok(s.colors.every(c => /^#[0-9a-f]{6}$/.test(c.hex)));
  assert.ok(s.colors.length <= 40);
  // layout widths 340 and 366 in the raw spacing scale are not tokens
  assert.ok(!s.spacing.scale.includes(340) && !s.spacing.scale.includes(366));
  assert.ok(s.spacing.scale.every(v => v <= 128 && v * 2 === Math.round(v * 2)));
  assert.deepEqual(s.radii, [...s.radii].sort((a, b) => a - b));
});

test('colours that are tiny and rare are dropped, near-invisible ones too', () => {
  const design = {
    colors: {
      all: [
        { hex: '#112233', rgb: { r: 17, g: 34, b: 51, a: 1 }, count: 2, areaShare: 0.0002 },    // widget noise
        { hex: '#445566', rgb: { r: 68, g: 85, b: 102, a: 1 }, count: 3, areaShare: 0.0002 },   // kept: count >= 3
        { hex: '#778899', rgb: { r: 119, g: 136, b: 153, a: 1 }, count: 1, areaShare: 0.002 },  // kept: share >= 0.1%
        { hex: '#000000', rgb: { r: 0, g: 0, b: 0, a: 0.02 }, count: 50, areaShare: 0.2 },     // invisible
      ],
    },
  };
  const s = toSnapshot(design, { url: 'https://x.test' });
  assert.deepEqual(s.colors.map(c => c.hex).sort(), ['#445566', '#778899']);
});

test('translucent colours are composited onto the page background', () => {
  const design = {
    colors: {
      dominance: [{ hex: '#ffffff', areaShare: 1 }],
      all: [{ hex: '#000000', rgb: { r: 0, g: 0, b: 0, a: 0.5 }, count: 40, areaShare: 0.1 }],
    },
  };
  assert.equal(toSnapshot(design).colors[0].hex, '#808080');
});

test('font names are lowercased, unquoted and stripped of generics and variable suffixes', () => {
  const design = {
    typography: { families: [
      { name: '"Inter Variable"', count: 80, usage: 'all' },
      { name: 'sans-serif', count: 10, usage: 'other' },
      { name: 'Berkeley Mono', count: 20, usage: 'mono' },
    ] },
  };
  const s = toSnapshot(design);
  assert.deepEqual(s.fonts.map(f => f.family), ['inter', 'berkeley mono']);
  assert.equal(s.roles.fontBody, 'inter');
  assert.equal(s.roles.fontHeading, 'inter');
  assert.equal(s.fonts[0].share, 0.8);
});

test('component radius is captured for buttons, cards and inputs', () => {
  const s = toSnapshot(stripe);
  assert.equal(s.componentStyles.buttons.radius, 4);
  assert.ok(s.components.buttons > 0);
});

test('shadow layers are parsed to numbers and a hex colour', () => {
  const s = toSnapshot(stripe);
  assert.ok(s.shadows.length > 0);
  const layer = s.shadows[0].layers[0];
  for (const k of ['x', 'y', 'blur', 'spread']) assert.equal(typeof layer[k], 'number');
  assert.match(layer.color, /^#[0-9a-f]{6}$/);
});

test('output is deterministic and has no dependence on call time', () => {
  const a = toSnapshot(stripe, { url: 'https://stripe.com' });
  const b = toSnapshot(stripe, { url: 'https://stripe.com' });
  assert.deepEqual(a, b);
  assert.equal(hashSnapshot(a), hashSnapshot(b));
});

test('the committed fixture matches what the builder produces today', () => {
  const live = toSnapshot(stripe, { url: 'https://stripe.com' });
  const stored = fixture('stripe-a.snapshot.json');
  for (const s of [live, stored]) delete s.engine;
  assert.deepEqual(live, stored);
});

test('hashSnapshot ignores capture time and engine, but not content', () => {
  const a = toSnapshot(stripe, { url: 'https://stripe.com', capturedAt: '2026-01-01T00:00:00Z' });
  const b = { ...a, capturedAt: '2027-01-01T00:00:00Z', engine: 'designlang@99' };
  assert.equal(hashSnapshot(a), hashSnapshot(b));
  const c = { ...a, radii: [...a.radii, 24] };
  assert.notEqual(hashSnapshot(a), hashSnapshot(c));
  assert.match(hashSnapshot(a), /^[0-9a-f]{64}$/);
});

test('a minimal or empty design still yields a valid snapshot', () => {
  for (const d of [undefined, {}, example]) {
    const s = toSnapshot(d, { url: 'https://example.com' });
    assert.equal(s.v, 1);
    assert.ok(Array.isArray(s.colors) && Array.isArray(s.sizes) && Array.isArray(s.radii));
    assert.equal(typeof s.tokens, 'object');
  }
  const s = toSnapshot(example, { url: 'https://example.com' });
  assert.equal(s.roles.primary, '#334488');
  assert.equal(s.roles.fontBody, 'times');
});

test('tokens are the flattened DTCG set', () => {
  const s = toSnapshot(stripe);
  assert.ok('primitive.color.brand.primary' in s.tokens);
  assert.deepEqual(s.tokens['primitive.color.brand.primary'], { type: 'color', value: '#533afd' });
  assert.ok(Object.keys(s.tokens).every(k => !k.startsWith('$')));
});
