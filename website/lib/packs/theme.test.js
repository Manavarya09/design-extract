import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitBrand, PICKS, pickSubheading, pickAgainst, contrast, readColours } from './fit.js';
import { themeFor, themeItem, themeCss, PAIRS, PACK_TOKENS } from './theme.js';
import { publishedBrands } from '../brands/brands.js';

const brand = (key) => publishedBrands().find((b) => b.page === key);
const themed = (key) => themeFor(fitBrand(brand(key)), brand(key));

test('pickSubheading takes the weight the site sets on an h3, else the fallback', () => {
  assert.deepEqual(pickSubheading([{ px: 56, weight: '300', usedOn: 'h2' }, { px: 20, weight: '590', usedOn: 'h3, p' }]), { px: 20, weight: 590 });
  assert.deepEqual(pickSubheading([{ px: 20, weight: '400', usedOn: 'p' }], 700), { px: 20, weight: 700 });
});

test('pickAgainst keeps a first choice that clears, else takes the quietest colour that does', () => {
  const seen = new Set(['#121314', '#23252a', '#f7f8f8']);
  assert.equal(pickAgainst(seen, ['#08090a', '#101112'], 1.12, '#121314'), '#23252a');
  assert.equal(pickAgainst(seen, ['#08090a'], 1.01, '#121314'), '#121314');
  assert.equal(pickAgainst(new Set(['#777777']), ['#ffffff'], 21, null), '#777777');
});

test('every fitted theme uses only colours from its reading and passes every pair', () => {
  for (const key of Object.keys(PICKS)) {
    const t = themed(key);
    const seen = readColours(brand(key));
    for (const [name, hex] of Object.entries(t.colours)) assert.ok(seen.has(hex.toLowerCase()), `${key} ${name} ${hex}`);
    assert.equal(t.checks.length, PAIRS.length);
    for (const k of t.checks) {
      assert.ok(k.pass, `${key}: ${k.label} ${k.ratio}`);
      assert.equal(k.ratio, Math.round(contrast(k.fg, k.bg) * 100) / 100, 'ratio is computed from the two colours');
    }
  }
});

test('a theme with a colour outside the reading is refused', () => {
  const fit = fitBrand(brand('stripe'));
  assert.throws(() => themeFor({ ...fit, parts: { ...fit.parts, border: '#ff00ff' } }, brand('stripe')), /not in the reading/);
});

test('a theme whose text cannot be read is refused', () => {
  const fit = fitBrand(brand('stripe'));
  assert.throws(() => themeFor({ ...fit, parts: { ...fit.parts, mutedText: '#e5edf5' } }, brand('stripe')), /Small text/);
});

test('the theme goes beyond colours: corners, heading, small-heading weight, body size', () => {
  const s = themed('stripe');
  assert.equal(s.shape['button-radius'], '4px');
  assert.equal(s.shape['card-radius'], '8px');
  assert.equal(s.shape['heading-size'], '3.5rem');
  assert.equal(s.shape['heading-weight'], '300');
  assert.equal(s.shape['heading-tracking'], '-0.025em');
  const l = themed('linear');
  assert.equal(l.shape['subheading-weight'], '590');
  assert.equal(l.colours.border, '#23252a', 'the picked line cannot be seen on a panel, so a stronger one from the reading is used');
});

test('the registry item and the CSS block carry the same values', () => {
  const t = themed('posthog');
  const item = themeItem(t);
  assert.equal(item.type, 'registry:theme');
  assert.deepEqual(item.cssVars.light, item.cssVars.dark);
  const css = themeCss(t, '[data-theme="posthog"]');
  for (const [k, v] of Object.entries(item.cssVars.light)) assert.ok(css.includes(`--${k}: ${v};`), k);
});

test('every pack token falls back to the stock look', () => {
  for (const [k, v] of Object.entries(PACK_TOKENS)) if (v.includes('var(--') && !k.includes('line-height')) assert.match(v, /var\(--[a-z-]+, /, k);
});
