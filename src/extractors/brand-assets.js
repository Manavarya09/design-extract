// Brand assets: favicon set, app icons, manifest, and the colours a site
// publishes about itself (theme-color, manifest theme_color, Safari
// mask-icon colour, Windows tile colour).
//
// Idea taken from Dembrandt's logo/favicon/manifest capture; the colour hints
// are our own addition: a site's own metadata naming a colour is cheap,
// reliable brand-colour evidence, so extractColors() consumes
// `brandAssets.colorHints` as declared evidence.
//
// Pure: takes what the crawler collected (links, metas, parsed manifest) and
// returns a normalised record. No browser, no network.

import { parseColor, rgbToHex, rgbToHsl } from '../utils.js';

const NEUTRAL_HINTS = new Set(['#ffffff', '#000000']);

function toHex(value) {
  const parsed = parseColor(String(value || ''));
  if (!parsed || parsed.a === 0) return null;
  return rgbToHex(parsed);
}

// theme-color is very often a browser-chrome surface (white, near-black,
// grey). Only a colour with real chroma says anything about the brand.
function isNeutral(hex) {
  if (NEUTRAL_HINTS.has(hex)) return true;
  const { s, l } = rgbToHsl(parseColor(hex));
  return s < 15 || l < 8 || l > 94;
}

function sizeOf(sizes) {
  if (!sizes) return 0;
  if (/^any$/i.test(sizes)) return 1024;
  const m = String(sizes).match(/(\d+)x(\d+)/i);
  return m ? Math.max(Number(m[1]), Number(m[2])) : 0;
}

function absolute(href, base) {
  try { return new URL(href, base).toString(); } catch { return href || null; }
}

function kindOf(rel) {
  const r = String(rel || '').toLowerCase();
  if (r.includes('apple-touch-icon')) return 'apple-touch';
  if (r.includes('mask-icon')) return 'mask';
  if (r.includes('icon')) return 'favicon';
  return 'other';
}

export function extractBrandAssets(raw = {}, { baseUrl } = {}) {
  const links = Array.isArray(raw.favicons) ? raw.favicons : [];
  const metas = raw.metas || {};
  const manifest = raw.manifestJson && typeof raw.manifestJson === 'object' ? raw.manifestJson : null;
  const base = baseUrl || raw.manifest || undefined;

  const icons = links.map((l) => ({
    kind: kindOf(l.rel),
    rel: l.rel,
    href: l.href,
    size: sizeOf(l.sizes),
    type: l.type || (/\.svg(\?|$)/i.test(l.href || '') ? 'image/svg+xml' : ''),
    color: l.color || null,
  })).filter((i) => i.href);

  const manifestIcons = (manifest?.icons || []).map((i) => ({
    kind: /maskable/i.test(i.purpose || '') ? 'maskable' : 'manifest',
    rel: 'manifest',
    href: absolute(i.src, raw.manifest || base),
    size: sizeOf(i.sizes),
    type: i.type || '',
    color: null,
  })).filter((i) => i.href);

  const all = [...icons, ...manifestIcons];
  const best = (kind) => all.filter((i) => i.kind === kind).sort((a, b) => b.size - a.size)[0] || null;
  const svgIcon = all.find((i) => i.kind === 'favicon' && /svg/.test(i.type));

  // Colour hints, ordered by how directly the site claims the colour as brand.
  const hints = [];
  const add = (source, value, weight) => {
    const hex = toHex(value);
    if (hex) hints.push({ source, hex, weight, neutral: isNeutral(hex) });
  };
  const maskColor = links.find((l) => kindOf(l.rel) === 'mask' && l.color)?.color;
  add('mask-icon', maskColor, 1);
  add('msapplication-TileColor', metas['msapplication-tilecolor'], 0.9);
  add('manifest.theme_color', manifest?.theme_color, 0.9);
  add('meta.theme-color', metas['theme-color'], 0.8);
  for (const extra of raw.themeColorMedia || []) add(`meta.theme-color(${extra.media})`, extra.content, 0.5);
  add('manifest.background_color', manifest?.background_color, 0.2);
  // Logo SVG fills, strongest first: the one place a brand states its colour deliberately.
  for (const l of (raw.logoColors || []).slice(0, 4)) add('logo-svg', l.color, 0.85);

  // theme-color is often a browser-chrome surface colour; white or black
  // carries no brand information, so neutrals are kept but flagged.
  const colorHints = hints.filter((h) => !h.neutral);

  return {
    found: all.length > 0 || hints.length > 0 || !!manifest,
    favicon: best('favicon'),
    svgFavicon: svgIcon || null,
    appleTouchIcon: best('apple-touch'),
    maskIcon: best('mask'),
    manifestIcon: best('manifest') || best('maskable'),
    icons: all.slice(0, 20),
    manifest: manifest ? {
      name: manifest.name || null,
      shortName: manifest.short_name || null,
      display: manifest.display || null,
      themeColor: toHex(manifest.theme_color),
      backgroundColor: toHex(manifest.background_color),
    } : null,
    ogImage: metas['og:image'] ? absolute(metas['og:image'], base) : null,
    twitterImage: metas['twitter:image'] ? absolute(metas['twitter:image'], base) : null,
    colorHints,
    allColorHints: hints,
  };
}
