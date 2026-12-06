// "Your brand": a theme for the library previews made from any designlang
// reading, with no hand-picked parts. lib/packs/fit.js needs a person to say
// which colour is the page and which the accent; this works it out, prefers
// the site's own colours, and when none of them is readable enough for a part
// it mixes the nearest one until it is, and says so. It never throws: a
// visitor's site always gets a theme, and every pair the previews draw meets
// the same ratios the fitted themes are held to.
//
// Pure, so it runs in the browser on a fresh reading.

import { contrast, luminance, inkOn, readColours, pickRadii, pickHeading, pickSubheading } from '../packs/fit.js';
import { PAIRS, FONTS } from '../packs/theme.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hexOf = (c) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, t) => { const x = rgb(a); const y = rgb(b); return hexOf(x.map((v, i) => v + (y[i] - v) * t)); };
export function saturation(h) { const [r, g, b] = rgb(h).map((v) => v / 255); const max = Math.max(r, g, b); const min = Math.min(r, g, b); return max === 0 ? 0 : (max - min) / max; }

const low = (h, surfaces) => Math.min(...surfaces.map((s) => contrast(h, s)));

// The colour from the reading that clears `min` on every surface by the
// smallest margin, or null.
function quietest(seen, surfaces, min, max = Infinity) {
  return seen.map((h) => [h, low(h, surfaces)]).filter(([, r]) => r >= min && r <= max).sort((a, b) => a[1] - b[1])[0]?.[0] || null;
}

// `from` moved toward `to` in small steps until it clears `min` on every surface.
function pushed(from, to, surfaces, min) {
  for (let t = 0; t <= 1.0001; t += 0.04) { const c = mix(from, to, Math.min(t, 1)); if (low(c, surfaces) >= min) return c; }
  return to;
}

const rem = (px) => `${Math.round((px / 16) * 10000) / 10000}rem`;

function fontFor(brand) {
  const f = brand.fonts?.[0];
  const family = f?.family || '';
  if (/\binter\b/i.test(family)) return { family: FONTS.inter.family, note: 'Inter, your site’s own face' };
  if (/plex sans/i.test(family)) return { family: FONTS.plex.family, note: 'IBM Plex Sans, your site’s own face' };
  if (f?.kind === 'serif') return { family: "ui-serif, Georgia, 'Times New Roman', serif", note: `${family} is not loaded here, so a system serif stands in` };
  if (f?.kind === 'mono') return { family: 'ui-monospace, SFMono-Regular, Menlo, monospace', note: `${family} is not loaded here, so a system monospace stands in` };
  return { family: FONTS.system.family, note: family ? `${family} is not loaded here, so your system font stands in` : 'System font' };
}

