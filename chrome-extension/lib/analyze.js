// Turn the raw samples a tab returns into the instant preview: palette, fonts
// and a few tokens. Pure functions, no browser APIs.
//
// This is a light version of the engine, not the engine. It uses the same
// ideas where they fit in a popup:
//   - colours are weighted by painted area, as src/extractors/colors.js does,
//     and near-identical ones are merged (OKLab distance)
//   - translucent colours are composited onto the page background and faint
//     ones dropped (src/snapshot/normalize.js)
//   - a brand colour must be chromatic, and buttons and links count extra
//   - font names are the first family, lowercased, without generic fallbacks
//   - spacing is clustered at natural breaks and a base unit is chosen from
//     the engine's candidate list (src/extractors/spacing.js, src/utils.js)
// A saved project runs the real extraction on the server and is the source
// of truth; this is the quick look before you spend a credit.

import { contrastRatio, deltaE, isChromatic, normalizeColor } from './color.js';

export const MERGE_DELTA_E = 3;          // colours closer than this are one swatch
export const MIN_COLOR_SHARE = 0.001;    // same floors as the snapshot builder
export const MIN_COLOR_COUNT = 3;
export const MAX_PALETTE = 12;

const GENERIC_FONTS = new Set([
  'sans-serif', 'serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif',
  'ui-serif', 'ui-monospace', 'ui-rounded', '-apple-system', 'blinkmacsystemfont',
  'emoji', 'math', 'fangsong',
]);

