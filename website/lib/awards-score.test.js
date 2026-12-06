import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readingFrom, slopDesign } from './awards/reading.js';
import { scoreReading, refusal, motionCraft, CRAFTS, CRAFT_IDS, METHOD_VERSION, GENERIC_CHECKS } from './awards/score.js';
import { kindOf, leagueOf, suggestKind, KIND_IDS, KNOWN_KINDS } from './awards/categories.js';

const root = join(import.meta.dirname, '..', 'public', 'gallery');
const md = (slug) => readFileSync(join(root, slug, `${slug}-design-language.md`), 'utf8');
const reading = (slug) => readingFrom(slug, md(slug));

// A small synthetic reading file, so each rule can be tested on its own.
function file({ title = 'Acme', fonts = 2, sizes = 6, a11y = '**Overall Score: 90%** — 9 passing, 1 failing color pairs', type = 92, motion = true } = {}) {
  return `# Design Language: ${title}

> Extracted from \`https://acme.test\` on June 1, 2026
> 1200 elements analyzed

## Color Palette

### Primary Colors

| Role | Hex | RGB | HSL | Usage Count |
|------|-----|-----|-----|-------------|
| Primary | \`#0a7f5a\` | x | x | 40 |
| Secondary | \`#f2efe6\` | x | x | 12 |

### Neutral Colors

| Hex | HSL | Usage Count |
|-----|-----|-------------|
| \`#111111\` | x | 300 |
| \`#ffffff\` | x | 100 |

## Typography

### Font Families

${Array.from({ length: fonts }, (_, i) => `- **Face${i}** — used for body (${50 - i} elements)`).join('\n')}

### Type Scale

| Size (px) | Size (rem) | Weight | Line Height | Letter Spacing | Used On |
|-----------|------------|--------|-------------|----------------|---------|
${Array.from({ length: sizes }, (_, i) => `| ${12 + i * 4}px | 1rem | 400 | 1.4 | normal | p |`).join('\n')}

### Font Weights in Use

\`400\` (50x), \`600\` (10x)

## Spacing

| Token | Value | Rem |
|-------|-------|-----|
| spacing-4 | 4px | 0.25rem |
| spacing-8 | 8px | 0.5rem |

## Border Radii

| Label | Value | Count |
|-------|-------|-------|
| sm | 4px | 10 |
| lg | 12px | 6 |

## Accessibility (WCAG 2.1)

${a11y}

### Failing Color Pairs

| Foreground | Background | Ratio | Level | Used On |
|------------|------------|-------|-------|---------|
| \`#ffffff\` | \`#e3ecf7\` | 1.19:1 | FAIL | h4 (3x) |

## Design System Score

**Overall: 88/100 (Grade: B)**

| Category | Score |
|----------|-------|
| Color Discipline | 80/100 |
| Typography Consistency | ${type}/100 |
| Spacing System | 100/100 |
| Shadow Consistency | 90/100 |
| Border Radius Consistency | 90/100 |
| Accessibility | 90/100 |
| CSS Tokenization | 100/100 |

**Issues:**
- 1 WCAG contrast failures

${motion ? `## Motion Language

**Feel:** responsive · **Scroll-linked:** no

### Duration Tokens

| name | value | ms |
|---|---|---|
| \`xs\` | \`100ms\` | 100 |
| \`sm\` | \`200ms\` | 200 |
| \`md\` | \`300ms\` | 300 |
| \`loop\` | \`20s\` | 20000 |

### Easing Families

- **ease-out** (80 uses) — \`cubic-bezier(0.16, 1, 0.3, 1)\`
- **linear** (20 uses) — \`linear\`
` : ''}
## Page Intent

**Type:** \`landing\` (confidence 0.7)
`;
}

test('a scored reading has an overall score, six crafts and a method version', () => {
  const r = scoreReading(readingFrom('acme-test', file()));
  assert.equal(r.scored, true);
  assert.equal(r.methodVersion, METHOD_VERSION);
  assert.deepEqual(Object.keys(r.crafts), CRAFT_IDS);
  for (const id of CRAFT_IDS) {
    const c = r.crafts[id];
    assert.ok(c.score >= 0 && c.score <= 100, id);
    assert.ok(c.source, `${id} names its source`);
    assert.ok(c.evidence.length > 0, `${id} has evidence`);
    for (const e of c.evidence) assert.ok(e.label && e.value && e.where, `${id} evidence is complete`);
  }
});

test('extractor scores are used as they are', () => {
  const r = scoreReading(readingFrom('acme-test', file({ type: 77 })));
  assert.equal(r.crafts.type.score, 77);
  assert.equal(r.crafts.colour.score, 80);
  assert.equal(r.crafts.accessibility.score, 90);
  // Mean of Spacing 100, Radius 90, Shadow 90, Tokenization 100.
  assert.equal(r.crafts.system.score, 95);
  assert.equal(r.extractor.overall, 88);
});

