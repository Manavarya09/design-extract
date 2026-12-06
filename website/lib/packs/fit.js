// Turns one brand reading (lib/brands) into the handful of values the pack
// preview on /packs needs: colours by part, heading and body type, and
// corners. Every value comes from the reading. Which colour plays which part
// (page, panel, text, accent) is the one thing chosen by hand per brand, in
// PICKS, because a reading lists colours by how often they are used, not by
// what they are for.

const hex = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export function luminance(h) { const c = hex(h); return c ? 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]) : 0; }
export function contrast(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

// Black or white, whichever reads better on the colour.
export const inkOn = (bg) => (contrast('#ffffff', bg) >= contrast('#000000', bg) ? '#ffffff' : '#000000');

// Buttons take the most used small corner (2 to 12px); cards take the largest
// corner up to 16px that the site uses more than once.
export function pickRadii(radii = []) {
  const small = radii.filter((r) => r.value >= 2 && r.value <= 12).sort((a, b) => b.count - a.count)[0];
  const card = radii.filter((r) => r.value >= 2 && r.value <= 16 && r.count >= 2).sort((a, b) => b.value - a.value)[0];
  const button = small ? small.value : card ? card.value : 0;
  return { button, card: card ? Math.max(card.value, button) : button };
}

// The largest heading the site sets: size, weight, and letter spacing as a
// share of the size so it scales with the preview.
export function pickHeading(typeScale = []) {
  const top = typeScale[0];
  if (!top) return { px: 48, weight: 700, tracking: 0, spacing: 'normal' };
  const ls = parseFloat(top.letterSpacing);
  return { px: top.px, weight: Number(top.weight) || 700, tracking: Number.isFinite(ls) ? Math.round((ls / top.px) * 1000) / 1000 : 0, spacing: Number.isFinite(ls) ? `${ls}px` : 'normal' };
}

// Hand-picked parts per brand. Each colour must appear in that brand's reading
// (fitBrand checks). `font` is the face shown: the site's own when it is free
// to use, otherwise a free one of the same kind, and `fontNote` says which.
export const PICKS = {
  stripe: { page: '#ffffff', panel: '#f8fafd', line: '#e5edf5', text: '#061b31', muted: '#64748d', accent: '#533afd', font: 'inter', fontNote: 'Sohne is licensed, so Inter stands in' },
  linear: { page: '#08090a', panel: '#101112', line: '#121314', text: '#f7f8f8', muted: '#8a8f98', accent: '#5e6ad2', font: 'inter', fontNote: 'Inter, the site’s own face' },
  posthog: { page: '#e5e7e0', panel: '#eeefe9', line: '#e1d7c2', text: '#23251d', muted: '#65675e', accent: '#eb9d2a', font: 'plex', fontNote: 'IBM Plex Sans, the site’s own face' },
};

export function readColours(brand) {
  const c = brand.colors || {};
  return new Set([...(c.roles || []).map((r) => r.hex), ...(c.neutrals || []).map((n) => n.hex), ...(c.backgrounds || []), ...(c.text || [])].map((h) => String(h).toLowerCase()));
}

// The weight the site gives its small headings: the 18 to 24px step it sets on
// an h3 or h4, else the display weight.
export function pickSubheading(typeScale = [], fallback = 600) {
  const step = typeScale.find((t) => t.px >= 18 && t.px <= 24 && /\bh[34]\b/.test(String(t.usedOn || '')));
  return step ? { px: step.px, weight: Number(step.weight) || fallback } : { px: 20, weight: fallback };
}

// The colour from `seen` that clears `min` against every surface by the
// smallest margin: enough to do the job, no louder. `first` wins if it already
// clears. When nothing clears, the strongest one is returned and the caller
// reports the ratio it reached.
export function pickAgainst(seen, surfaces, min, first) {
  const low = (h) => Math.min(...surfaces.map((s) => contrast(h, s)));
  if (first && low(first) >= min) return first;
  const ranked = [...seen].map((h) => [h, low(h)]).sort((a, b) => a[1] - b[1]);
  const ok = ranked.find(([, r]) => r >= min);
  return (ok || ranked.at(-1) || [first])[0];
}

export function fitBrand(brand, pick = PICKS[brand.page]) {
  if (!pick) throw new Error(`No picks for ${brand.page}`);
  const seen = readColours(brand);
  for (const part of ['page', 'panel', 'line', 'text', 'muted', 'accent']) {
    if (!seen.has(pick[part].toLowerCase())) throw new Error(`${brand.page}: ${part} ${pick[part]} is not in the reading`);
  }
  const body = (brand.typeScale || []).find((t) => t.px <= 18 && t.px >= 14);
  const surfaces = [pick.page, pick.panel];
  // Edges are drawn in the site's greys, never in one of its signal colours.
  const greys = new Set((brand.colors?.neutrals || []).map((n) => String(n.hex).toLowerCase()));
  const ink = inkOn(pick.accent);
  const heading = pickHeading(brand.typeScale);
  // Parts the sections need beyond the six picked ones, each taken from the
  // reading: a divider that shows on both surfaces, a form-field edge that
  // meets 3:1, small text that meets 4.5:1 on both surfaces, a focus ring
  // that meets 3:1, and the ink on the accent.
  const more = {
    border: pickAgainst(greys, surfaces, 1.12, pick.line),
    field: pickAgainst(greys, surfaces, 3, null),
    mutedText: pickAgainst(seen, surfaces, 4.5, pick.muted),
    ring: contrast(pick.accent, pick.page) >= 3 ? pick.accent : pick.text,
    onAccentRead: seen.has(ink) ? ink : pickAgainst(seen, [pick.accent], 21, null),
  };
  return {
    parts: more, subheading: pickSubheading(brand.typeScale, heading.weight),
    key: brand.page, name: brand.name, host: brand.host, readAt: brand.generatedAt || null,
    siteFont: brand.fonts?.[0]?.family || null, font: pick.font, fontNote: pick.fontNote,
    colours: { page: pick.page, panel: pick.panel, line: pick.line, text: pick.text, muted: pick.muted, accent: pick.accent, onAccent: inkOn(pick.accent) },
    heading: pickHeading(brand.typeScale), bodyPx: body ? body.px : 16,
    radii: pickRadii(brand.radii),
    contrast: { text: Math.round(contrast(pick.text, pick.page) * 10) / 10, button: Math.round(contrast(inkOn(pick.accent), pick.accent) * 10) / 10 },
  };
}

// What the same sections look like with nothing fitted: the stock shadcn/ui
// theme (neutral base colour, 10px radius).
export const UNFITTED = {
  key: 'none', name: 'Not fitted', host: null, readAt: null, siteFont: null, font: 'system', fontNote: 'System font',
  colours: { page: '#ffffff', panel: '#fafafa', line: '#e5e5e5', text: '#0a0a0a', muted: '#737373', accent: '#171717', onAccent: '#fafafa' },
  heading: { px: 48, weight: 700, tracking: -0.025, spacing: '-1.2px' }, bodyPx: 16, radii: { button: 8, card: 10 },
  contrast: { text: 19.8, button: 17.2 },
};
