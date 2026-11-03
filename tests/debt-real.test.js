// Design Debt against CSS captured from real sites (November 2026), trimmed
// to the rules each problem needs. Every test is something a designer
// would have called wrong in the report.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { analyzeSheets, clusterColors } from '../src/debt/index.js';
import { lengthRoleOf, isThemeScope, isVendorSelector } from '../src/debt/analyze.js';
import { colorFamily, proposeColorName, nearColor } from '../src/debt/cluster.js';
import { colorLiterals } from '../src/debt/values.js';
import { formatText } from '../src/debt/format.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'debt-real');
const sheet = (name) => ({ name, text: readFileSync(join(DIR, `${name}.css`), 'utf8') });
const page = (name) => analyzeSheets([sheet(name)], { scope: 'page' });

test('stripe: spacing values are offered spacing tokens, not font-size tokens', () => {
  const r = page('stripe');
  const spacing = r.plan.find((p) => p.id === 'existing-spacing');
  assert.ok(spacing, 'a use-existing step for spacing');
  for (const t of spacing.to) assert.doesNotMatch(t.token, /font/, `${t.value} -> ${t.token}`);
  const type = r.plan.find((p) => p.id === 'existing-size');
  for (const t of type?.to || []) assert.doesNotMatch(t.token, /space|padding|gap/i, `${t.value} -> ${t.token}`);
  // The names that used to be misread.
  assert.equal(lengthRoleOf('--hds-font-input-groupHeading-size'), 'size');
  assert.equal(lengthRoleOf('--hds-space-input-text-paddingX-sm'), 'spacing');
  assert.equal(lengthRoleOf('--icon-size'), null);
});

test('stripe: off-white surfaces and differently tinted greys are not near-duplicates', () => {
  // #f6f9fc is Stripe's page grey; #f5eaff a lilac tint, #cbf5fd a cyan tint.
  assert.equal(nearColor('#ffffff', '#f6f9fc'), false);
  assert.equal(nearColor('#ffffff', '#fafafa'), false);
  assert.equal(nearColor('#e5edf5', '#f5eaff'), false);
  assert.equal(nearColor('#e5edf5', '#cbf5fd'), false);
  // Real near-duplicates still merge.
  assert.equal(nearColor('#333333', '#343434'), true);
  assert.equal(nearColor('#e5e7eb', '#e5e5e5'), true);
  assert.equal(nearColor('#635bff', '#6b59fe'), true);
  const r = page('stripe');
  for (const d of r.duplicates.color) {
    for (const m of d.members) assert.ok((m.deltaE ?? 0) <= 2, `${m.value} merged into ${d.value} at dE ${m.deltaE}`);
  }
});

test('colour names follow OKLCH hues: #ffcf5e is yellow, #fc642d orange, #e11d48 red', () => {
  assert.equal(colorFamily('#ffcf5e').family, 'yellow');
  assert.equal(colorFamily('#ffd601').family, 'yellow');
  assert.equal(colorFamily('#fc642d').family, 'orange');
  assert.equal(colorFamily('#e11d48').family, 'red');
  assert.equal(colorFamily('#00d66f').family, 'green');
  assert.equal(colorFamily('#0073e6').family, 'blue');
  assert.equal(colorFamily('#7232f1').family, 'purple');
  const taken = new Set();
  assert.equal(proposeColorName('#000000', taken, 0.1), '--color-black-a10');
  assert.equal(proposeColorName('#ffffff', taken), '--color-white');
});

test('fully transparent rgba is not a colour choice', () => {
  assert.deepEqual(colorLiterals('rgba(255, 255, 255, 0)'), []);
  assert.equal(colorLiterals('rgba(0,0,0,.1)').length, 1);
  const g = clusterColors([{ key: '#ffffff', hex: '#ffffff', alpha: 1, count: 3 }, { key: '#fefefe', hex: '#fefefe', alpha: 1, count: 1 }]);
  assert.equal(g.length, 1, '#fefefe still joins white');
});