export function normalizeFont(name) {
  if (name == null) return null;
  const first = String(name).split(',')[0];
  let f = first.trim().replace(/^['"]+|['"]+$/g, '').trim().toLowerCase();
  f = f.replace(/\s+(variable|vf)$/i, '').trim();
  if (!f || GENERIC_FONTS.has(f)) return null;
  return f;
}

// 'inter' -> 'Inter', 'ibm plex sans' -> 'IBM Plex Sans' is not attempted:
// the lowercase name is what the engine stores, this is only for display.
export function displayFont(name) {
  return String(name || '').replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

const round = (n, places = 3) => { const m = 10 ** places; return Math.round(n * m) / m; };
const roundHalf = (n) => Math.round(n * 2) / 2;

// ---------------------------------------------------------------- colours

// Merge colours within MERGE_DELTA_E into the heaviest member of each group.
export function mergeColors(entries) {
  const sorted = [...entries].sort((a, b) => b.weight - a.weight || (a.hex < b.hex ? -1 : 1));
  const groups = [];
  for (const e of sorted) {
    const home = groups.find((g) => deltaE(g.hex, e.hex) < MERGE_DELTA_E);
    if (home) {
      home.weight += e.weight;
      home.count += e.count;
      home.area += e.area;
      home.text += e.text;
      home.interactive += e.interactive;
    } else {
      groups.push({ ...e });
    }
  }
  return groups;
}

function pageBackdrop(page) {
  const own = normalizeColor(page?.rootBackground, '#ffffff');
  return own || '#ffffff';
}

export function analyzeColors(samples, backdrop = '#ffffff') {
  const map = new Map();
  const bump = (hex, patch) => {
    if (!hex) return;
    const e = map.get(hex) || { hex, weight: 0, count: 0, area: 0, text: 0, interactive: 0 };
    e.count += patch.count || 0;
    e.area += patch.area || 0;
    e.text += patch.text || 0;
    e.interactive += patch.interactive || 0;
    map.set(hex, e);
  };

  let totalArea = 0, totalText = 0, totalInteractive = 0;
  for (const s of samples) {
    const bg = normalizeColor(s.bg, backdrop);
    const ink = normalizeColor(s.c, bg || backdrop);
    const area = Math.max(0, Number(s.a) || 0);
    const chars = Math.max(0, Number(s.k) || 0);
    if (bg) {
      bump(bg, { count: 1, area, interactive: s.i ? 1 : 0 });
      totalArea += area;
      if (s.i) totalInteractive += 1;
    }
    if (ink && chars > 0) {
      bump(ink, { count: 1, text: chars, interactive: 0 });
      totalText += chars;
    }
  }

  // Share = painted area, with text weighted in at a quarter so ink colours
  // can still reach the palette, as the engine does for non-background roles.
  const entries = [...map.values()].map((e) => ({
    ...e,
    weight: (totalArea ? e.area / totalArea : 0) + 0.25 * (totalText ? e.text / totalText : 0),
  }));
  const merged = mergeColors(entries)
    .filter((c) => (c.area / (totalArea || 1)) >= MIN_COLOR_SHARE || c.count >= MIN_COLOR_COUNT)
    .sort((a, b) => b.weight - a.weight || (a.hex < b.hex ? -1 : 1));

  return { colors: merged, totalArea, totalText, totalInteractive };
}

// Pick the roles the popup names: background, text, primary, accent.
export function pickRoles({ colors, totalArea, totalText, totalInteractive }, backdrop) {
  const areaShare = (c) => (totalArea ? c.area / totalArea : 0);
  const textShare = (c) => (totalText ? c.text / totalText : 0);

  const text = [...colors].filter((c) => c.text > 0).sort((a, b) => b.text - a.text)[0]?.hex || null;

  const chromatic = colors.filter((c) => isChromatic(c.hex));
  const score = (c) => areaShare(c) + 0.05 * textShare(c) + 0.5 * (totalInteractive ? c.interactive / totalInteractive : 0);
  const ranked = [...chromatic].sort((a, b) => score(b) - score(a) || (a.hex < b.hex ? -1 : 1));
  const primary = ranked[0]?.hex || null;
  const accent = ranked.find((c) => c.hex !== primary && c.hex !== text && deltaE(c.hex, primary) >= 15)?.hex || null;

  return { background: backdrop, text, primary, accent };
}

// ---------------------------------------------------------------- type

export function analyzeFonts(samples) {
  const total = new Map();
  const heading = new Map();
  let sum = 0;
  for (const s of samples) {
    const name = normalizeFont(s.ff);
    const w = Math.max(0, Number(s.k) || 0);
    if (!name || !w) continue;
    total.set(name, (total.get(name) || 0) + w);
    sum += w;
    if (s.h) heading.set(name, (heading.get(name) || 0) + w);
  }
  const families = [...total.entries()]
    .map(([family, n]) => ({ family, share: round(sum ? n / sum : 0) }))
    .sort((a, b) => b.share - a.share || (a.family < b.family ? -1 : 1));
  const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] || null;
  const body = families[0]?.family || null;
  return { families, body, heading: top(heading) || body };
}

// The type sizes in use: those carrying at least 1% of the text, in px.
export function analyzeSizes(samples) {
  const by = new Map();
  let sum = 0;
  for (const s of samples) {
    const px = Number(s.fs);
    const w = Math.max(0, Number(s.k) || 0);
    if (!Number.isFinite(px) || px < 8 || px > 128 || !w) continue;
    const r = roundHalf(px);
    by.set(r, (by.get(r) || 0) + w);
    sum += w;
  }
  return [...by.entries()].filter(([, n]) => sum && n / sum >= 0.01).map(([px]) => px).sort((a, b) => a - b);
}

// ---------------------------------------------------------------- spacing and shape

// Cluster at gaps wider than the median gap and keep the smallest of each
// cluster, as src/extractors/spacing.js does.
export function naturalBreakCluster(values) {
  if (values.length <= 2) return [...values].sort((a, b) => a - b);
  const sorted = [...values].sort((a, b) => a - b);
  const gaps = [];
  for (let i = 1; i < sorted.length; i++) gaps.push(sorted[i] - sorted[i - 1]);
  const median = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
  const clusters = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    if (gaps[i - 1] > median) clusters.push([sorted[i]]);
    else clusters[clusters.length - 1].push(sorted[i]);
  }
  return clusters.map((c) => c[0]);
}

// The engine's candidate bases, with 4 and 8 given a small head start.
export function detectScale(values) {
  if (values.length < 3) return { base: null, scale: values };
  const candidates = [2, 4, 5, 6, 7, 8, 10, 12, 16];
  const bonus = { 4: 0.04, 8: 0.04 };
  let base = null, best = 0;
  for (const b of candidates) {
    const fit = values.filter((v) => v > 0 && v % b === 0).length / values.length;
    const score = fit + (bonus[b] || 0);
    if (score > best) { best = score; base = b; }
  }
  return best >= 0.6 ? { base, scale: values } : { base: null, scale: values };
}

export function analyzeSpacing(samples) {
  const counts = new Map();
  for (const s of samples) {
    for (const raw of s.sp || []) {
      const v = Math.round(Number(raw));
      if (v > 0 && v < 500) counts.set(v, (counts.get(v) || 0) + 1);
    }
  }
  // A value seen once is noise in a popup-sized sample.
  const values = [...counts.entries()].filter(([, n]) => n >= 2).map(([v]) => v).sort((a, b) => a - b);
  // Few distinct values are already a scale; clustering is for noisy pages.
  return detectScale(values.length > 12 ? naturalBreakCluster(values) : values);
}

export function analyzeRadii(samples, limit = 4) {
  const counts = new Map();
  for (const s of samples) {
    const r = Number(s.br);
    if (!Number.isFinite(r) || r <= 0 || r > 128) continue;
    const k = roundHalf(r);
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, limit).map(([r]) => r).sort((a, b) => a - b);
}

// ---------------------------------------------------------------- the preview

export const WCAG = { aa: 4.5, aaa: 7 };

export function contrastGrade(ratio) {
  if (ratio >= WCAG.aaa) return 'AAA';
  if (ratio >= WCAG.aa) return 'AA';
  return 'Fail';
}

/**
 * page    { url, title, rootBackground, rootColor, sampled, total }
 * samples [{ bg, c, ff, fs, k, a, br, sp, i, h }]
 * Returns the preview the popup draws.
 */
export function buildPreview(page, samples) {
  const list = Array.isArray(samples) ? samples : [];
  const backdrop = pageBackdrop(page);
  const colorStats = analyzeColors(list, backdrop);
  const roles = pickRoles(colorStats, backdrop);
  if (!roles.text) {
    const root = normalizeColor(page?.rootColor, backdrop);
    if (root) roles.text = root;
  }

  const palette = colorStats.colors.slice(0, MAX_PALETTE).map((c) => ({
    hex: c.hex,
    share: round(colorStats.totalArea ? c.area / colorStats.totalArea : 0),
  }));
  // The backdrop is always part of the picture, even when no element paints it.
  if (!palette.some((p) => deltaE(p.hex, backdrop) < MERGE_DELTA_E)) {
    palette.unshift({ hex: backdrop, share: 0 });
    palette.length = Math.min(palette.length, MAX_PALETTE);
  }

  const fonts = analyzeFonts(list);
  const spacing = analyzeSpacing(list);
  const ratio = roles.text ? contrastRatio(roles.text, backdrop) : null;

  return {
    url: page?.url || null,
    title: page?.title || null,
    sampled: list.length,
    dark: contrastRatio(backdrop, '#000000') < contrastRatio(backdrop, '#ffffff'),
    roles,
    palette,
    fonts,
    sizes: analyzeSizes(list),
    spacing: { base: spacing.base, scale: spacing.scale.slice(0, 10) },
    radii: analyzeRadii(list),
    contrast: ratio == null ? null : { ratio: round(ratio, 2), grade: contrastGrade(ratio) },
  };
}

// Whether a read found enough to be worth showing.
export function isUsable(preview) {
  return !!preview && preview.sampled >= 5 && preview.palette.length >= 2;
}
