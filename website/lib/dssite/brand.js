// The owner's branding and theme for a docs site. Validated on the way in, so
// the stored value is always safe to put into CSS and HTML.

import { isHex } from './color.js';

export const DEFAULT_ACCENT = '#8a4fe0';   // the designlang purple
export const LIME = '#d4f56b';
export const MODES = ['system', 'light', 'dark'];

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

// Always returns a complete, valid brand object.
export function normalizeBrand(input) {
  const b = input && typeof input === 'object' ? input : {};
  return {
    brand_name: clean(b.brand_name, 40),
    tagline: clean(b.tagline, 120),
    accent: isHex(b.accent) ? b.accent.toLowerCase() : DEFAULT_ACCENT,
    mode: MODES.includes(b.mode) ? b.mode : 'system',
    footer: clean(b.footer, 140),
  };
}

// First problem with an owner's brand edit, or null. Used by the API so a bad
// accent is a clear 400 instead of being silently replaced.
export function brandProblem(input) {
  if (!input || typeof input !== 'object') return 'Brand settings must be an object.';
  if (input.accent != null && input.accent !== '' && !isHex(input.accent)) return 'The accent colour must look like #8a4fe0.';
  if (input.mode != null && !MODES.includes(input.mode)) return 'Theme must be system, light or dark.';
  for (const [k, n] of [['brand_name', 40], ['tagline', 120], ['footer', 140]]) {
    if (input[k] != null && String(input[k]).length > n) return `${k.replace('_', ' ')} is ${n} characters at most.`;
  }
  return null;
}
