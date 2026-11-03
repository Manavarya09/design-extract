// The token rebuild against snapshots captured from real sites (November
// 2026, trimmed to the fields the rebuild reads). Each test is a problem a
// designer saw in the output: the system has to look like the brand.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildSystem, hexToOklch, contrast } from '../src/rebuild/index.js';
import { STEPS } from '../src/rebuild/ramp.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'rebuild-real');
const snap = (slug) => JSON.parse(readFileSync(join(DIR, `${slug}.json`), 'utf8'));
const L = (hex) => hexToOklch(hex).L;
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

for (const slug of ['stripe', 'figma', 'airbnb', 'craigslist', 'vercel', 'tailwind']) {
  test(`${slug}: every contrast pair passes in both modes`, () => {
    const s = buildSystem(snap(slug));
    assert.equal(s.summary.allPass, true, JSON.stringify(s.matrix.light.concat(s.matrix.dark).filter((p) => !p.pass)));
  });
}

test('stripe: the ramp is anchored on #533afd and the greys keep Stripe\'s slate tint', () => {
  const s = buildSystem(snap('stripe'));
  assert.equal(s.resolved.light.primary, '#533afd');
  assert.equal(s.primitives.color.brand['600'], '#533afd');
  // Stripe's text and borders are blue-slate (#50617a, #64748d), not charcoal.
  const text = hexToOklch(s.resolved.light.text);
  assert.ok(text.C > 0.01 && hueGap(text.h, 255) < 20, `text ${s.resolved.light.text} hue ${text.h} chroma ${text.C}`);
});

test('vercel: pure greys stay pure grey', () => {
  const s = buildSystem(snap('vercel'));
  for (const step of STEPS) assert.ok(hexToOklch(s.primitives.color.neutral[String(step)]).C < 0.005, `neutral ${step}`);
});

test('figma (monochrome): primary is black on light and near-white on dark, not a borrowed purple', () => {
  const s = buildSystem(snap('figma'));
  assert.ok(L(s.resolved.light.primary) < 0.25, s.resolved.light.primary);
  assert.equal(s.semantics.light['on-primary'], 'color.base.white');
  assert.ok(L(s.resolved.dark.primary) > 0.85, s.resolved.dark.primary);
  assert.ok(hexToOklch(s.resolved.light.primary).C < 0.02);
  assert.ok(hexToOklch(s.resolved.light.accent).C > 0.08, 'the accent still carries colour');
});

test('airbnb: the button keeps a white label on a Rausch step instead of black on pink', () => {
  const s = buildSystem(snap('airbnb'));
  for (const mode of ['light', 'dark']) {
    assert.equal(s.semantics[mode]['on-primary'], 'color.base.white', mode);
    const step = s.semantics[mode].primary.split('.').pop();
    assert.ok(Math.abs(STEPS.indexOf(Number(step)) - STEPS.indexOf(400)) <= 1, `${mode} primary on step ${step}`);
    assert.ok(contrast(s.resolved[mode].primary, '#ffffff') >= 4.5);
  }
});

test('craigslist: a steep ratio from a few headings does not push 5xl past the page', () => {
  const s = buildSystem(snap('craigslist'));
  const px = (k) => parseFloat(s.primitives.fontSize[k]);
  assert.ok(px('5xl') <= 96, `5xl ${px('5xl')}px`);
  assert.ok(px('xs') < px('sm'), 'xs and sm are distinct');
});

test('tailwindcss.com: a grey primary with a coloured secondary uses the secondary, not the designlang default', () => {
  const s = buildSystem(snap('tailwind'));
  assert.notEqual(s.resolved.light.primary, '#6d4aff');
  assert.equal(s.primitives.color.brand['600'], '#1a6599');
});
