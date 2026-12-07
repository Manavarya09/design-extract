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

// The site's own greys: low-chroma colours away from pure white and black.
// Their share-weighted hue and chroma become the neutral ramp, so Stripe's
// slate text stays slate and Vercel's pure greys stay pure.
const GREY_MAX_C = MIN_BRAND_CHROMA;
const TINT_MIN_C = 0.006;
export function neutralFromPalette(palette) {
  const greys = palette.filter((c) => c.C < GREY_MAX_C && c.L > 0.12 && c.L < 0.93);
  if (!greys.length) return null;
  const w = (c) => (c.share || 0) + 0.01;
  const total = greys.reduce((n, c) => n + w(c), 0);
  const tinted = greys.filter((c) => c.C >= TINT_MIN_C);
  const tintedShare = tinted.reduce((n, c) => n + w(c), 0) / total;
  if (!tinted.length || tintedShare < 0.5) return { hue: null, chroma: 0, samples: greys.map((g) => g.hex).slice(0, 6) };
  let x = 0, y = 0, cw = 0;
  for (const c of tinted) {
    x += Math.cos((c.h * Math.PI) / 180) * w(c) * c.C;
    y += Math.sin((c.h * Math.PI) / 180) * w(c) * c.C;
    cw += w(c) * c.C;
  }
  let hue = (Math.atan2(y, x) * 180) / Math.PI;
  if (hue < 0) hue += 360;
  const chroma = Math.min(0.04, cw / tinted.reduce((n, c) => n + w(c), 0));
  return { hue: Math.round(hue * 10) / 10, chroma: Math.round(chroma * 1000) / 1000, samples: tinted.map((g) => g.hex).slice(0, 6) };
}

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
  // A grey primary with a coloured secondary or accent (tailwindcss.com reads
  // as #000d1a / #1a6599): the coloured role is the brand.
  const roleBrand = ['secondary', 'accent'].map((k) => (roles[k] ? describe(roles[k]) : null)).find((c) => c && c.C >= MIN_BRAND_CHROMA);
  let monochrome = false;
  if (primary && primary.C >= MIN_BRAND_CHROMA) {
    brand = primary;
    brandWhy = 'the extracted primary role';
  } else if (!chromatic.length && roleBrand) {
    brand = roleBrand;
    brandWhy = 'the coloured secondary or accent role (the extracted primary is grey)';
  } else if (chromatic.length) {
    brand = [...chromatic].sort((a, b) => (b.C * Math.sqrt(b.share + 0.002)) - (a.C * Math.sqrt(a.share + 0.002)) || (a.hex < b.hex ? -1 : 1))[0];
    brandWhy = primary
      ? 'the most prominent saturated colour (the extracted primary is grey)'
      : 'the most prominent saturated colour (no primary role was extracted)';
  } else {
    // Monochrome (figma.com reads as black and white): the primary action is
    // the site's own ink, black on light and white on dark, as on the site.
    monochrome = true;
    const ink = [roles.text, roles.primary].map((h) => (h ? describe(h) : null)).find((c) => c && c.C < MIN_BRAND_CHROMA && c.L < 0.35);
    brand = ink || describe('#171717');
    brandWhy = `the site's own ink (${brand.hex}), because the site uses no saturated colour`;
    notes.push('The site is monochrome, so primary actions are black in light mode and white in dark mode, as on the site, and the accent uses the designlang default hue. Pass --brand to set a colour.');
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
    neutral: neutralFromPalette(palette),
    monochrome,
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