test('vercel: the cookie banner (fides) is left out; Tailwind important utilities are not debt', () => {
  const r = page('vercel');
  assert.ok(r.vendor.rules >= 20, `vendor rules ${r.vendor.rules}`);
  assert.ok(!r.hotspots.specificity.some((h) => /fides/.test(h.selector)), 'no fides hotspot');
  assert.ok(!r.hotspots.important.some((h) => /fides|\\!container/.test(h.selector)), JSON.stringify(r.hotspots.important.slice(0, 3)));
  assert.ok(r.specificity.utilityImportant > 0);
  assert.equal(isVendorSelector('div#fides-banner-container.fides-banner-bottom'), true);
  assert.equal(isVendorSelector('.card .title'), false);
});

test('primer: single-class utilities with !important (.d-none) do not sink the specificity score', () => {
  const r = page('primer');
  assert.ok(r.specificity.utilityImportant > 2 * r.specificity.important, JSON.stringify(r.specificity));
  // What is left is real: !important on descendant selectors (.gutter-md>[class*=col-]).
  for (const h of r.hotspots.important) assert.match(h.selector, /[\s>+~]|,/, `${h.selector} is a single-class utility`);
});

test('a page read does not score variables the page does not use; a codebase read does', () => {
  const css = ':root{--color-red-500:#ef4444;--color-blue-500:#3b82f6;--space-4:16px}.a{color:var(--color-red-500);padding:var(--space-4)}';
  const pageRead = analyzeSheets([{ name: 'x', text: css }], { scope: 'page' });
  const repo = analyzeSheets([{ name: 'x', text: css }]);
  assert.equal(pageRead.parts.variables, null);
  assert.equal(pageRead.variables.scored, false);
  assert.ok(!pageRead.plan.some((p) => p.id === 'unused-vars'));
  assert.ok(repo.parts.variables < 100);
  assert.ok(repo.plan.some((p) => p.id === 'unused-vars'));
});

test('only theme-level variables are offered as the token to use', () => {
  assert.equal(isThemeScope(':root'), true);
  assert.equal(isThemeScope('[data-theme="dark"]'), true);
  assert.equal(isThemeScope('.QPCBRq_theme'), true);
  assert.equal(isThemeScope('.card'), false);
  const css = '.card{--card-padding:16px}.a{padding:16px}.b{padding:16px}.c{padding:16px}';
  const r = analyzeSheets([{ name: 'x', text: css }], { scope: 'page' });
  assert.ok(!r.plan.some((p) => p.id === 'existing-spacing'), 'a component variable is not the spacing scale');
});

test('spacing: a 1px hairline is not merged into 2px; 7px still folds into 8px', () => {
  const css = '.a{padding:1px}.b{padding:2px}.c{padding:2px}.d{padding:8px}.e{padding:8px}.f{padding:7px}';
  const r = analyzeSheets([{ name: 'x', text: css }], { scope: 'page' });
  const spacingDups = r.duplicates.spacing.map((d) => [d.value, d.members.map((m) => m.value)]);
  assert.deepEqual(spacingDups, [['8px', ['8px', '7px']]]);
});

test('font sizes: 11px, 12px and 13px are type steps, not duplicates', () => {
  const css = '.a{font-size:12px}.b{font-size:12px}.c{font-size:11px}.d{font-size:13px}.e{font-size:12.5px}';
  const r = analyzeSheets([{ name: 'x', text: css }], { scope: 'page' });
  assert.deepEqual(r.duplicates.size.map((d) => d.members.map((m) => m.value)), [['12px', '12.5px']]);
});

test('the report leads with a specific, shareable headline', () => {
  const r = page('stripe');
  assert.match(r.headline, /\d+% of design values (are hard-coded|use tokens)/);
  const text = formatText(r, { target: 'https://stripe.com' });
  const lines = text.split('\n');
  assert.match(lines[2], /hard-coded|tokens/, 'headline right under the score');
  assert.match(text, /Use \d+px as --hds-space/, 'plan steps name the values and tokens');
  assert.match(text, /not scored for a single page/);
});
