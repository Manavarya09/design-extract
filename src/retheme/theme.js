// The target theme: a source site's design system, expressed as the values a
// repo's theme surface takes (shadcn variables, Tailwind theme keys, a radius,
// font stacks, shadows), for light and dark.
//
// It is built on the token rebuild (src/rebuild): OKLCH ramps, contrast-
// searched semantic tokens and a dark mode taken from the same ramps. Nothing
// here is guessed by a model; every value is a hex colour from the system, a
// px number, or a font name that passed the rebuild's strict pattern.

import { buildSystem } from '../rebuild/index.js';
import { luminance } from './color.js';

export const THEME_VERSION = 1;

// shadcn/ui variable -> rebuild semantic token (per mode).
export const SHADCN_MAP = {
  background: 'bg',
  foreground: 'text',
  card: 'surface',
  'card-foreground': 'text',
  popover: 'surface',
  'popover-foreground': 'text',
  primary: 'primary',
  'primary-foreground': 'on-primary',
  secondary: 'surface-muted',
  'secondary-foreground': 'text',
  muted: 'surface-muted',
  'muted-foreground': 'text-muted',
  accent: 'surface-muted',
  'accent-foreground': 'text',
  destructive: 'danger',
  'destructive-foreground': 'on-danger',
  border: 'border',
  input: 'border',
  ring: 'focus-ring',
  'chart-1': 'primary',
  'chart-2': 'accent',
  'chart-3': 'success',
  'chart-4': 'warning',
  'chart-5': 'danger',
  sidebar: 'surface',
  'sidebar-background': 'surface',
  'sidebar-foreground': 'text',
  'sidebar-primary': 'primary',
  'sidebar-primary-foreground': 'on-primary',
  'sidebar-accent': 'surface-muted',
  'sidebar-accent-foreground': 'text',
  'sidebar-border': 'border',
  'sidebar-ring': 'focus-ring',
};

export const SHADCN_VARS = Object.keys(SHADCN_MAP);

// The roles the mapping step (heuristics or the model) may assign a repo
// variable to. Every one resolves to a value in both modes.
export const ROLES = [
  'background', 'foreground', 'card', 'card-foreground', 'primary', 'primary-foreground', 'primary-hover',
  'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground',
  'destructive', 'destructive-foreground', 'success', 'warning', 'border', 'border-strong', 'ring',
  'brand-text', 'subtle',
];

const EXTRA_ROLE = {
  'primary-hover': 'primary-hover',
  success: 'success',
  warning: 'warning',
  'border-strong': 'border-strong',
  'brand-text': 'primary-text',
  subtle: 'primary-subtle',
};

const titleCase = (s) => String(s).replace(/\b([a-z])/g, (m) => m.toUpperCase());

function pickRadius(list, want) {
  if (!list?.length) return null;
  return list.reduce((best, v) => (Math.abs(v - want) < Math.abs(best - want) ? v : best), list[0]);
}

/**
 * themeFromSnapshot(snapshot, { mode, params })
 *   mode 'both' (default for light sites): generated light in the root scope, dark in .dark
 *   mode 'site': the site's own scheme in the root scope too (the default for dark sites,
 *   so a dark site makes a dark-by-default app); .dark stays dark
 */
