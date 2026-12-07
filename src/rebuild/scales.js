// Spacing, type and radius scales inferred from the extracted values.
// Each function returns the scale plus the decisions behind it.

const nearest = (list, v) => list.reduce((best, x) => (Math.abs(x - v) < Math.abs(best - v) ? x : best), list[0]);

// ---- spacing --------------------------------------------------------------

export const SPACE_STEPS = [
  ['2xs', 0.5], ['xs', 1], ['sm', 2], ['md', 3], ['lg', 4],
  ['xl', 6], ['2xl', 8], ['3xl', 12], ['4xl', 16], ['5xl', 24],
];

export function inferSpacing({ spacingBase, spacing }) {
  // A 4px unit fits 4 and 8 px grids; odd bases (5, 6, 10) keep their own unit.
  const unit = [3, 5, 6, 10].includes(spacingBase) ? spacingBase : 4;
  const values = Object.fromEntries(SPACE_STEPS.map(([name, m]) => [name, unit * m]));
  const ladder = Object.values(values);
  const on = spacing.filter((v) => ladder.includes(v));
  const decisions = [{
    tier: 'primitive', token: 'space',
    decision: `${unit}px unit, ${SPACE_STEPS.length} steps from ${values['2xs']}px to ${values['5xl']}px`,
    why: spacingBase
      ? `The site's spacing base is ${spacingBase}px${unit === spacingBase ? '' : `, which a ${unit}px unit contains`}.`
      : 'No spacing base was extracted, so the common 4px unit is used.',
  }];
  if (spacing.length) {
    decisions.push({
      tier: 'primitive', token: 'space',
      decision: `${on.length} of ${spacing.length} extracted spacing values sit exactly on the scale`,
      why: spacing.length === on.length
        ? 'Every extracted value is already a step.'
        : `Off-scale values: ${spacing.filter((v) => !ladder.includes(v)).slice(0, 8).map((v) => `${v}px (nearest ${nearest(ladder, v)}px)`).join(', ')}.`,
    });
  }
  return { unit, values, decisions };
}

// ---- type -----------------------------------------------------------------

export const TYPE_STEPS = [['xs', -2], ['sm', -1], ['base', 0], ['lg', 1], ['xl', 2], ['2xl', 3], ['3xl', 4], ['4xl', 5], ['5xl', 6]];
export const TYPE_RATIOS = [
  [1.125, 'major second'], [1.2, 'minor third'], [1.25, 'major third'],
  [1.333, 'perfect fourth'], [1.414, 'augmented fourth'], [1.5, 'perfect fifth'],
];

const half = (v) => Math.round(v * 2) / 2;