test('the overall score is the weighted mean of the crafts', () => {
  const r = scoreReading(readingFrom('acme-test', file()));
  const want = CRAFTS.reduce((n, c) => n + r.crafts[c.id].score * c.weight, 0) / 100;
  assert.equal(r.overall, Math.round(want * 10) / 10);
  assert.equal(Object.values(r.weights).reduce((a, b) => a + b, 0), 100);
});

test('motion: scale, easing choice and focus, with loops left out', () => {
  const m = motionCraft(readingFrom('acme-test', file()));
  // 3 interface durations (the 20s loop is not one) 40, ease-out 30, 80% of uses 24.
  assert.deepEqual(m.parts, { scale: 40, choice: 30, focus: 24 });
  assert.equal(m.score, 94);
});

test('a page with no motion is scored on the other five crafts', () => {
  const r = scoreReading(readingFrom('acme-test', file({ motion: false })));
  assert.equal(r.scored, true);
  assert.equal(r.crafts.motion.measured, false);
  assert.equal(r.crafts.motion.score, null);
  assert.equal(r.weights.motion, 0);
  const rest = CRAFTS.filter((c) => c.id !== 'motion');
  const want = rest.reduce((n, c) => n + r.crafts[c.id].score * c.weight, 0) / rest.reduce((n, c) => n + c.weight, 0);
  assert.equal(r.overall, Math.round(want * 10) / 10);
});

test('a bot-check page is refused', () => {
  for (const title of ['Just a moment...', 'Attention Required! | Cloudflare', 'Access denied']) {
    const r = scoreReading(readingFrom('acme-test', file({ title })));
    assert.equal(r.scored, false);
    assert.equal(r.reason, 'blocked');
    assert.equal(r.overall, undefined);
  }
});

test('a thin reading is refused and says what is missing', () => {
  const r = scoreReading(readingFrom('acme-test', file({ sizes: 2 })));
  assert.equal(r.scored, false);
  assert.equal(r.reason, 'thin');
  assert.match(r.detail, /2 font sizes/);
});

test('a reading whose contrast audit tested nothing is refused, not given 100', () => {
  const r = scoreReading(readingFrom('acme-test', file({ a11y: '**Overall Score: 100%** — 0 passing, 0 failing color pairs' })));
  assert.equal(r.scored, false);
  assert.equal(r.reason, 'incomplete');
});

test('a reading with no Design System Score is refused', () => {
  const r = scoreReading(readingFrom('acme-test', file().replace(/## Design System Score[\s\S]*?(?=## Motion)/, '')));
  assert.equal(r.scored, false);
  assert.equal(r.reason, 'no-score');
});

test('genericness comes from the extractor checks, with evidence for each flag', () => {
  const stripe = scoreReading(reading('stripe-com'));
  const o = stripe.crafts.originality;
  assert.equal(o.slop.checks, GENERIC_CHECKS.length);
  assert.equal(o.score, 100 - o.slop.score);
  assert.ok(o.slop.flags.some((f) => f.id === 'indigo-gradient' && f.evidence.length));
  assert.equal(scoreReading(reading('supabase-com')).crafts.originality.slop.flags.length, 0);
});

test('slopDesign only holds what the reading file records', () => {
  const d = slopDesign(reading('stripe-com'));
  assert.equal(d.colors.primary, '#533afd');
  assert.ok(d.gradients.gradients.length > 0);
  assert.equal(d.slopSignals, undefined);
});

test('real readings: stripe is scored, the bot-check captures are not', () => {
  const stripe = scoreReading(reading('stripe-com'));
  assert.equal(stripe.scored, true);
  assert.equal(stripe.crafts.accessibility.score, 79);
  assert.match(stripe.crafts.accessibility.evidence[0].value, /14: 11 pass, 3 fail/);
  for (const slug of ['coinbase-com', 'openai-com', 'replit-com']) assert.equal(refusal(reading(slug)).reason, 'blocked', slug);
  assert.equal(refusal(reading('planetscale-com')).reason, 'thin');
  assert.equal(refusal(reading('airbnb-com')).reason, 'incomplete');
});

test('scoring is deterministic', () => {
  assert.deepEqual(scoreReading(reading('linear-app')), scoreReading(reading('linear-app')));
});

test('categories: kind is known, declared or suggested; league is measured', () => {
  for (const k of Object.values(KNOWN_KINDS)) assert.ok(KIND_IDS.includes(k), k);
  assert.equal(kindOf('www.stripe.com', null), 'fintech');
  assert.equal(kindOf('example.org', { measured: { pageType: 'docs' } }), 'docs');
  assert.equal(kindOf('example.org', { measured: { pageType: 'landing' } }), 'other');
  assert.equal(kindOf('example.org', null, 'restaurant'), 'restaurant');
  assert.equal(kindOf('example.org', null, 'not-a-kind'), 'other');
  assert.equal(suggestKind(null), 'other');
  assert.equal(leagueOf({ elements: 450 }), 'small');
  assert.equal(leagueOf({ elements: 1500 }), 'medium');
  assert.equal(leagueOf({ elements: 5000 }), 'large');
  assert.equal(leagueOf({ elements: null }), null);
});
