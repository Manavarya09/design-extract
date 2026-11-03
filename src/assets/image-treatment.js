// How a site treats its images, from what the page scan measured: shapes,
// corner radii, filters, overlays and duotone. Pure; no image is downloaded.

import { parseColor, rgbToHex } from '../utils.js';

const KNOWN_RATIOS = [
  [1, 1, '1:1'], [5, 4, '5:4'], [4, 3, '4:3'], [3, 2, '3:2'], [16, 10, '16:10'], [16, 9, '16:9'], [2, 1, '2:1'],
  [21, 9, '21:9'], [3, 1, '3:1'], [4, 5, '4:5'], [3, 4, '3:4'], [2, 3, '2:3'], [9, 16, '9:16'],
];

/** "16:9" for a box close to one of the usual ratios, else "1.85:1". */
export function ratioLabel(w, h, tolerance = 0.04) {
  if (!(w > 0) || !(h > 0)) return null;
  const r = w / h;
  let best = null;
  let bestDiff = Infinity;
  for (const [rw, rh, label] of KNOWN_RATIOS) {
    const diff = Math.abs(r - rw / rh) / (rw / rh);
    if (diff < bestDiff) { best = label; bestDiff = diff; }
  }
  if (best && bestDiff <= tolerance) return best;
  return r >= 1 ? `${(Math.round(r * 100) / 100)}:1` : `1:${(Math.round((1 / r) * 100) / 100)}`;
}

/** The corner shape of an image: 'square' | 'subtle' | 'soft' | 'rounded' | 'large' | 'circle'. */
export function radiusClass(radius, w, h) {
  const r = Number(radius) || 0;
  const short = Math.min(w, h);
  if (r <= 0.5) return 'square';
  if (short > 0 && r >= short / 2 - 1) return 'circle';
  if (r <= 3) return 'subtle';
  if (r <= 8) return 'soft';
  if (r <= 20) return 'rounded';
  return 'large';
}

function roleOf(img) {
  const circle = radiusClass(img.radius, img.w, img.h) === 'circle';
  if (circle && Math.max(img.w, img.h) <= 160) return 'avatar';
  if (img.tag === 'background') return 'background';
  if (img.w >= 600 && img.h >= 240 && !img.inHeader) return 'hero';
  if (img.w * img.h <= 40000) return 'thumbnail';
  return 'card';
}

