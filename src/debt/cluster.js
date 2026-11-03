// Grouping near-duplicate values. Greedy and deterministic: the most used
// value in a group stays, every value within the tolerance of it joins it.

import { deltaE, toOklab } from '../check/color.js';

export const DEFAULT_DELTA_E = 4;       // OKLab dE (100 x distance); about 4 JNDs, no visible difference side by side
export const spacingTolerance = (px) => Math.max(1, px * 0.05);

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

/** Opaque colours cluster by dE; translucent ones only merge when identical (already one key). */
export function clusterColors(items, threshold = DEFAULT_DELTA_E) {
  const opaque = items.filter((i) => i.alpha === 1);
  const translucent = items.filter((i) => i.alpha !== 1);
  const groups = clusterBy(opaque, (rep, it) => deltaE(rep.hex, it.hex) <= threshold);
  for (const g of groups) {
    g.maxDeltaE = Math.round(Math.max(0, ...g.members.map((m) => deltaE(g.rep.hex, m.hex))) * 10) / 10;
  }
  for (const t of translucent) groups.push({ rep: t, members: [t], count: t.count, maxDeltaE: 0 });
  return groups;
}

export function clusterLengths(items) {
  return clusterBy(items, (rep, it) => Math.abs(rep.px - it.px) <= spacingTolerance(rep.px));
}

/** Font families are merged by primary family name only (Inter vs "Inter", Inter,sans-serif). */
export function clusterFamilies(items) {
  return clusterBy(items, (rep, it) => rep.key === it.key);
}

const HUES = [
  [15, 'red'], [45, 'orange'], [75, 'yellow'], [165, 'green'], [200, 'teal'], [265, 'blue'], [315, 'purple'], [350, 'pink'], [360, 'red'],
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

/** A proposed token name for a colour, unique within `taken`. */
export function proposeColorName(hex, taken) {
  const { family, lightness } = colorFamily(hex);
  const step = Math.min(9, Math.max(1, Math.round((1 - lightness) * 10))) * 100;
  let name = `--color-${family}-${step}`;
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