export function liveTheme(brand) {
  const seen = [...readColours(brand)].filter((h) => /^#[0-9a-f]{6}$/.test(h));
  const c = brand.colors || {};
  const adjusted = [];
  const page = /^#[0-9a-f]{6}$/.test(c.bg || '') ? c.bg : '#ffffff';
  const ink = inkOn(page);
  const greys = (c.neutrals || []).map((n) => n.hex).filter((h) => saturation(h) < 0.35);

  // Text: the colour the site sets most of its text in, when it is strong
  // enough on the page; else the strongest colour in the reading.
  const strong = (h) => contrast(h, page) >= 9 && saturation(h) < 0.6;
  let text = (c.text || []).map((h) => String(h).toLowerCase()).find(strong) || seen.filter(strong).sort((x, y) => contrast(y, page) - contrast(x, page))[0];
  if (!text) { text = ink; adjusted.push('text'); }

  // Panel: a surface a little off the page.
  let panel = quietest([...(c.backgrounds || []), ...greys].filter((h) => h !== page), [page], 1.02, 1.22);
  if (!panel || contrast(text, panel) < 7) { panel = mix(page, text, 0.04); adjusted.push('panel'); }
  const surfaces = [page, panel];

  // Accent: the site's primary, or its most used colour that is a colour.
  // The browser's own link colours are not a brand's choice.
  const stock = new Set(['#0000ee', '#0000ff', '#551a8b']);
  const roles = [...(c.roles || [])].filter((r) => !stock.has(r.hex)).sort((a, b) => (b.role === 'Primary') - (a.role === 'Primary') || (b.count || 0) - (a.count || 0)).map((r) => r.hex);
  let accent = roles.find((h) => saturation(h) >= 0.3 && contrast(h, page) >= 1.6) || seen.filter((h) => !stock.has(h) && saturation(h) >= 0.45 && contrast(h, page) >= 1.6)[0];
  // A site with no colour of its own gets its text colour as the accent.
  if (!accent) accent = text;

  let border = quietest(greys, surfaces, 1.12, 2);
  if (!border) { border = pushed(panel, text, surfaces, 1.12); adjusted.push('divider'); }
  let field = quietest(greys, surfaces, 3, 6);
  if (!field) { field = pushed(border, text, surfaces, 3); adjusted.push('field edge'); }
  let muted = quietest(seen.filter((h) => saturation(h) < 0.3), surfaces, 4.5, Math.max(4.6, contrast(text, page) - 3));
  if (!muted) { muted = pushed(mix(text, page, 0.5), text, surfaces, 4.5); adjusted.push('small text'); }
  const ring = contrast(accent, page) >= 3 ? accent : text;

  const colours = {
    background: page, foreground: text,
    card: panel, 'card-foreground': text,
    popover: panel, 'popover-foreground': text,
    primary: accent, 'primary-foreground': inkOn(accent),
    secondary: panel, 'secondary-foreground': text,
    muted: panel, 'muted-foreground': muted,
    accent: panel, 'accent-foreground': text,
    border, input: field, ring,
  };
  const checks = PAIRS.map(([label, fg, bg, min]) => {
    const ratio = Math.round(contrast(colours[fg], colours[bg]) * 100) / 100;
    return { label, fg: colours[fg], bg: colours[bg], ratio, min, pass: ratio >= min };
  });

  const radii = pickRadii(brand.radii);
  // A site whose buttons are pills keeps them.
  const pill = brand.roundness === 'pill';
  const heading = pickHeading(brand.typeScale);
  const sub = pickSubheading(brand.typeScale, heading.weight);
  const body = (brand.typeScale || []).find((t) => t.px <= 18 && t.px >= 14);
  const font = fontFor(brand);
  const shape = {
    radius: rem(radii.card),
    'button-radius': pill ? '999px' : `${radii.button}px`,
    'card-radius': `${radii.card}px`,
    'heading-size': rem(Math.min(Math.max(heading.px, 32), 72)),
    'heading-weight': String(heading.weight),
    'heading-tracking': `${Math.max(-0.06, Math.min(0.02, heading.tracking))}em`,
    'subheading-weight': String(sub.weight),
    'body-size': rem(Math.min(body ? body.px : 16, 17)),
  };
  return {
    host: brand.host, name: brand.name, readAt: brand.generatedAt || null,
    dark: luminance(page) < 0.2, fontNote: font.note, siteFont: brand.fonts?.[0]?.family || null,
    colours, shape, checks, pass: checks.every((k) => k.pass), adjusted,
    vars: { ...Object.fromEntries(Object.entries({ ...colours, ...shape }).map(([k, v]) => [`--${k}`, v])), '--font-sans': font.family },
  };
}

// The gallery slug for an address someone typed, if designlang already has a
// reading of that site on file: 'https://www.stripe.com/pricing' -> 'stripe-com'.
export function hostOf(input) {
  const s = String(input || '').trim().toLowerCase();
  if (!s) return null;
  try {
    const host = new URL(/^https?:\/\//.test(s) ? s : `https://${s}`).hostname.replace(/^www\./, '');
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : null;
  } catch { return null; }
}
export const slugOf = (host) => String(host).replace(/\./g, '-');
