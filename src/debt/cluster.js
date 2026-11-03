// Grouping near-duplicate values. Greedy and deterministic: the most used
// value in a group stays, every value within the tolerance of it joins it.

import { deltaE, toOklab } from '../check/color.js';

// OKLab dE (100 x distance). About 2 is one just-noticeable difference: #333
// and #343434 (0.4), #e5e7eb and #e5e5e5 (0.8) merge; #111 and #171717 (2.7),
// or a blue tint and a lilac tint of the same lightness (2.8), stay apart.
export const DEFAULT_DELTA_E = 2;
// Hues further apart than this never merge when both colours carry some chroma.
export const HUE_GUARD_DEG = 25;
const HUE_GUARD_CHROMA = 0.02;
// Pure white and black are the anchors of every palette: only a near-identical
// value (#fefefe) joins them, so #fafafa stays a surface of its own.
const ANCHOR_DELTA_E = 1;
// Off-grid values merge (7px into 8px, 15px into 16px); below 4px a whole pixel
// is a different value (1px hairline vs 2px), so only fractions merge there.
export const spacingTolerance = (px) => (px < 4 ? 0.5 : Math.max(1, px * 0.05));

/**
 * clusterBy(items, near) -> [{ rep, members[], count }]
 * items: [{ key, count, ... }] ; near(rep, item) -> boolean
 */
export function clusterBy(items, near) {
  const sorted = [...items].sort((a, b) => b.count - a.count || String(a.key).localeCompare(String(b.key)));
  const groups = [];
  for (const it of sorted) {
    const g = groups.find((x) => near(x.rep, it));
    if (g) { g.members.push(it); g.count += it.count; } else groups.push({ rep: it, members: [it], count: it.count });
  }
  return groups;
}

function hueOf(hex) {
  const [, a, b] = toOklab(hex);
  const chroma = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { h, chroma };
}

/** Whether two opaque colours are near-duplicates at `threshold`. */
export function nearColor(hexA, hexB, threshold = DEFAULT_DELTA_E) {
  const d = deltaE(hexA, hexB);
  const anchor = /^#(?:ffffff|000000)$/i.test(hexA) || /^#(?:ffffff|000000)$/i.test(hexB);
  if (d > (anchor ? Math.min(threshold, ANCHOR_DELTA_E) : threshold)) return false;
  const x = hueOf(hexA), y = hueOf(hexB);
  if (x.chroma >= HUE_GUARD_CHROMA && y.chroma >= HUE_GUARD_CHROMA) {
    const dh = Math.abs(x.h - y.h) % 360;
    if (Math.min(dh, 360 - dh) > HUE_GUARD_DEG) return false;
  }
  return true;
}

/** Opaque colours cluster by dE; translucent ones only merge when identical (already one key). */
export function clusterColors(items, threshold = DEFAULT_DELTA_E) {
  const opaque = items.filter((i) => i.alpha === 1);
  const translucent = items.filter((i) => i.alpha !== 1);
  const groups = clusterBy(opaque, (rep, it) => nearColor(rep.hex, it.hex, threshold));
  for (const g of groups) {
    g.maxDeltaE = Math.round(Math.max(0, ...g.members.map((m) => deltaE(g.rep.hex, m.hex))) * 10) / 10;
  }
  for (const t of translucent) groups.push({ rep: t, members: [t], count: t.count, maxDeltaE: 0 });
  return groups;
}

// Type scales step by 1-2px at text sizes (12, 13, 14, 16), so only half a
// pixel merges there; display sizes allow 3%.
export const fontSizeTolerance = (px) => Math.max(0.5, px * 0.03);

export function clusterLengths(items, tolerance = spacingTolerance) {
  return clusterBy(items, (rep, it) => Math.abs(rep.px - it.px) <= tolerance(rep.px));
}

/** Font families are merged by primary family name only (Inter vs "Inter", Inter,sans-serif). */
export function clusterFamilies(items) {
  return clusterBy(items, (rep, it) => rep.key === it.key);
}

// OKLCH hue (degrees) upper bounds for colour names. OKLCH puts pure red at
// 29, orange 55-70, yellow 95-110, green 140-150, cyan 195, blue 264,
// violet 290-300 and magenta 328.
const HUES = [
  [12, 'pink'], [38, 'red'], [80, 'orange'], [118, 'yellow'], [170, 'green'], [220, 'teal'], [275, 'blue'], [315, 'purple'], [360, 'pink'],
];

/** { family, lightness } for naming and grouping a colour: gray, red, blue... */
export function colorFamily(hex) {
  const [L, a, b] = toOklab(hex);
  const chroma = Math.hypot(a, b);
  if (chroma < 0.03) return { family: 'gray', lightness: L, chroma };
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  const name = HUES.find(([max]) => h <= max)?.[1] || 'red';
  return { family: name, lightness: L, chroma };
}

/** A proposed token name for a colour, unique within `taken`. Translucent ones get an alpha suffix. */
export function proposeColorName(hex, taken, alpha = 1) {
  const { family, lightness } = colorFamily(hex);
  const isWhite = /^#ffffff$/i.test(hex), isBlack = /^#000000$/i.test(hex);
  const step = Math.min(9, Math.max(1, Math.round((1 - lightness) * 10))) * 100;
  const base = isWhite ? '--color-white' : isBlack ? '--color-black' : `--color-${family}-${step}`;
  let name = alpha < 1 ? `${base}-a${Math.round(alpha * 100)}` : base;
  for (let n = 2; taken.has(name); n++) name = `--color-${family}-${step}-${n}`;
  taken.add(name);
  return name;
}

export function proposeLengthName(prefix, px, taken) {
  const base = `--${prefix}-${String(px).replace('.', '_')}`;
  let name = base;
  for (let n = 2; taken.has(name); n++) name = `${base}-${n}`;
  taken.add(name);
  return name;
}