const tally = (items) => {
  const m = new Map();
  for (const k of items) if (k !== null && k !== undefined && k !== '') m.set(k, (m.get(k) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

const pct = (n, total) => Number(((n / Math.max(1, total)) * 100).toFixed(1));

function filterNames(filter) {
  if (!filter || filter === 'none') return [];
  return [...String(filter).matchAll(/([a-z-]+)\(/g)].map((m) => m[1]).filter((n) => n !== 'url');
}

function colorOf(value) {
  const m = /rgba?\([^)]+\)|#[0-9a-f]{3,8}\b/i.exec(String(value || ''));
  const c = m && parseColor(m[0]);
  return c && c.a > 0 ? rgbToHex(c) : null;
}

const BLENDS = new Set(['multiply', 'screen', 'overlay', 'color', 'lighten', 'soft-light', 'hard-light', 'luminosity', 'darken', 'color-dodge', 'color-burn']);

/**
 * Duotone: a two-colour treatment of photography. Strong evidence is an SVG
 * filter with a colour table; weaker is a greyscale image under a coloured
 * blend layer.
 */
export function detectDuotone(images) {
  const evidence = [];
  const colors = new Set();
  let hits = 0;
  let strong = 0;
  for (const img of images) {
    if (img.svgFilter?.duotone) {
      strong++; hits++;
      evidence.push(`SVG filter #${img.svgFilter.id} maps the image through a colour table`);
      for (const t of [img.svgFilter.tableR, img.svgFilter.tableB]) for (const v of String(t || '').split(/\s+/).filter(Boolean)) colors.add(v);
      continue;
    }
    const grey = filterNames(img.filter).includes('grayscale') || filterNames(img.filter).includes('saturate') && /saturate\(0/.test(img.filter);
    const layer = img.overlay && BLENDS.has(img.overlay.blend) && colorOf(img.overlay.background);
    const selfBlend = BLENDS.has(img.blend) && img.blend !== 'normal';
    if (grey && (layer || selfBlend)) {
      hits++;
      evidence.push(layer ? `greyscale image under a ${img.overlay.blend} colour layer` : `greyscale image blended with ${img.blend}`);
      if (layer) colors.add(colorOf(img.overlay.background));
    }
  }
  const detected = strong >= 1 || hits >= 2;
  return {
    detected,
    confidence: detected ? (strong ? 'high' : 'medium') : 'none',
    images: hits,
    colors: [...colors].filter((c) => /^#/.test(c)).slice(0, 4),
    evidence: [...new Set(evidence)].slice(0, 4),
  };
}

/**
 * The image treatment summary.
 * Input: [{ tag, w, h, radius, fit, filter, blend, opacity, overlay, svgFilter, top, inHeader }].
 */
export function summarizeImageTreatment(images = []) {
  const list = images.filter((i) => i && i.w > 0 && i.h > 0);
  const n = list.length;
  if (!n) {
    return { count: 0, aspectRatios: [], dominantRatio: null, radii: [], radiusProfile: null, filters: [], overlays: { count: 0, pct: 0, samples: [] }, duotone: { detected: false, confidence: 'none', images: 0, colors: [], evidence: [] }, roles: {}, guidance: 'No images were found on the page.' };
  }

  const ratios = tally(list.map((i) => ratioLabel(i.w, i.h)));
  const classes = list.map((i) => radiusClass(i.radius, i.w, i.h));
  const nonAvatar = list.filter((i) => roleOf(i) !== 'avatar');
  const profileSource = (nonAvatar.length ? nonAvatar : list).map((i) => radiusClass(i.radius, i.w, i.h));
  const radiusCounts = tally(profileSource);
  const radiusProfile = radiusCounts.length ? (radiusCounts[0][1] / profileSource.length >= 0.6 ? radiusCounts[0][0] : 'mixed') : null;
  const px = tally(list.map((i) => Math.round(Number(i.radius) || 0)));
  const typical = tally(nonAvatar.filter((i) => radiusClass(i.radius, i.w, i.h) !== 'circle').map((i) => Math.round(Number(i.radius) || 0)))[0]?.[0] ?? 0;

  const filters = tally(list.flatMap((i) => filterNames(i.filter)));
  const grey = list.filter((i) => filterNames(i.filter).includes('grayscale')).length;
  const blends = tally(list.map((i) => (BLENDS.has(i.blend) ? i.blend : null)));
  const fits = tally(list.map((i) => (i.tag === 'img' ? i.fit : null)).filter((f) => f && f !== 'fill'));
  const overlays = list.filter((i) => i.overlay);
  const duotone = detectDuotone(list);
  const roles = Object.fromEntries(tally(list.map(roleOf)));

  const dominant = ratios[0]?.[0] || null;
  const guidance = [
    `${n} image${n === 1 ? '' : 's'} sampled; most are ${dominant} (${pct(ratios[0][1], n)}%)`,
    radiusProfile === 'mixed' ? 'mixed corner radii' : radiusProfile === 'square' ? 'square corners' : radiusProfile === 'circle' ? 'circular crops' : `${radiusProfile} corners (about ${typical}px)`,
    fits[0] ? `object-fit: ${fits[0][0]}` : null,
    filters[0] ? `filters: ${filters.slice(0, 3).map(([f]) => f).join(', ')}` : null,
    overlays.length ? `${overlays.length} with a colour or gradient overlay` : null,
    duotone.detected ? 'duotone treatment' : null,
  ].filter(Boolean).join('; ') + '.';

  return {
    count: n,
    aspectRatios: ratios.slice(0, 8).map(([ratio, count]) => ({ ratio, count, pct: pct(count, n) })),
    dominantRatio: dominant,
    radii: px.slice(0, 6).map(([value, count]) => ({ px: value, count, pct: pct(count, n), class: radiusClass(value, 1e6, 1e6) })),
    radiusProfile,
    typicalRadius: typical,
    circles: classes.filter((c) => c === 'circle').length,
    fit: fits.slice(0, 4).map(([value, count]) => ({ value, count })),
    filters: filters.slice(0, 6).map(([filter, count]) => ({ filter, count })),
    grayscale: { count: grey, pct: pct(grey, n) },
    blends: blends.slice(0, 4).map(([blend, count]) => ({ blend, count })),
    overlays: {
      count: overlays.length, pct: pct(overlays.length, n),
      samples: [...new Set(overlays.map((i) => i.overlay.background))].slice(0, 3),
    },
    duotone,
    roles,
    guidance,
  };
}
