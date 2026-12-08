// The effects: the third part of the library. Animated text, pointer and
// scroll interactions, canvas backgrounds and moving components. Each one is
// a file in registry/effects with a demo in registry/effects/demos and a
// description in registry/effects/meta, which also lists the controls its
// page shows beside the preview. They read the same theme as everything else,
// so an effect takes on a fitted brand's colours too.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const WEB = existsSync(join(process.cwd(), 'app')) ? process.cwd() : join(process.cwd(), 'website');

export const FX_KIT = 'registry/effects/lib/fx.ts';

const ORDER = [
  ['Text', ['staggered-text', 'decode-text', 'typed-line', 'counting-number', 'word-swap', 'light-sweep', 'gradient-text', 'weight-wave', 'text-on-a-curve', 'marker-underline', 'flap-board']],
  ['Motion and interaction', ['magnetic-pull', 'pointer-glow', 'click-burst', 'leaning-card', 'travelling-border', 'scroll-entrance', 'ticker', 'pointer-trail', 'stacking-cards']],
  ['Backgrounds', ['gradient-drift', 'particle-web', 'dot-lattice', 'grid-pulse', 'light-shafts', 'wave-lines', 'water-rings', 'contour-map', 'ink-bloom', 'silk-fold', 'moire-rings', 'halftone-tide', 'pool-light', 'field-lines']],
  ['Page showpieces', ['loading-count', 'hover-image-list', 'sideways-gallery', 'filling-headline', 'morphing-cursor', 'rippling-image', 'rolling-menu', 'zoom-through', 'footer-reveal', 'counter-scroll-columns', 'curtain-wipe', 'leaning-gallery']],
  ['Premium sections', ['aurora-hero', 'spotlight-bento', 'pinned-product-tour', 'orbit-integrations', 'testimonial-spotlight', 'metrics-band', 'glow-pricing', 'perspective-marquee', 'changelog-timeline', 'spotlight-cta', 'before-after-slider', 'developer-hero']],
  ['Animated components', ['magnifying-dock', 'card-deck', 'shuffle-gallery', 'expanding-list', 'sliding-tabs', 'flip-counter', 'logo-swap', 'radial-menu']],
];

// A control on an effect's page: the prop it sets, its label, and its kind.
// Colours are theme variables, so a control offers those and never a picker.
export const COLOUR_CHOICES = [
  { value: 'var(--primary)', label: 'Accent' },
  { value: 'var(--foreground)', label: 'Text' },
  { value: 'var(--muted-foreground)', label: 'Soft text' },
  { value: 'var(--input)', label: 'Line' },
  { value: 'var(--ring)', label: 'Second accent' },
];
const KINDS = ['range', 'select', 'toggle', 'colour', 'text'];

export function checkControls(slug, controls) {
  const problems = [];
  if (!Array.isArray(controls) || controls.length < 2) problems.push('needs at least two controls');
  const seen = new Set();
  for (const c of controls || []) {
    const at = `control ${c.prop || '?'}`;
    if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(c.prop || '')) problems.push(`${at}: prop must be a prop name`);
    if (seen.has(c.prop)) problems.push(`${at}: listed twice`);
    seen.add(c.prop);
    if (!c.label) problems.push(`${at}: needs a label`);
    if (!KINDS.includes(c.type)) problems.push(`${at}: type must be one of ${KINDS.join(', ')}`);
    if (c.type === 'range') {
      if (![c.min, c.max, c.step, c.default].every((n) => typeof n === 'number')) problems.push(`${at}: range needs numeric min, max, step and default`);
      else if (c.default < c.min || c.default > c.max) problems.push(`${at}: default is outside min and max`);
    }
    if (c.type === 'select' && !(Array.isArray(c.options) && c.options.length > 1 && c.options.every((o) => o.label && o.value !== undefined) && c.options.some((o) => o.value === c.default))) problems.push(`${at}: select needs options with value and label, and a default among them`);
    if (c.type === 'toggle' && typeof c.default !== 'boolean') problems.push(`${at}: toggle default must be true or false`);
    if (c.type === 'colour' && !(c.options || COLOUR_CHOICES).some((o) => o.value === c.default)) problems.push(`${at}: colour default must be one of the choices`);
    if (c.type === 'text' && typeof c.default !== 'string') problems.push(`${at}: text default must be a string`);
  }
  return problems.map((p) => `${slug}: ${p}`);
}

