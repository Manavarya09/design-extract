// The colour a logo sits on in the "on brand" version, and the ink that reads on it.

import { parseColor, rgbToHex, rgbToHsl } from '../utils.js';
import { luminance } from './svg-tone.js';

/** WCAG contrast ratio of two hex colours (1 to 21). */
export function contrastRatio(a, b) {
  const la = luminance(parseColor(a));
  const lb = luminance(parseColor(b));
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return Number((((hi + 0.05) / (lo + 0.05))).toFixed(2));
}

/** '#ffffff' or '#000000', whichever reads better on `bg`. */
export function inkFor(bg) {
  return contrastRatio('#ffffff', bg) >= contrastRatio('#000000', bg) ? '#ffffff' : '#000000';
}

const hexOf = (value) => {
  const c = parseColor(String(value || ''));
  return c && c.a > 0 ? rgbToHex(c) : null;
};

const isNeutral = (hex) => {
  const { s, l } = rgbToHsl(parseColor(hex));
  return s < 14 || l < 8 || l > 94;
};

/**
 * The brand background for the on-brand logo, with where it came from.
 * Order: the colours the site declares as its own (theme-color, manifest, mask
 * icon), the logo's own strongest colour, the project's primary colour, then
 * a neutral navy. Neutral colours (white, black, greys) are skipped until the
 * last resort.
 * Returns { hex, source }.
 */
export function pickBrandColor({ hints = [], logoColors = [], primary = null, accents = [] } = {}) {
  for (const h of hints) {
    const hex = hexOf(h.hex || h.color || h);
    if (hex && !isNeutral(hex)) return { hex, source: h.source || 'site metadata' };
  }
  for (const c of logoColors) {
    const hex = hexOf(c.hex || c.color || c);
    if (hex && !isNeutral(hex)) return { hex, source: 'the logo itself' };
  }
  const p = hexOf(primary);
  if (p && !isNeutral(p)) return { hex: p, source: 'the project palette' };
  // The colour the page fills its buttons and links with, by area.
  for (const a of accents) {
    const hex = hexOf(a.hex || a);
    if (hex && !isNeutral(hex)) return { hex, source: "the page's buttons and links" };
  }
  // A black-and-white brand (vercel.com) is shown on black, not on an invented colour.
  return { hex: '#000000', source: 'none found: the brand is black and white, so the plate is black', neutral: true };
}
