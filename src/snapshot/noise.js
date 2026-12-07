// Thresholds and noise rules from the diff algorithm (plan section 6.2/6.3).
// Kept in one place so each rule has one name and one unit test.

import { deltaE } from './color.js';

export const COLOR = {
  equal: 1.0,          // dE below this is the same colour
  tweak: 3.0,          // [equal, tweak) is a tweak
  changed: 10,         // [tweak, changed) is a change; at or above, or unmatched, is add/remove
  tweakMinShare: 0.005,  // a tweak is only reported for a role colour or a share >= 0.5%
  addRemoveMinShare: 0.005,
  addRemoveMinCount: 5,
};

export const FONT = { minShare: 0.02 };           // font set add/remove needs a >= 2% share
export const LENGTH = { absPx: 1, rel: 0.03 };    // equal if |a-b| <= max(1px, 3%)
export const SPACING = { minUnmatched: 2 };       // one stray spacing value is held back
export const SHADOW = { axisPx: 1, colorDe: 3, alpha: 0.05, pairMax: 12, minUses: 2 };
export const MOTION = { absMs: 20, rel: 0.10 };
// A component type seen only once or twice is incidental (a stray input, a
// cookie banner), so it appearing or vanishing is not a design change.
export const COMPONENT = { abs: 1, rel: 0.10, minPresence: 3 };

export const WEIGHTS = { colors: 0.35, type: 0.25, spacing: 0.15, shape: 0.15, motion: 0.05, components: 0.05 };

export const ROLE_COLORS = ['primary', 'secondary', 'accent', 'text', 'background'];

export const SEVERITY_RANK = { none: 0, patch: 1, minor: 2, major: 3 };

export function maxSeverity(list) {
  let best = 'none';
  for (const s of list) if (SEVERITY_RANK[s] > SEVERITY_RANK[best]) best = s;
  return best;
}

export function lengthsEqual(a, b) {
  return Math.abs(a - b) <= Math.max(LENGTH.absPx, LENGTH.rel * Math.max(Math.abs(a), Math.abs(b)));
}

export function durationsEqual(a, b) {
  return Math.abs(a - b) <= Math.max(MOTION.absMs, MOTION.rel * Math.max(a, b));
}

export function countsEqual(a, b) {
  return Math.abs(a - b) <= Math.max(COMPONENT.abs, COMPONENT.rel * Math.max(a, b));
}

// Two shadows are equal when the layer count matches and every layer is within
// 1 px on each axis with a colour within dE 3 (and a close alpha).
export function shadowsEqual(a, b) {
  const d = shadowDistance(a, b);
  return d != null && d.within;
}

// Returns null when the layer counts differ. `total` sums the geometry gaps.
export function shadowDistance(a, b) {
  const la = a.layers || [], lb = b.layers || [];
  if (la.length !== lb.length) return null;
  let total = 0, within = true;
  for (let i = 0; i < la.length; i++) {
    const p = la[i], q = lb[i];
    for (const k of ['x', 'y', 'blur', 'spread']) {
      const gap = Math.abs((p[k] || 0) - (q[k] || 0));
      total += gap;
      if (gap > SHADOW.axisPx) within = false;
    }
    const de = deltaE(p.color, q.color);
    if (!(de < SHADOW.colorDe)) within = false;
    if (Math.abs((p.a ?? 1) - (q.a ?? 1)) > SHADOW.alpha) within = false;
    if (!(de < SHADOW.colorDe)) total += 4;
  }
  return { within, total };
}

// A palette colour is noise when it covers almost nothing and barely appears.
export function isMeaningfulColor({ share = 0, count = 0 }) {
  return share >= COLOR.addRemoveMinShare || count >= COLOR.addRemoveMinCount;
}
