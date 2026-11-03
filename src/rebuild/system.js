// Token architecture rebuild.
//
//   buildSystem(snapshot, params) -> system
//
// Takes a canonical snapshot (src/snapshot) and builds a three-tier system:
//
//   primitives   colour ramps (OKLCH, 50 to 950), spacing, type, radius
//   semantics    bg, surface, text, border, primary, accent, success, warning,
//                danger, each mapped to a primitive for light AND dark
//   components   button, input, card, built only from semantics and primitives
//
// Colour mappings are searched, not assumed: each text pair walks the ramp
// until it meets the contrast target, and the result is checked again in the
// contrast matrix. If a pair cannot reach its target the matrix says so; it
// is never reported as passing. No network, no clock, no randomness: the same
// snapshot and params always give the same system.

import { contrast, hexToOklch, hueDistance, oklchToHex, round } from './color.js';
import { STEPS, buildRamp, rampToObject } from './ramp.js';
import { seedFromSnapshot, STATUS_HUES, DEFAULT_BRAND } from './seed.js';
import {
  inferRadii, inferSpacing, inferType, lineHeightFor, nearestRadiusName,
} from './scales.js';

export const REBUILD_VERSION = 1;

export const DEFAULT_PARAMS = Object.freeze({
  brand: null,       // hex override for the brand colour
  hue: null,         // degrees: rotate the brand ramp (and the neutral tint with it)
  curve: 1,          // lightness curve exponent
  chroma: 1,         // multiplier on ramp chroma
  neutralTint: 1,    // multiplier on the neutral ramp's tint (0 = pure grey)
  contrast: 4.5,     // text contrast target
});

const RANGES = { curve: [0.6, 1.8], chroma: [0.2, 1.6], neutralTint: [0, 3], contrast: [3, 7] };
const UI_CONTRAST = 3;
const STRONG_TEXT = 7;

export function normalizeParams(input = {}) {
  const out = { ...DEFAULT_PARAMS };
  const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
  for (const [k, [lo, hi]] of Object.entries(RANGES)) {
    const n = num(input[k]);
    if (n != null && Number.isFinite(n)) out[k] = Math.min(hi, Math.max(lo, n));
  }
  const hue = num(input.hue);
  if (hue != null && Number.isFinite(hue)) out.hue = ((hue % 360) + 360) % 360;
  if (typeof input.brand === 'string' && /^#?[0-9a-f]{6}$/i.test(input.brand.trim())) {
    out.brand = `#${input.brand.trim().replace(/^#/, '').toLowerCase()}`;
  }
  return out;
}

const idx = (step) => STEPS.indexOf(step);
const SAFE_FONT = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/;
const safeFont = (name) => (typeof name === 'string' && SAFE_FONT.test(name.trim()) ? name.trim() : null);

function safeHost(url) {
  try { return new URL(url).hostname.replace(/[^a-z0-9.-]/gi, '').slice(0, 80) || null; } catch { return null; }
}

// Walk a ramp from `start` in `dir` (+1 darker, -1 lighter) to the first step
// that reaches `need` against every background. If none does, return the
// strongest step reached, flagged as not passing.
function walk(hexes, start, dir, bgs, need) {
  let best = null;
  for (let i = start; i >= 0 && i < hexes.length; i += dir) {
    const ratio = Math.min(...bgs.map((b) => contrast(hexes[i], b)));
    if (ratio >= need) return { idx: i, ratio, pass: true };
    if (!best || ratio > best.ratio) best = { idx: i, ratio, pass: false };
  }
  return best;
}

const fmt = (n) => n.toFixed(2);

