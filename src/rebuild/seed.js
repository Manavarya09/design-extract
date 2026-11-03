// Reads a canonical snapshot (src/snapshot) into the few facts the rebuild
// needs: which colour is the brand, which hues the site already uses for
// success, warning and danger, and the raw sizes, spacing and radii.
// Everything here is a rule, so the same snapshot always gives the same seed.

import { hexToOklch, hueDistance } from './color.js';

export const DEFAULT_BRAND = '#6d4aff';
const MIN_BRAND_CHROMA = 0.05;

// Hue windows (OKLCH degrees) for the status colours.
export const STATUS_HUES = {
  success: { lo: 125, hi: 170, fallback: { h: 150, c: 0.16 } },
  warning: { lo: 60, hi: 100, fallback: { h: 80, c: 0.15 } },
  danger: { lo: 10, hi: 35, fallback: { h: 25, c: 0.19 } },
};

const inWindow = (h, { lo, hi }) => h >= lo && h <= hi;

function describe(hex, share = 0) {
  const k = hexToOklch(hex);
  return k ? { hex: hex.toLowerCase(), share, ...k } : null;
}

export function seedFromSnapshot(snapshot) {
  const snap = snapshot || {};
  const roles = snap.roles || {};
  const palette = (snap.colors || []).map((c) => describe(c.hex, c.share || 0)).filter(Boolean);
  const chromatic = palette.filter((c) => c.C >= MIN_BRAND_CHROMA);
  const notes = [];

  // Brand: the declared primary when it has colour; else the colour that is
  // both common and saturated (share weighted, chroma not allowed to dominate).
  let brand = null;
  let brandWhy = '';
  const primary = roles.primary ? describe(roles.primary) : null;
  if (primary && primary.C >= MIN_BRAND_CHROMA) {
    brand = primary;
    brandWhy = 'the extracted primary role';
  } else if (chromatic.length) {
    brand = [...chromatic].sort((a, b) => (b.C * Math.sqrt(b.share + 0.002)) - (a.C * Math.sqrt(a.share + 0.002)) || (a.hex < b.hex ? -1 : 1))[0];
    brandWhy = primary
      ? 'the most prominent saturated colour (the extracted primary is grey)'
      : 'the most prominent saturated colour (no primary role was extracted)';
  } else {
    brand = describe(DEFAULT_BRAND);
    brandWhy = 'a default, because the site uses no saturated colour';
    notes.push('The site is monochrome, so the brand ramp uses the designlang default hue. Pass --brand to set your own.');
  }

  // Accent: a declared accent or secondary with a clearly different hue.
  const distinct = (c, min) => c && c.C >= MIN_BRAND_CHROMA && hueDistance(c.h, brand.h) >= min;
  let accent = null;
  let accentWhy = '';
  for (const [key, label] of [['accent', 'the extracted accent role'], ['secondary', 'the extracted secondary role']]) {
    const c = roles[key] ? describe(roles[key]) : null;
    if (!accent && distinct(c, 25)) { accent = c; accentWhy = label; }
  }
  if (!accent) {
    const other = [...chromatic].filter((c) => distinct(c, 40))
      .sort((a, b) => (b.share - a.share) || (a.hex < b.hex ? -1 : 1))[0];
    if (other) { accent = other; accentWhy = 'the most common saturated colour with a different hue'; }
  }

  // Status colours the site already has.
  const status = {};
  for (const [name, win] of Object.entries(STATUS_HUES)) {
    const hit = chromatic
      .filter((c) => c.C >= 0.08 && inWindow(c.h, win) && c.hex !== brand.hex)
      .sort((a, b) => (b.share - a.share) || (b.C - a.C) || (a.hex < b.hex ? -1 : 1))[0];
    if (hit) status[name] = hit;
  }

  const bg = roles.background ? describe(roles.background) : null;
  const darkSite = !!bg && bg.L < 0.35;
  if (darkSite) notes.push('The site is dark by default. The light and dark modes below are both generated from the same ramps.');

  const nums = (a) => (Array.isArray(a) ? a.filter((n) => typeof n === 'number' && Number.isFinite(n)) : []);
  return {
    url: snap.finalUrl || snap.url || null,
    brand, brandWhy, accent, accentWhy, status,
    neutralHue: null,
    darkSite,
    fonts: {
      heading: roles.fontHeading || snap.fonts?.[0]?.family || null,
      body: roles.fontBody || snap.fonts?.[0]?.family || null,
    },
    sizes: nums(snap.sizes),
    spacingBase: typeof snap.spacing?.base === 'number' ? snap.spacing.base : null,
    spacing: nums(snap.spacing?.scale),
    radii: nums(snap.radii),
    componentRadii: Object.fromEntries(
      Object.entries(snap.componentStyles || {}).filter(([, v]) => typeof v?.radius === 'number').map(([k, v]) => [k, v.radius]),
    ),
    palette,
    notes,
  };
}
