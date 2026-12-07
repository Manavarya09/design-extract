// The fact ledger: every measured value a guidelines document may state, each
// with an id the writer cites. Built only from validated fields (the assistant's
// buildFacts() view of the snapshot, plus the sanitised brand-facts extras).
//
// A fact's `text` is what a reader sees in its citation chip. It is either a
// validated value (hex, a number with a unit, a font name that passed the font
// check) or fixed wording from this file (the words of an allow-listed enum).
// No string from the site reaches a fact in any other way.

import { contrastRatio } from '../assistant/facts.js';
import { sanitizeExtras } from '../../../src/guidelines/extras.js';

export const CHAPTER_IDS = ['overview', 'logo', 'color', 'type', 'space', 'components', 'motion', 'voice', 'a11y', 'dos'];

const idNum = (n) => String(n).replace('.', '_');
const pct = (n) => `${Math.round(n)}%`;
const COMPONENT_LABEL = { buttons: 'buttons', inputs: 'inputs', cards: 'cards', links: 'links', navs: 'navs', badges: 'badges', tables: 'tables', modals: 'modals', tabs: 'tabs', forms: 'forms' };

function hsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { s, l };
}

const isNeutral = (hex) => { const { s, l } = hsl(hex); return s < 0.15 || l > 0.94 || l < 0.08; };

// Share of painted area by group, as whole percentages that add to 100.
export function colorRatios(brand) {
  const { roles } = brand;
  const brandHexes = new Set([roles.primary, roles.secondary].filter(Boolean));
  const accentHexes = new Set([roles.accent].filter(Boolean));
  const sum = { neutral: 0, brand: 0, accent: 0 };
  for (const c of brand.colors) {
    const key = brandHexes.has(c.hex) ? 'brand' : accentHexes.has(c.hex) ? 'accent' : isNeutral(c.hex) ? 'neutral' : 'accent';
    sum[key] += c.share;
  }
  const total = sum.neutral + sum.brand + sum.accent;
  if (!(total > 0)) return null;
  const raw = Object.entries(sum).map(([k, v]) => [k, (v / total) * 100]);
  const out = Object.fromEntries(raw.map(([k, v]) => [k, Math.floor(v)]));
  let left = 100 - Object.values(out).reduce((a, b) => a + b, 0);
  for (const [k] of [...raw].sort((a, b) => (b[1] % 1) - (a[1] % 1))) { if (left <= 0) break; out[k] += 1; left -= 1; }
  return out;
}