export function themeFromSnapshot(snapshot, { mode = null, params = {} } = {}) {
  const system = buildSystem(snapshot, params);
  const roles = snapshot?.roles || {};
  const siteBg = /^#[0-9a-f]{6}$/i.test(roles.background || '') ? roles.background.toLowerCase() : null;
  const siteDark = siteBg ? luminance(siteBg) < 0.2 : false;
  const chosenMode = mode === 'both' || mode === 'site' ? mode : siteDark ? 'site' : 'both';

  const sem = { light: { ...system.resolved.light }, dark: { ...system.resolved.dark } };
  // Use the site's own page and text colours exactly in the scheme the site is in.
  const literal = (m) => {
    const fg = /^#[0-9a-f]{6}$/i.test(roles.text || '') ? roles.text.toLowerCase() : null;
    const surf = /^#[0-9a-f]{6}$/i.test(roles.surface || '') ? roles.surface.toLowerCase() : null;
    if (siteBg) sem[m].bg = siteBg;
    if (fg) sem[m].text = fg;
    if (surf && surf !== siteBg) sem[m].surface = surf;
    else if (siteBg) sem[m].surface = siteBg;
  };
  literal(siteDark ? 'dark' : 'light');

  const values = (m) => {
    const out = {};
    for (const [v, t] of Object.entries(SHADCN_MAP)) out[v] = sem[m][t];
    for (const [v, t] of Object.entries(EXTRA_ROLE)) out[v] = sem[m][t];
    return out;
  };
  const light = values('light');
  const dark = values('dark');
  const root = chosenMode === 'site' && siteDark ? dark : light;

  // Shape: shadcn reads one --radius; buttons use radius - 2px (rounded-md),
  // cards radius + 4px (rounded-xl). Prefer the measured button radius.
  const cs = snapshot?.componentStyles || {};
  const radii = (snapshot?.radii || []).filter((v) => v > 0 && v < 999);
  // A 0 reading on a site that uses rounded corners elsewhere is usually a
  // text-style link counted as a button, so it is not trusted.
  const rounded = radii.some((v) => v >= 4);
  const measured = (v) => (Number.isFinite(v) && !(v === 0 && rounded) ? v : null);
  const button = measured(cs.buttons?.radius);
  const card = measured(cs.cards?.radius);
  const input = measured(cs.inputs?.radius);
  let radius;
  let radiusWhy;
  if (button != null && button < 999 && button <= 24) { radius = button + 2; radiusWhy = `the site's buttons are ${button}px, and shadcn buttons use radius - 2px`; }
  else if (card != null && card < 999) { radius = Math.max(0, card - 4); radiusWhy = `the site's cards are ${card}px, and shadcn cards use radius + 4px`; }
  else if (radii.length) { const m = pickRadius(radii, 8); radius = m + 2; radiusWhy = `the site's most button-like radius is ${m}px`; }
  else { radius = 10; radiusWhy = 'no radius was measured, so the shadcn default is kept'; }
  radius = Math.min(32, Math.round(radius));

  const fonts = {
    sans: fontName(system.primitives.fontFamily.body),
    heading: fontName(system.primitives.fontFamily.heading),
    mono: monoOf(snapshot),
  };

  const shadows = (snapshot?.shadows || [])
    .filter((s) => s.layers?.length && !s.layers.some((l) => l.inset))
    .map((s) => s.layers.map((l) => `${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${alphaHex(l.color, l.a)}`).join(', '))
    .slice(0, 6);

  return {
    v: THEME_VERSION,
    host: system.source.host,
    url: snapshot?.url || null,
    mode: chosenMode,
    siteDark,
    root,
    light,
    dark,
    ramps: system.primitives.color,
    radius,
    radiusWhy,
    componentRadius: { button, card, input, pill: button != null && button >= 999 },
    fonts,
    shadows,
    spacingUnit: snapshot?.spacing?.base && snapshot.spacing.base <= 12 ? snapshot.spacing.base : null,
    palette: paletteOf(snapshot, system),
    contrast: system.summary,
    system,
  };
}

function alphaHex(hex, a) {
  if (a == null || a >= 1) return hex;
  return `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
}

function fontName(name) {
  if (!name || name === 'system-ui') return null;
  return titleCase(name);
}

function monoOf(snapshot) {
  const f = (snapshot?.fonts || []).find((x) => /mono|code|courier|consol/i.test(x.family));
  return f && /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,62}$/.test(f.family) ? titleCase(f.family) : null;
}

// The colours the source site actually paints, for the brand match score.
function paletteOf(snapshot, system) {
  const out = [];
  const add = (hex, weight) => { if (/^#[0-9a-f]{6}$/i.test(hex || '') && !out.some((p) => p.hex === hex)) out.push({ hex: hex.toLowerCase(), weight }); };
  const r = snapshot?.roles || {};
  add(r.background, 1); add(r.text, 1); add(r.primary, 1); add(r.surface, 0.5); add(r.secondary, 0.5); add(r.accent, 0.5);
  for (const c of (snapshot?.colors || []).slice(0, 12)) add(c.hex, 0.3);
  add(system.resolved.light.primary, 0.3);
  return out.slice(0, 16);
}

/** rem string for a px radius, written like the old value (rem or px). */
export function radiusLike(px, like) {
  const v = String(like || '').trim();
  if (/px$/.test(v)) return `${px}px`;
  const rem = Math.round((px / 16) * 1000) / 1000;
  return `${rem}rem`;
}
