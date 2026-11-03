// Small formatting helpers for the popup. Pure, so they can be tested.

// 'https://www.stripe.com/pricing' -> 'stripe.com'
export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

// The popup can preview any web page, including localhost and staging.
export function isPreviewableUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

// Only real web pages can be saved. The server refuses private addresses too;
// this just keeps the buttons honest for chrome:// pages, files and the like.
export function isSavableUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return false;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return false;
    if (h.includes(':')) return false; // IPv6 literal
    return true;
  } catch {
    return false;
  }
}

// The address that is sent: no fragment, no credentials.
export function cleanUrl(url) {
  const u = new URL(url);
  u.hash = '';
  u.username = '';
  u.password = '';
  return u.toString();
}

function cssName(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** CSS custom properties for the preview, ready to paste. */
export function toCssVariables(preview) {
  if (!preview) return '';
  const lines = [];
  const { roles = {}, palette = [], fonts = {}, spacing = {}, radii = [], sizes = [] } = preview;
  const named = { background: roles.background, text: roles.text, primary: roles.primary, accent: roles.accent };
  const used = new Set();
  for (const [name, hex] of Object.entries(named)) {
    if (!hex) continue;
    lines.push(`  --color-${name}: ${hex};`);
    used.add(hex);
  }
  let n = 1;
  for (const p of palette) {
    if (used.has(p.hex)) continue;
    lines.push(`  --color-${n++}: ${p.hex};`);
    used.add(p.hex);
  }
  if (fonts.heading) lines.push(`  --font-heading: ${quoteFont(fonts.heading)};`);
  if (fonts.body) lines.push(`  --font-body: ${quoteFont(fonts.body)};`);
  sizes.forEach((px, i) => lines.push(`  --text-${i + 1}: ${px}px;`));
  if (spacing.base) lines.push(`  --space-base: ${spacing.base}px;`);
  radii.forEach((r, i) => lines.push(`  --radius-${i + 1}: ${r}px;`));
  return `:root {\n${lines.join('\n')}\n}\n`;
}

function quoteFont(name) {
  const clean = String(name).replace(/["\\;{}]/g, '');
  return /\s/.test(clean) ? `"${clean}"` : clean;
}

/** Hex values, one per line. */
export function toPaletteText(preview) {
  return (preview?.palette || []).map((p) => p.hex).join('\n');
}

// "42%" for 0.42, "<1%" for tiny shares, "" for zero.
export function percent(share) {
  const n = Number(share) || 0;
  if (n <= 0) return '';
  if (n < 0.01) return '<1%';
  return `${Math.round(n * 100)}%`;
}

// Short names for the tokens card.
export function tokenChips(preview) {
  if (!preview) return [];
  const chips = [];
  if (preview.spacing?.base) chips.push({ label: 'Spacing base', value: `${preview.spacing.base}px` });
  else if (preview.spacing?.scale?.length) chips.push({ label: 'Spacing', value: `${preview.spacing.scale.slice(0, 3).join(', ')}px` });
  if (preview.radii?.length) chips.push({ label: 'Radius', value: preview.radii.map((r) => `${r}px`).join(' / ') });
  if (preview.sizes?.length) chips.push({ label: 'Type sizes', value: `${preview.sizes.length}` });
  if (preview.contrast) chips.push({ label: 'Text contrast', value: `${preview.contrast.ratio}:1 ${preview.contrast.grade}` });
  return chips;
}

// The link a saved project opens at.
export function projectLink(siteBase, projectId) {
  const base = String(siteBase || '').replace(/\/$/, '');
  return `${base}/projects/view?id=${encodeURIComponent(projectId)}`;
}