export function inferType({ sizes }) {
  const decisions = [];
  const sorted = [...new Set(sizes)].filter((s) => s >= 8 && s <= 200).sort((a, b) => a - b);

  // Body size: the extracted size closest to 16px inside 14 to 18, else 16.
  const bodyCandidates = sorted.filter((s) => s >= 14 && s <= 18);
  const base = bodyCandidates.length ? nearest(bodyCandidates, 16) : 16;
  decisions.push({
    tier: 'primitive', token: 'fontSize.base',
    decision: `${base}px`,
    why: bodyCandidates.length
      ? `The extracted size closest to 16px between 14 and 18px.`
      : 'No body-sized text was extracted, so 16px is used.',
  });

  // Ratio: the median step between consecutive extracted sizes at or above the
  // body size, snapped to the nearest named ratio.
  const above = sorted.filter((s) => s >= base);
  const steps = [];
  for (let i = 1; i < above.length; i++) steps.push(above[i] / above[i - 1]);
  let ratio = 1.25;
  let ratioName = 'major third';
  let ratioWhy = 'Not enough extracted sizes to measure a ratio, so major third (1.25) is used.';
  if (steps.length >= 2) {
    const med = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)];
    const [r, n] = TYPE_RATIOS.reduce((best, cur) => (Math.abs(cur[0] - med) < Math.abs(best[0] - med) ? cur : best));
    ratio = r; ratioName = n;
    ratioWhy = `The median step between your ${above.length} larger sizes is ${med.toFixed(3)}, nearest to ${n}.`;
  }
  // The top step should stay near the largest size the site sets. A steep
  // ratio measured from a few headings (craigslist: 16 to 24) would otherwise
  // put 5xl at 180px. Take the largest named ratio that keeps 5xl within
  // reach of the site's own maximum (at least 72px).
  const top = Math.max(72, (sorted[sorted.length - 1] || 0) * 1.15);
  const topExp = TYPE_STEPS[TYPE_STEPS.length - 1][1];
  if (base * ratio ** topExp > top) {
    const fit = [...TYPE_RATIOS].reverse().find(([r]) => base * r ** topExp <= top) || TYPE_RATIOS[0];
    if (fit[0] < ratio) {
      ratioWhy += ` That would put 5xl at ${Math.round(base * ratio ** topExp)}px, far above the largest size on the site, so the scale steps down to ${fit[1]} (${fit[0]}).`;
      [ratio, ratioName] = fit;
    }
  }
  decisions.push({ tier: 'primitive', token: 'fontSize', decision: `${ratioName} scale (x${ratio})`, why: ratioWhy });

  // Below the body size a steep ratio collapses into the 11px floor (xs and sm
  // both 11px); small text steps gently instead.
  const below = Math.min(ratio, 1.15);
  const values = {};
  let snapped = 0;
  for (const [name, exp] of TYPE_STEPS) {
    const raw = base * (exp < 0 ? below : ratio) ** exp;
    let px = Math.max(11, exp > 0 ? Math.round(raw) : half(raw));
    const hit = sorted.find((s) => Math.abs(s - px) <= 0.75);
    if (hit && hit !== px) { px = hit; snapped++; }
    values[name] = px;
  }
  // Keep the ladder strictly increasing after snapping.
  const names = TYPE_STEPS.map(([n]) => n);
  for (let i = 1; i < names.length; i++) {
    if (values[names[i]] <= values[names[i - 1]]) values[names[i]] = values[names[i - 1]] + 1;
  }
  if (snapped) {
    decisions.push({ tier: 'primitive', token: 'fontSize', decision: `${snapped} steps snapped to extracted sizes`, why: 'A computed step within 0.75px of a size the site really uses takes that size.' });
  }

  const lineHeight = { tight: 1.2, snug: 1.35, normal: 1.5 };
  decisions.push({
    tier: 'primitive', token: 'lineHeight',
    decision: 'tight 1.2, snug 1.35, normal 1.5',
    why: 'Large text needs less leading than body text; these are the common ladder and are used by size: 3xl and up tight, xl and 2xl snug, the rest normal.',
  });
  return { base, ratio, values, lineHeight, decisions };
}

export function lineHeightFor(stepName) {
  if (['3xl', '4xl', '5xl'].includes(stepName)) return 'tight';
  if (['xl', '2xl'].includes(stepName)) return 'snug';
  return 'normal';
}

// ---- radius ---------------------------------------------------------------

export const RADIUS_NAMES = ['sm', 'md', 'lg', 'xl'];
const DEFAULT_RADII = [4, 8, 12, 16];

export function inferRadii({ radii }) {
  // Radii under 2px are hairline rounding (1px on a focus ring), not a step.
  const real = [...new Set(radii)].filter((r) => r >= 2 && r < 100).sort((a, b) => a - b);
  let picked;
  let why;
  if (real.length >= 4) {
    picked = [real[0], real[Math.round((real.length - 1) / 3)], real[Math.round(((real.length - 1) * 2) / 3)], real[real.length - 1]];
    picked = [...new Set(picked)];
    why = `Four values spread across the ${real.length} extracted radii (${real.join(', ')}px).`;
  } else if (real.length) {
    picked = [...real];
    for (const d of DEFAULT_RADII) {
      if (picked.length >= 4) break;
      if (picked.every((p) => Math.abs(p - d) >= 2)) picked.push(d);
    }
    why = `The ${real.length} extracted radii (${real.join(', ')}px), topped up with the common ladder.`;
  } else {
    picked = [...DEFAULT_RADII];
    why = 'No radii were extracted, so the common 4, 8, 12, 16px ladder is used.';
  }
  picked = [...new Set(picked)].sort((a, b) => a - b);
  while (picked.length < 4) picked.push(picked[picked.length - 1] + 4);
  picked = picked.slice(0, 4);
  const values = Object.fromEntries(RADIUS_NAMES.map((n, i) => [n, picked[i]]));
  values.full = 9999;
  return { values, decisions: [{ tier: 'primitive', token: 'radius', decision: `sm ${values.sm}, md ${values.md}, lg ${values.lg}, xl ${values.xl}, full`, why }] };
}

export function nearestRadiusName(values, px) {
  let best = 'md';
  let d = Infinity;
  for (const n of RADIUS_NAMES) {
    const diff = Math.abs(values[n] - px);
    if (diff < d) { d = diff; best = n; }
  }
  return best;
}
