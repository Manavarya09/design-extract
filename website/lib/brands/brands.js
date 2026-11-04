// The gallery brands as structured data for the /design-system/<brand> pages,
// the /design-systems hub, the sitemap, llms.txt and the markdown alternates.
// Everything here is read from the real extractions in public/gallery/<slug>/
// (the design-language markdown and the DTCG tokens). Nothing is invented: a
// section with no data is left out of the page.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

import { BRANDS, section, tableRows, hexToRgb, luminance, contrast, hsl, hueName, fontKind, parseBrand } from './parse.js';

export { BRANDS, section, tableRows, hexToRgb, luminance, contrast, hsl, hueName, fontKind, parseBrand };

const ROOTS = [
  join(process.cwd(), 'public', 'gallery'),
  join(process.cwd(), 'website', 'public', 'gallery'),
];
export function galleryRoot() {
  return ROOTS.find((r) => existsSync(r)) || ROOTS[0];
}

function readText(dir, file) {
  try { return readFileSync(join(dir, file), 'utf8'); } catch { return null; }
}

// Downloadable artefacts that exist for a brand, by format.
const DOWNLOADS = [
  ['dtcg', 'W3C DTCG tokens', 'design-tokens.json'],
  ['tailwind', 'Tailwind config (v3)', 'tailwind.config.js'],
  ['tailwind4', 'Tailwind v4 @theme', 'tailwind-v4.css'],
  ['css', 'CSS variables', 'variables.css'],
  ['shadcn', 'shadcn/ui theme', 'shadcn-theme.css'],
  ['figma', 'Figma variables', 'figma-variables.json'],
  ['design-md', 'DESIGN.md', 'DESIGN.md'],
  ['pdf', 'Brand book PDF', '.brand.pdf'],
];

let cache = null;
export function loadBrands(root = galleryRoot()) {
  if (cache && cache.root === root) return cache.list;
  const list = [];
  for (const slug of Object.keys(BRANDS)) {
    const dir = join(root, slug);
    if (!existsSync(dir)) continue;
    const md = readText(dir, `${slug}-design-language.md`);
    if (!md) continue;
    let tokens = null;
    try { tokens = JSON.parse(readText(dir, `${slug}-design-tokens.json`) || 'null'); } catch { tokens = null; }
    const files = readdirSync(dir);
    const brand = parseBrand(slug, md, tokens);
    brand.downloads = DOWNLOADS
      .map(([key, label, suffix]) => {
        const file = suffix.startsWith('.') ? `${slug}${suffix}` : `${slug}-${suffix}`;
        return files.includes(file) ? { key, label, href: `/gallery/${slug}/${file}` } : null;
      })
      .filter(Boolean);
    list.push(brand);
  }
  const good = list.filter((b) => b.valid);
  for (const b of list) b.similar = similarBrands(b, good, 4).map((x) => x.page);
  list.sort((a, b) => a.name.localeCompare(b.name));
  cache = { root, list };
  return list;
}

// Brands with a real, complete capture: the ones that get a page.
export function publishedBrands(root) {
  return loadBrands(root).filter((b) => b.valid);
}

export function getBrand(page, root) {
  return publishedBrands(root).find((b) => b.page === page) || null;
}

// How alike two brands look, 0..1, from theme, accent hue, type, roundness,
// motion feel and material. Used for "brands with a similar design".
export function similarity(a, b) {
  let s = 0;
  if (a.theme === b.theme) s += 0.3;
  if (a.colors.primary && b.colors.primary) {
    const [h1, s1] = hsl(a.colors.primary), [h2, s2] = hsl(b.colors.primary);
    const dh = Math.min(Math.abs(h1 - h2), 360 - Math.abs(h1 - h2)) / 180;
    s += 0.25 * (1 - dh) * (Math.min(s1, s2) > 0.12 ? 1 : 0.5);
  }
  if (a.typeKind === b.typeKind) s += 0.15;
  if (a.fonts[0] && b.fonts[0] && a.fonts[0].family.toLowerCase() === b.fonts[0].family.toLowerCase()) s += 0.1;
  if (a.roundness === b.roundness) s += 0.1;
  if (a.motion.feel && a.motion.feel === b.motion.feel) s += 0.05;
  if (a.material && a.material === b.material) s += 0.05;
  return Math.round(s * 1000) / 1000;
}

export function similarBrands(brand, list, n = 4) {
  return list
    .filter((b) => b.slug !== brand.slug)
    .map((b) => ({ ...b, sim: similarity(brand, b) }))
    .sort((x, y) => y.sim - x.sim || x.name.localeCompare(y.name))
    .slice(0, n);
}

// Style filters for the hub: each is a label and a predicate over a brand.
export const STYLE_FILTERS = [
  ['dark', 'Dark UI', (b) => b.theme === 'dark'],
  ['light', 'Light UI', (b) => b.theme === 'light'],
  ['pill', 'Pill-shaped controls', (b) => b.roundness === 'pill'],
  ['sharp', 'Sharp corners', (b) => b.roundness === 'sharp'],
  ['serif', 'Serif type', (b) => b.fonts.some((f) => f.kind === 'serif')],
  ['mono', 'Uses a mono font', (b) => b.fonts.some((f) => f.kind === 'mono')],
  ['blue', 'Blue accent', (b) => b.accent === 'blue'],
  ['violet', 'Purple accent', (b) => b.accent === 'violet' || b.accent === 'pink'],
  ['green', 'Green accent', (b) => b.accent === 'green' || b.accent === 'teal'],
  ['warm', 'Red, orange or yellow accent', (b) => ['red', 'orange', 'yellow'].includes(b.accent)],
  ['mono-accent', 'Black, white or grey accent', (b) => ['black', 'white', 'grey'].includes(b.accent)],
];
export function styleTags(brand) {
  return STYLE_FILTERS.filter(([, , fn]) => fn(brand)).map(([key]) => key);
}

// A short factual summary of a brand's system, written from its data.
export function brandSummary(b) {
  const parts = [];
  const font = b.fonts[0]?.family;
  parts.push(`${b.name}'s website (${b.host}) uses a ${b.theme} interface`);
  if (b.colors.primary) parts[0] += ` with ${b.colors.primary} as its primary color`;
  if (font) parts.push(`${font} as the main typeface${b.fonts[1] ? `, with ${b.fonts[1].family} alongside it` : ''}`);
  const s = parts.join(' and ') + '.';
  const extra = [];
  if (b.typeScale.length) extra.push(`${b.typeScale.length} font sizes from ${Math.min(...b.typeScale.map((t) => t.px))}px to ${Math.max(...b.typeScale.map((t) => t.px))}px`);
  if (b.spacing.length) extra.push(`${b.spacing.length} spacing values`);
  if (b.radii.length) extra.push(`${b.radii.length} corner radii`);
  return extra.length ? `${s} designlang measured ${extra.join(', ')}.` : s;
}

// Plain-language name for a theme.
export const themeLabel = (t) => (t === 'dark' ? 'dark' : 'light');