export function buildSystem(snapshot, rawParams = {}) {
  const params = normalizeParams(rawParams);
  const seed = seedFromSnapshot(snapshot);
  const decisions = [];
  const decide = (d) => decisions.push(d);
  for (const n of seed.notes) decide({ tier: 'primitive', token: 'color', decision: 'Note', why: n });

  // ---- 1. primitives: colour ----------------------------------------------

  const ramps = {};
  const rampOpts = { curve: params.curve, chromaScale: params.chroma };

  // Brand
  let brandHex = seed.brand.hex;
  let brandWhy = seed.brandWhy;
  if (params.brand) { brandHex = params.brand; brandWhy = 'the brand colour you set'; }
  const monochrome = seed.monochrome && !params.brand;
  const brandRamp = monochrome
    // A grey ramp around the site's ink: no chroma to scale or rotate.
    ? buildRamp({ hex: brandHex, curve: params.curve })
    : buildRamp({ hex: brandHex, h: params.hue, ...rampOpts });
  ramps.brand = brandRamp;
  const brandAnchorStep = STEPS[brandRamp.anchor];
  decide({
    tier: 'primitive', token: 'color.brand',
    decision: params.hue != null || params.chroma !== 1
      ? `${brandHex} re-hued to ${brandRamp.hue} degrees around step ${brandAnchorStep}`
      : `${brandHex} placed on step ${brandAnchorStep}`,
    why: `The brand colour is ${brandWhy}. Its OKLCH lightness is closest to step ${brandAnchorStep}, so the ramp is built around it: lightness follows a ${params.curve === 1 ? 'linear' : `curve ${params.curve}`} path from ${STEPS[0]} to ${STEPS[STEPS.length - 1]}, chroma peaks at the anchor and falls away at both ends, and the hue stays at ${brandRamp.hue} degrees on every step.`
      + (params.hue == null && params.chroma === 1 ? ` The hex is kept exactly.` : ''),
  });
  const brandHue = brandRamp.hue;

  // Accent
  let accentSrc;
  if (seed.accent && !params.brand) {
    accentSrc = { hex: seed.accent.hex, why: `${seed.accentWhy} (${seed.accent.hex})` };
  } else if (monochrome) {
    const h = params.hue ?? hexToOklch(DEFAULT_BRAND).h;
    accentSrc = { hex: oklchToHex({ L: 0.55, C: 0.2, h }), why: `generated at hue ${round(h, 0)}, because the site is monochrome and has no accent of its own` };
  } else {
    const h = (brandHue + 150) % 360;
    accentSrc = { hex: oklchToHex({ L: 0.62, C: 0.15, h }), why: `generated, because no distinct accent was extracted; its hue is the brand hue plus 150 degrees (${round(h, 0)}), a split-complement that stays apart from the brand` };
  }
  ramps.accent = buildRamp({ hex: accentSrc.hex, ...rampOpts });
  decide({ tier: 'primitive', token: 'color.accent', decision: `${accentSrc.hex} on step ${STEPS[ramps.accent.anchor]}`, why: `The accent is ${accentSrc.why}.` });

  // Status colours
  for (const [name, win] of Object.entries(STATUS_HUES)) {
    const found = seed.status[name];
    const hex = found ? found.hex : oklchToHex({ L: 0.62, C: win.fallback.c, h: win.fallback.h });
    ramps[name] = buildRamp({ hex, ...rampOpts });
    decide({
      tier: 'primitive', token: `color.${name}`,
      decision: found ? `${hex} from the site` : `${hex} generated at hue ${win.fallback.h}`,
      why: found
        ? `The site already uses a ${name} colour (hue ${round(found.h, 0)}, inside ${win.lo} to ${win.hi}), so that is the anchor.`
        : `No ${name} colour was found in the ${win.lo} to ${win.hi} degree hue window, so a conventional ${name} hue is generated. Status colours keep a fixed hue so they stay recognisable.`,
    });
  }

  // Neutrals: the site's own greys when it has them (their hue and tint), else
  // the brand hue at very low chroma, so greys sit with the brand.
  const siteGrey = params.hue == null ? seed.neutral : null;
  const neutralH = siteGrey?.hue ?? brandHue;
  const neutralC = siteGrey
    ? Math.min(0.04, siteGrey.chroma * params.neutralTint)
    : Math.min(0.04, (monochrome ? 0 : 0.012) * params.neutralTint);
  const neutral = buildRamp({ h: neutralH, c: neutralC, lMax: 0.985, lMin: 0.15, curve: params.curve });
  ramps.neutral = neutral;
  decide({
    tier: 'primitive', token: 'color.neutral',
    decision: neutralC < 0.002 ? 'pure grey' : `tinted grey at hue ${round(neutralH, 1)}, chroma ${round(neutralC, 3)}`,
    why: siteGrey
      ? (siteGrey.hue == null
        ? `The site's greys (${siteGrey.samples.slice(0, 4).join(', ')}) carry no tint, so the neutral ramp is pure grey.`
        : `The neutral ramp follows the site's own greys (${siteGrey.samples.slice(0, 4).join(', ')}): hue ${round(neutralH, 0)}, chroma ${round(siteGrey.chroma, 3)}, so text and borders keep the tint the site already has.`)
      : 'No greys were extracted, so the neutral ramp carries a trace of the brand hue, which makes text and borders feel related to the brand without competing with it. Set the tint to 0 for pure grey.',
  });

  const color = {
    brand: rampToObject(ramps.brand), accent: rampToObject(ramps.accent), neutral: rampToObject(ramps.neutral),
    success: rampToObject(ramps.success), warning: rampToObject(ramps.warning), danger: rampToObject(ramps.danger),
    base: { white: '#ffffff' },
  };

  // ---- 2. primitives: scales ----------------------------------------------

  const spacing = inferSpacing(seed);
  const type = inferType(seed);
  const radii = inferRadii(seed);
  for (const d of [...spacing.decisions, ...type.decisions, ...radii.decisions]) decide(d);

  const px = (n) => `${n}px`;
  const fontStack = {
    heading: safeFont(seed.fonts.heading) || safeFont(seed.fonts.body) || 'system-ui',
    body: safeFont(seed.fonts.body) || safeFont(seed.fonts.heading) || 'system-ui',
  };
  decide({
    tier: 'primitive', token: 'fontFamily',
    decision: `heading ${fontStack.heading}, body ${fontStack.body}`,
    why: 'The extracted heading and body families. A name that is not a plain font name is dropped for system-ui rather than written into CSS.',
  });

  const primitives = {
    color,
    space: Object.fromEntries(Object.entries(spacing.values).map(([k, v]) => [k, px(v)])),
    fontSize: Object.fromEntries(Object.entries(type.values).map(([k, v]) => [k, px(v)])),
    lineHeight: { ...type.lineHeight },
    fontWeight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
    fontFamily: fontStack,
    radius: Object.fromEntries(Object.entries(radii.values).map(([k, v]) => [k, px(v)])),
  };
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), primitives);

  // ---- 3. semantics -------------------------------------------------------

  const hexes = (g) => STEPS.map((s) => color[g][String(s)]);
  const H = Object.fromEntries(['brand', 'accent', 'neutral', 'success', 'warning', 'danger'].map((g) => [g, hexes(g)]));
  const need = params.contrast;
  const ref = (group, i) => `color.${group}.${STEPS[i]}`;

  const semantics = { light: {}, dark: {} };
  const resolved = { light: {}, dark: {} };
  const set = (mode, token, path, why) => {
    semantics[mode][token] = path;
    resolved[mode][token] = get(path);
    if (why) decide({ tier: 'semantic', mode, token, decision: `${path.replace(/^color\./, '')} (${get(path)})`, why });
  };

  for (const mode of ['light', 'dark']) {
    const light = mode === 'light';
    const dir = light ? 1 : -1;               // towards stronger text
    const N = H.neutral;
    const surfaces = light
      ? { bg: ref('neutral', idx(50)), surface: 'color.base.white', 'surface-muted': ref('neutral', idx(100)) }
      : { bg: ref('neutral', idx(950)), surface: ref('neutral', idx(900)), 'surface-muted': ref('neutral', idx(800)) };
    set(mode, 'bg', surfaces.bg, light
      ? 'The page background is the lightest neutral, a soft off-white so white cards can lift off it.'
      : 'The page background is the darkest neutral. Dark mode is built from the same ramps, not by inverting colours.');
    set(mode, 'surface', surfaces.surface, light ? 'Cards and panels are pure white, one level above the page.' : 'Cards and panels sit one neutral step above the page, because in dark mode higher surfaces are lighter.');
    set(mode, 'surface-muted', surfaces['surface-muted'], 'A quieter surface for wells, table stripes and hover fills.');
    const bgs = ['bg', 'surface', 'surface-muted'].map((t) => resolved[mode][t]);

    // Text on every surface
    let strong = walk(N, light ? idx(900) : idx(100), dir, bgs, Math.max(need, STRONG_TEXT));
    let strongNeed = Math.max(need, STRONG_TEXT);
    if (!strong.pass) { strong = walk(N, light ? idx(900) : idx(100), dir, bgs, need); strongNeed = need; }
    set(mode, 'text', ref('neutral', strong.idx),
      `Body text starts at neutral ${STEPS[light ? idx(900) : idx(100)]} and moves toward ${light ? 'black' : 'white'} until it reaches ${strongNeed}:1 on bg, surface and surface-muted. Lowest ratio: ${fmt(strong.ratio)}:1${strong.pass ? '' : ' (target not reachable)'}.`);
    const muted = walk(N, light ? idx(600) : idx(400), dir, bgs, need);
    set(mode, 'text-muted', ref('neutral', muted.idx),
      `Secondary text and placeholders start at neutral ${STEPS[light ? idx(600) : idx(400)]}. They are still text, so they must reach ${need}:1 (WCAG AA) on all three surfaces. Lowest ratio: ${fmt(muted.ratio)}:1${muted.pass ? '' : ' (target not reachable)'}.`);

    // Borders
    set(mode, 'border', ref('neutral', light ? idx(200) : idx(700)), 'A decorative divider. It carries no information on its own, so WCAG does not require a ratio; it is deliberately quiet.');
    const bs = walk(N, light ? idx(400) : idx(600), dir, [resolved[mode].bg, resolved[mode].surface], UI_CONTRAST);
    set(mode, 'border-strong', ref('neutral', bs.idx),
      `The border of a control (input, secondary button) must reach ${UI_CONTRAST}:1 against what it sits on (WCAG 1.4.11). Lowest ratio: ${fmt(bs.ratio)}:1${bs.pass ? '' : ' (target not reachable)'}.`);

    // Colour roles
    const white = color.base.white;
    const black = N[idx(950)];
    for (const [role, group] of [['primary', 'brand'], ['accent', 'accent'], ['success', 'success'], ['warning', 'warning'], ['danger', 'danger']]) {
      const R = H[group];
      const anchor = ramps[group].anchor;
      const vsPageAt = (i) => Math.min(contrast(R[i], resolved[mode].bg), contrast(R[i], resolved[mode].surface));
      // Dark mode keeps the brand's own step when it already stands out on the
      // dark page; otherwise it starts one step lighter. A monochrome brand
      // flips: black on light, near-white on dark.
      const mono = role === 'primary' && monochrome;
      const start = light ? anchor : mono ? idx(100) : vsPageAt(anchor) >= UI_CONTRAST ? anchor : Math.max(anchor - 1, 0);
      // Label: white on a mid or dark fill, near-black only on a light one
      // (mint, yellow). A white label is how most brands draw their buttons,
      // so a nearby step that takes white wins over the exact step with black.
      const preferWhite = hexToOklch(R[start]).L < 0.72;
      const order = STEPS.map((_, i) => i).sort((a, b) => Math.abs(a - start) - Math.abs(b - start) || (light ? b - a : a - b));
      const label = (i) => {
        const onW = contrast(R[i], white), onB = contrast(R[i], black);
        return onW >= onB ? { token: 'color.base.white', ratio: onW } : { token: ref('neutral', idx(950)), ratio: onB };
      };
      let chosen = null;
      let bestFail = null;
      if (preferWhite) {
        for (const i of order) {
          if (Math.abs(i - start) > 2) break;
          const ratio = contrast(R[i], white), vsPage = vsPageAt(i);
          if (ratio >= need && vsPage >= UI_CONTRAST) { chosen = { i, on: { token: 'color.base.white', ratio }, vsPage }; break; }
        }
      }
      for (const i of chosen ? [] : order) {
        const on = label(i);
        const vsPage = vsPageAt(i);
        if (on.ratio >= need && vsPage >= UI_CONTRAST) { chosen = { i, on, vsPage }; break; }
        const score = Math.min(on.ratio / need, vsPage / UI_CONTRAST);
        if (!bestFail || score > bestFail.score) bestFail = { i, on, vsPage, score };
      }
      const pass = !!chosen;
      const c = chosen || bestFail;
      set(mode, role, ref(group, c.i),
        `${role === 'primary' ? 'The brand fill' : `The ${role} fill`} starts at ${group} ${STEPS[start]}${light ? '' : ' (one step lighter than in light mode, so it holds up on dark surfaces)'} and moves to the nearest step where its label reaches ${need}:1 and the fill itself reaches ${UI_CONTRAST}:1 against the page. It lands on ${STEPS[c.i]}: label ${fmt(c.on.ratio)}:1, against page ${fmt(c.vsPage)}:1${pass ? '' : ' (target not reachable)'}.`);
      set(mode, `on-${role}`, c.on.token,
        `Label colour on ${role}: ${c.on.token === 'color.base.white' ? 'white' : 'near-black'}, whichever has more contrast with the fill (${fmt(c.on.ratio)}:1).`);
      // Hover moves the way that raises contrast with the label.
      let hdir = c.on.token === 'color.base.white' ? 1 : -1;
      if (c.i + hdir < 0 || c.i + hdir >= STEPS.length) hdir = -hdir;   // black and white fills have nowhere further to go
      const hi = c.i + hdir;
      set(mode, `${role}-hover`, ref(group, hi),
        `Hover moves one step ${hdir > 0 ? 'darker' : 'lighter'} (${STEPS[hi]}), the direction that raises label contrast, so hover can never fall below the resting state.`);
      // Coloured text on a surface
      const t = walk(R, start, dir, bgs, need);
      set(mode, `${role}-text`, ref(group, t.idx),
        `${role[0].toUpperCase()}${role.slice(1)} used as text or a link starts at ${STEPS[start]} and moves toward ${light ? 'dark' : 'light'} until it reaches ${need}:1 on all three surfaces. Lowest ratio: ${fmt(t.ratio)}:1${t.pass ? '' : ' (target not reachable)'}.`);
      // Tinted background
      set(mode, `${role}-subtle`, ref(group, light ? idx(100) : idx(900)), `A quiet ${role} tint for banners and badges: ${light ? 'step 100' : 'step 900'} of the same ramp.`);
      const sub = resolved[mode][`${role}-subtle`];
      const os = walk(R, light ? idx(700) : idx(300), dir, [sub], need);
      set(mode, `on-${role}-subtle`, ref(group, os.idx),
        `Text on the ${role} tint starts at ${light ? 700 : 300} and moves toward ${light ? 'dark' : 'light'} until it reaches ${need}:1 on it. Lowest ratio: ${fmt(os.ratio)}:1${os.pass ? '' : ' (target not reachable)'}.`);
    }
    set(mode, 'focus-ring', semantics[mode].primary, 'The focus ring reuses the primary fill, which already clears 3:1 against the page and surface (WCAG 1.4.11 and 2.4.11).');
  }

  // Dark mode hue check: the same ramp is used, so hue should not move.
  const hueOf = (hex) => hexToOklch(hex);
  const hueChecks = ['primary', 'accent', 'success', 'warning', 'danger'].map((role) => {
    const l = hueOf(resolved.light[role]);
    const d = hueOf(resolved.dark[role]);
    const ref0 = ramps[role === 'primary' ? 'brand' : role].hue;
    return {
      role,
      rampHue: ref0,
      lightHue: round(l.h, 1),
      darkHue: round(d.h, 1),
      // Greys have no meaningful hue; report 0 for them.
      delta: l.C < 0.02 || d.C < 0.02 ? 0 : round(hueDistance(l.h, d.h), 1),
    };
  });
  decide({
    tier: 'semantic', token: 'dark mode',
    decision: 'Same ramps, different steps',
    why: `Dark mode picks different steps from the same ramps instead of inverting colours, so hue is preserved. The largest hue shift between a role in light and dark is ${Math.max(...hueChecks.map((h) => h.delta))} degrees.`,
  });

  // ---- 4. components ------------------------------------------------------

  const radiusFor = (kind, fallback) => {
    const px0 = seed.componentRadii[kind];
    return px0 != null ? nearestRadiusName(radii.values, px0) : fallback;
  };
  const rBtn = radiusFor('buttons', 'md');
  const rInput = radiusFor('inputs', 'md');
  const rCard = radiusFor('cards', 'lg');
  const sem = (t) => ({ type: 'color', ref: `semantic.${t}` });
  const prim = (type, path) => ({ type, ref: `primitive.${path}` });
  const components = {
    button: {
      primary: {
        bg: sem('primary'), fg: sem('on-primary'), 'bg-hover': sem('primary-hover'),
        radius: prim('dimension', `radius.${rBtn}`), 'padding-x': prim('dimension', 'space.lg'), 'padding-y': prim('dimension', 'space.sm'),
        'font-size': prim('dimension', 'fontSize.base'), 'font-weight': prim('fontWeight', 'fontWeight.semibold'),
      },
      secondary: {
        bg: sem('surface'), fg: sem('text'), border: sem('border-strong'), 'bg-hover': sem('surface-muted'),
        radius: prim('dimension', `radius.${rBtn}`), 'padding-x': prim('dimension', 'space.lg'), 'padding-y': prim('dimension', 'space.sm'),
        'font-size': prim('dimension', 'fontSize.base'), 'font-weight': prim('fontWeight', 'fontWeight.semibold'),
      },
    },
    input: {
      bg: sem('surface'), fg: sem('text'), placeholder: sem('text-muted'), border: sem('border-strong'), 'border-focus': sem('focus-ring'),
      radius: prim('dimension', `radius.${rInput}`), 'padding-x': prim('dimension', 'space.md'), 'padding-y': prim('dimension', 'space.sm'),
      'font-size': prim('dimension', 'fontSize.base'),
    },
    card: {
      bg: sem('surface'), fg: sem('text'), 'fg-muted': sem('text-muted'), border: sem('border'),
      radius: prim('dimension', `radius.${rCard}`), padding: prim('dimension', 'space.xl'),
    },
  };
  decide({
    tier: 'component', token: 'button, input, card',
    decision: `radii ${rBtn} / ${rInput} / ${rCard}`,
    why: 'Components hold no raw values. Every colour is a semantic token, so a component can never be off-contrast on its own; every size is a primitive. Radii follow the radius each component measured on the site (nearest step), falling back to md for controls and lg for cards.',
  });
  decide({
    tier: 'component', token: 'button.padding',
    decision: `${primitives.space.lg} x ${primitives.space.sm}`,
    why: 'Horizontal padding is two vertical steps, which with the body line height gives a control of about 40px, above the 24px minimum target size in WCAG 2.2.',
  });

  // ---- 5. contrast matrix -------------------------------------------------

  const matrix = { light: [], dark: [] };
  for (const mode of ['light', 'dark']) {
    const r = resolved[mode];
    const add = (group, fg, bg, fgHex, bgHex, required, note = '') => {
      const ratio = contrast(fgHex, bgHex);
      const isText = group !== 'ui';
      matrix[mode].push({
        group, fg, bg, fgHex, bgHex, ratio: round(ratio, 2), required,
        pass: round(ratio, 2) >= required,
        level: !isText ? (ratio >= 3 ? 'AA' : 'fail') : ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA large' : 'fail',
        note,
      });
    };
    const text = (fg, bg, req = need) => add('text', fg, bg, r[fg], r[bg], req);
    for (const s of ['bg', 'surface', 'surface-muted']) { text('text', s); text('text-muted', s); }
    for (const role of ['primary', 'accent', 'success', 'warning', 'danger']) {
      text(`on-${role}`, role);
      text(`on-${role}`, `${role}-hover`);
      for (const s of ['bg', 'surface', 'surface-muted']) text(`${role}-text`, s);
      text(`on-${role}-subtle`, `${role}-subtle`);
      add('ui', role, 'bg', r[role], r.bg, UI_CONTRAST, 'fill against page');
      add('ui', role, 'surface', r[role], r.surface, UI_CONTRAST, 'fill against surface');
    }
    add('ui', 'border-strong', 'bg', r['border-strong'], r.bg, UI_CONTRAST, 'control border');
    add('ui', 'border-strong', 'surface', r['border-strong'], r.surface, UI_CONTRAST, 'control border');
    add('ui', 'focus-ring', 'bg', r['focus-ring'], r.bg, UI_CONTRAST, 'focus indicator');
    add('ui', 'focus-ring', 'surface', r['focus-ring'], r.surface, UI_CONTRAST, 'focus indicator');
    // The component tokens, checked as a component would use them.
    const c = (path) => r[path.ref.replace(/^semantic\./, '')];
    add('component', 'button.primary.fg', 'button.primary.bg', c(components.button.primary.fg), c(components.button.primary.bg), need);
    add('component', 'button.secondary.fg', 'button.secondary.bg', c(components.button.secondary.fg), c(components.button.secondary.bg), need);
    add('component', 'input.fg', 'input.bg', c(components.input.fg), c(components.input.bg), need);
    add('component', 'input.placeholder', 'input.bg', c(components.input.placeholder), c(components.input.bg), need);
    add('component', 'card.fg', 'card.bg', c(components.card.fg), c(components.card.bg), need);
    add('component', 'card.fg-muted', 'card.bg', c(components.card['fg-muted']), c(components.card.bg), need);
  }
  const tally = (m) => ({ pass: matrix[m].filter((p) => p.pass).length, total: matrix[m].length });
  const summary = { light: tally('light'), dark: tally('dark') };
  summary.allPass = summary.light.pass === summary.light.total && summary.dark.pass === summary.dark.total;

  return {
    kind: 'designlang.system',
    v: REBUILD_VERSION,
    source: { url: seed.url, host: safeHost(seed.url) },
    params,
    primitives,
    semantics,
    resolved,
    components,
    matrix,
    summary,
    checks: { darkHue: hueChecks },
    decisions,
  };
}

// Concrete value of a component token for a mode.
export function resolveComponentRef(system, mode, leaf) {
  if (leaf.ref.startsWith('semantic.')) return system.resolved[mode][leaf.ref.slice('semantic.'.length)];
  return leaf.ref.slice('primitive.'.length).split('.').reduce((o, k) => (o == null ? o : o[k]), system.primitives);
}

export { lineHeightFor };