// { facts: { id: fact }, order: [id], byChapter: { chapter: [id] } }
export function buildLedger(facts, extrasRaw = null) {
  const { brand, system, styles } = facts;
  const extras = sanitizeExtras(extrasRaw);
  const list = [];
  const add = (f, chapters) => list.push({ meta: null, ...f, chapters });

  // ── overview
  if (brand.host) add({ id: 'site.host', label: 'Site', kind: 'word', text: brand.host }, ['overview']);
  if (brand.capturedAt) add({ id: 'site.captured', label: 'Captured', kind: 'word', text: brand.capturedAt.slice(0, 10) }, ['overview']);
  if (brand.scores.overall != null) add({ id: 'score.overall', label: 'Design score', kind: 'score', text: `${Math.round(brand.scores.overall)}/100` }, ['overview']);
  if (brand.scores.a11y != null) add({ id: 'score.a11y', label: 'Accessibility score', kind: 'score', text: `${Math.round(brand.scores.a11y)}/100` }, ['overview', 'a11y']);
  add({ id: 'count.colors', label: 'Colours in the palette', kind: 'count', text: `${brand.colors.length} colours` }, ['overview', 'color']);
  add({ id: 'count.fonts', label: 'Font families', kind: 'count', text: `${brand.fonts.length} ${brand.fonts.length === 1 ? 'font' : 'fonts'}` }, ['overview', 'type']);

  // ── colour roles and palette
  const roleNames = ['primary', 'secondary', 'accent', 'text', 'background', 'surface'];
  const cssVarOf = new Map(system.colors.map((c) => [c.hex, c.cssVar]));
  for (const role of roleNames) {
    const hex = brand.roles[role];
    if (!hex) continue;
    add({ id: `color.${role}`, label: `${role[0].toUpperCase()}${role.slice(1)} colour`, kind: 'color', text: hex, swatch: hex, meta: { role, cssVar: cssVarOf.get(hex) || null } },
      ['color', ...(role === 'primary' || role === 'background' || role === 'text' ? ['overview'] : []), ...(role === 'text' || role === 'background' || role === 'primary' || role === 'surface' ? ['a11y'] : [])]);
  }
  const roleHexes = new Set(roleNames.map((r) => brand.roles[r]).filter(Boolean));
  brand.colors.slice(0, 12).forEach((c, i) => {
    const n = i + 1;
    if (!roleHexes.has(c.hex)) add({ id: `color.p${n}`, label: `Palette colour ${n}`, kind: 'color', text: c.hex, swatch: c.hex, meta: { cssVar: cssVarOf.get(c.hex) || null } }, ['color']);
    if (c.share > 0) add({ id: `share.p${n}`, label: `Area share of ${c.hex}`, kind: 'percent', text: pct(c.share * 100), meta: { hex: c.hex } }, ['color']);
  });
  const ratios = colorRatios(brand);
  if (ratios) {
    add({ id: 'ratio.neutral', label: 'Neutral surfaces and text (share of painted area)', kind: 'percent', text: pct(ratios.neutral) }, ['color']);
    add({ id: 'ratio.brand', label: 'Primary and secondary brand colours (share of painted area)', kind: 'percent', text: pct(ratios.brand) }, ['color']);
    add({ id: 'ratio.accent', label: 'Accent and supporting colours (share of painted area)', kind: 'percent', text: pct(ratios.accent) }, ['color']);
  }

  // ── typography
  const heading = brand.roles.fontHeading;
  const body = brand.roles.fontBody;
  if (heading) add({ id: 'font.heading', label: 'Heading font', kind: 'font', text: heading }, ['type', 'overview']);
  if (body) add({ id: 'font.body', label: 'Body font', kind: 'font', text: body }, ['type', 'overview']);
  brand.fonts.slice(0, 6).forEach((f, i) => {
    if (f.family !== heading && f.family !== body) add({ id: `font.f${i + 1}`, label: `Font family ${i + 1}`, kind: 'font', text: f.family }, ['type']);
    if (f.share > 0) add({ id: `share.font${i + 1}`, label: `Share of text set in ${f.family}`, kind: 'percent', text: pct(f.share * 100), meta: { family: f.family } }, ['type']);
  });
  [...brand.sizes].sort((a, b) => a - b).forEach((px) => add({ id: `size.${idNum(px)}`, label: 'Type size', kind: 'dimension', text: `${px}px`, meta: { px } }, ['type']));
  if (extras.type.ratio) add({ id: 'type.ratio', label: 'Type scale step ratio', kind: 'multiplier', text: `${extras.type.ratio.value}×` }, ['type']);
  for (const w of extras.type.weights.slice(0, 5)) add({ id: `weight.${w.weight}`, label: 'Font weight in use', kind: 'weight', text: `weight ${w.weight}` }, ['type']);
  if (extras.type.charsPerLine != null) add({ id: 'type.measure', label: 'Typical line length', kind: 'count', text: `${extras.type.charsPerLine} characters per line` }, ['type']);

  // ── spacing, shape, layout
  if (brand.spacing.base != null) add({ id: 'space.base', label: 'Spacing base unit', kind: 'dimension', text: `${brand.spacing.base}px`, meta: { px: brand.spacing.base } }, ['space']);
  brand.spacing.scale.forEach((px) => add({ id: `space.${idNum(px)}`, label: 'Spacing step', kind: 'dimension', text: `${px}px`, meta: { px } }, ['space']));
  brand.radii.filter((r) => r < 999).forEach((px) => add({ id: `radius.${idNum(px)}`, label: 'Corner radius', kind: 'dimension', text: `${px}px`, meta: { px } }, ['space', 'components']));
  brand.shadows.slice(0, 4).forEach((s, i) => {
    const l = s.layers[0];
    add({ id: `shadow.${i + 1}`, label: `Shadow ${i + 1}`, kind: 'shadow', text: `${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${l.color}`, meta: { layers: s.layers } }, ['space']);
  });
  extras.layout.containers.slice(0, 4).forEach((px) => add({ id: `layout.container.${idNum(px)}`, label: 'Container max width', kind: 'dimension', text: `${px}px`, meta: { px } }, ['space']));
  extras.layout.columns.slice(0, 3).forEach((c) => add({ id: `layout.cols.${c.columns}`, label: 'Grid column count', kind: 'count', text: `${c.columns} columns` }, ['space']));
  extras.layout.gaps.slice(0, 8).forEach((px) => add({ id: `layout.gap.${idNum(px)}`, label: 'Layout gap', kind: 'dimension', text: `${px}px`, meta: { px } }, ['space']));

  // ── components
  for (const [k, n] of Object.entries(brand.components)) {
    if (!COMPONENT_LABEL[k] || n < 1) continue;
    add({ id: `comp.${k}`, label: `${k[0].toUpperCase()}${k.slice(1)} found`, kind: 'count', text: `${n} ${COMPONENT_LABEL[k]}` }, ['components', ...(k === 'buttons' ? ['overview'] : [])]);
  }
  for (const [k, v] of Object.entries(styles || {})) {
    add({ id: `comp.${k}.radius`, label: `${k[0].toUpperCase()}${k.slice(1)} corner radius`, kind: 'dimension', text: `${v.radius}px`, meta: { px: v.radius } }, ['components']);
  }

  // ── motion
  if (extras.motion.feel) add({ id: 'motion.feel', label: 'Motion character', kind: 'word', text: extras.motion.feel }, ['motion', 'overview']);
  const named = new Map(extras.motion.durations.map((d) => [d.ms, d.name]));
  brand.motion.durations.slice(0, 8).forEach((ms) => add({ id: `motion.dur.${idNum(ms)}`, label: named.has(ms) ? `Duration (${named.get(ms)})` : 'Duration', kind: 'duration', text: `${ms}ms`, meta: { ms } }, ['motion']));
  brand.motion.easings.slice(0, 5).forEach((e, i) => add({ id: `motion.ease.${i + 1}`, label: `Easing ${i + 1}`, kind: 'easing', text: e }, ['motion']));
  for (const e of extras.motion.easings.slice(0, 4)) add({ id: `motion.family.${e.family}`, label: 'Easing family in use', kind: 'word', text: e.family }, ['motion']);
  if (extras.motion.keyframes != null && extras.motion.keyframes > 0) add({ id: 'motion.keyframes', label: 'Keyframe animations', kind: 'count', text: `${extras.motion.keyframes} keyframes` }, ['motion']);

  // ── voice
  const v = extras.voice;
  if (v) {
    add({ id: 'voice.tone', label: 'Tone of the copy', kind: 'word', text: v.tone }, ['voice', 'overview']);
    if (v.pronoun) add({ id: 'voice.pronoun', label: 'Point of view', kind: 'word', text: v.pronoun }, ['voice']);
    if (v.headingStyle && v.headingStyle !== 'unknown') add({ id: 'voice.headings', label: 'Heading capitalisation', kind: 'word', text: v.headingStyle }, ['voice']);
    if (v.headingLength) add({ id: 'voice.length', label: 'Heading length', kind: 'word', text: v.headingLength }, ['voice']);
    v.ctaVerbs.slice(0, 6).forEach((c) => add({ id: `voice.cta.${c.verb}`, label: `Button verb "${c.verb}" used ${c.count} times`, kind: 'word', text: c.verb }, ['voice']));
  }

  // ── logo and brand assets
  const logo = extras.logo;
  if (logo) {
    add({ id: 'logo.width', label: 'Logo width on the page', kind: 'dimension', text: `${logo.width}px`, meta: { px: logo.width } }, ['logo']);
    add({ id: 'logo.height', label: 'Logo height on the page', kind: 'dimension', text: `${logo.height}px`, meta: { px: logo.height } }, ['logo']);
    if (logo.clearspace) {
      for (const side of ['top', 'right', 'bottom', 'left']) {
        add({ id: `logo.clear.${side}`, label: `Clear space measured at the ${side}`, kind: 'dimension', text: `${logo.clearspace[side]}px`, meta: { px: logo.clearspace[side] } }, ['logo']);
      }
    }
  }
  extras.assets.icons.filter((i) => i.size > 0).slice(0, 6).forEach((i, n) => {
    add({ id: `icon.${i.kind}.${n + 1}`, label: `${i.kind} icon size${i.format ? ` (${i.format})` : ''}`, kind: 'dimension', text: `${i.size}px`, meta: { px: i.size, kind: i.kind } }, ['logo']);
  });
  extras.assets.hints.filter((h) => !h.neutral).slice(0, 4).forEach((h, n) => {
    add({ id: `logo.hint.${n + 1}`, label: `Brand colour declared in ${h.source}`, kind: 'color', text: h.hex, swatch: h.hex }, ['logo', 'color']);
  });

  // ── accessibility
  const r = brand.roles;
  const pair = (id, label, fg, bg) => {
    if (!fg || !bg) return;
    const ratio = contrastRatio(fg, bg);
    add({ id: `contrast.${id}`, label, kind: 'ratio', text: `${ratio}:1`, meta: { fg, bg, ratio, passesAA: ratio >= 4.5 } }, id === 'text-bg' ? ['a11y', 'dos'] : ['a11y']);
  };
  pair('text-bg', 'Text on background', r.text, r.background);
  pair('primary-bg', 'Primary on background', r.primary, r.background);
  pair('white-primary', 'White on primary', '#ffffff', r.primary);
  pair('text-surface', 'Text on surface', r.text, r.surface);
  brand.a11yFailing.slice(0, 6).forEach((f, i) => {
    add({ id: `fail.${i + 1}`, label: `Failing pair on the source site (${f.fg} on ${f.bg})`, kind: 'ratio', text: `${f.ratio}:1`, meta: { fg: f.fg, bg: f.bg, ratio: f.ratio, passesAA: false } }, ['a11y']);
  });
  // The weakest pair among the role colours: the one the do-and-don't page warns about.
  const rolePairs = [];
  for (const fg of ['text', 'primary', 'secondary', 'accent']) {
    for (const bg of ['background', 'surface', 'primary']) {
      if (r[fg] && r[bg] && r[fg] !== r[bg]) rolePairs.push({ fg: r[fg], bg: r[bg], ratio: contrastRatio(r[fg], r[bg]) });
    }
  }
  rolePairs.sort((a, b) => a.ratio - b.ratio);
  if (rolePairs[0] && rolePairs[0].ratio < 4.5) {
    const w = rolePairs[0];
    add({ id: 'contrast.worst', label: `Weakest role pair (${w.fg} on ${w.bg})`, kind: 'ratio', text: `${w.ratio}:1`, meta: { fg: w.fg, bg: w.bg, ratio: w.ratio, passesAA: false } }, ['a11y', 'dos']);
  }
  add({ id: 'wcag.aa', label: 'WCAG AA minimum, normal text', kind: 'ratio', text: '4.5:1' }, ['a11y']);
  add({ id: 'wcag.aa-large', label: 'WCAG AA minimum, large text', kind: 'ratio', text: '3:1' }, ['a11y']);

  const out = { facts: {}, order: [], byChapter: Object.fromEntries(CHAPTER_IDS.map((c) => [c, []])) };
  for (const f of list) {
    if (out.facts[f.id]) continue;
    const { chapters, ...fact } = f;
    out.facts[f.id] = fact;
    out.order.push(f.id);
    for (const c of chapters) if (out.byChapter[c]) out.byChapter[c].push(f.id);
  }
  out.extras = extras;
  return out;
}

// The facts a chapter may draw on, in the shape the tool returns.
export function chapterFacts(ledger, chapter) {
  return (ledger.byChapter[chapter] || []).map((id) => {
    const f = ledger.facts[id];
    return { id, label: f.label, value: f.text };
  });
}