// Libraries an effect may be adapted from. All MIT; each licence file was
// read on 6 December 2026. An adapted effect names its source in its meta
// file ("source": { "library", "component" }) and keeps the notice in its header.
export const FX_SOURCES = {
  'Magic UI': { url: 'https://github.com/magicuidesign/magicui', copyright: 'Copyright (c) Magic UI', licence: 'MIT' },
  Animata: { url: 'https://github.com/codse/animata', copyright: 'Copyright (c) Animata', licence: 'MIT' },
  'Eldora UI': { url: 'https://github.com/karthikmudunuri/eldoraui', copyright: 'Copyright (c) Mudunuri Bhaskara Karthikeya Varma', licence: 'MIT' },
  'Cult UI': { url: 'https://github.com/nolly-studio/cult-ui', copyright: 'Copyright (c) 2023 Jordan-Gilliam', licence: 'MIT' },
  'Kokonut UI': { url: 'https://github.com/kokonut-labs/kokonutui', copyright: 'Copyright (c) 2025 kokonutUI', licence: 'MIT' },
};

const item = (slug, group) => {
  const m = JSON.parse(readFileSync(join(WEB, `registry/effects/meta/${slug}.json`), 'utf8'));
  const file = `registry/effects/${slug}.tsx`;
  const src = readFileSync(join(WEB, file), 'utf8');
  const controls = (m.controls || []).map((c) => (c.type === 'colour' ? { ...c, options: c.options || COLOUR_CHOICES } : c));
  return {
    slug, name: m.name, component: m.component, client: true, summary: m.summary, access: m.access, group, kind: 'fx', file,
    kit: /from "\.\/lib\/fx"/.test(src),
    own: m.own === true,
    source: m.source && FX_SOURCES[m.source.library] ? { ...FX_SOURCES[m.source.library], library: m.source.library, component: m.source.component } : null,
    deps: [...new Set([...src.matchAll(/from "(motion|ogl)(?:\/[^"]*)?"/g)].map((x) => x[1]))],
    controls,
  };
};

// Effects held back from everything that ships until the right to publish
// them is confirmed. Their source stays in the repo; the catalogue, pages,
// previews, registry and counts all leave them out. To release one, remove
// its slug here and rebuild the library.
export const HELD_EFFECTS = ['worked-answer-board', 'twin-window-hero', 'parting-headline', 'sea-floor', 'signal-switchboard'];

// FX_ONLY=a,b limits the list while effects are being written (never set in a real build).
const only = process.env.FX_ONLY ? process.env.FX_ONLY.split(',') : null;
const ready = (slug) => !HELD_EFFECTS.includes(slug) && (!only || only.includes(slug)) && existsSync(join(WEB, `registry/effects/meta/${slug}.json`)) && existsSync(join(WEB, `registry/effects/${slug}.tsx`)) && existsSync(join(WEB, `registry/effects/demos/${slug}.tsx`));

export const FX_PLANNED = ORDER.flatMap(([, slugs]) => slugs);
// An effect adapted from another library is not in the list above: its meta
// file names its group, and it is added after the ones written here.
const extras = readdirSync(join(WEB, 'registry/effects/meta')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')).filter((slug) => !FX_PLANNED.includes(slug) && ready(slug)).sort()
  .map((slug) => [slug, JSON.parse(readFileSync(join(WEB, `registry/effects/meta/${slug}.json`), 'utf8')).group]);
export const FX_GROUPS = ORDER.map(([group, slugs]) => ({ group, items: [...slugs.filter(ready), ...extras.filter(([, g]) => g === group).map(([slug]) => slug)].map((slug) => item(slug, group)) }));
export const FX_ITEMS = FX_GROUPS.flatMap((g) => g.items);
export const FX_COUNT = FX_ITEMS.length;

// What the gallery tags as new: the page showpieces, and anything brought in
// after the first set (adapted, or reworked from sites we built).
export const isNewEffect = (e) => e.group === 'Page showpieces' || e.group === 'Premium sections' || !FX_PLANNED.includes(e.slug) || ['ink-bloom', 'silk-fold', 'moire-rings', 'halftone-tide', 'pool-light', 'field-lines'].includes(e.slug);
