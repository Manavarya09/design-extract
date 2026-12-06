// "Use my site's motion": a site's own durations and easing, from a
// designlang reading (brand.motion in lib/brands/parse.js), set over a
// motion's controls the way "Your brand" sets a site's colours over a preview.
// Pure, so it runs in the browser and in the tests.
//
// What is taken: the easing the site uses most (not linear, not steps) goes
// to every curve control; each duration control moves to the site's duration
// nearest its tuned value. Springs are left alone: a reading has none.

import { isEasing } from './motion-math.js';

// The usable part of a reading's motion, or null when there is too little.
export function siteMotion(motion) {
  if (!motion) return null;
  const durations = [...new Set((motion.durations || []).map((d) => Math.round(Number(d.ms))).filter((ms) => ms >= 50 && ms <= 2000))].sort((a, b) => a - b);
  const curves = (motion.easings || []).filter((e) => e && isEasing(e.value) && e.value !== 'linear' && !/^linear\(/.test(e.value)).sort((a, b) => b.uses - a.uses);
  const easing = curves[0]?.value || null;
  if (!durations.length && !easing) return null;
  return { durations, easing, feel: motion.feel || null };
}

const nearest = (list, target) => list.reduce((best, n) => (Math.abs(n - target) < Math.abs(best - target) ? n : best), list[0]);
const clamp = (c, n) => Math.min(c.max, Math.max(c.min, n));

// The values to set on a motion's controls, and what was changed, in words.
export function applySiteMotion(controls, site) {
  const patch = {};
  const changed = [];
  if (!site) return { patch, changed };
  for (const c of controls || []) {
    if (c.type === 'range' && /duration/i.test(c.prop) && site.durations.length) {
      const ms = clamp(c, nearest(site.durations, c.default));
      patch[c.prop] = ms;
      if (ms !== c.default) changed.push(`${c.label} ${ms}ms`);
    } else if (c.type === 'select' && /easing/i.test(c.prop) && site.easing) {
      patch[c.prop] = site.easing;
      if (site.easing !== c.default) changed.push(c.label);
    }
  }
  // The way out is never slower than the way in.
  if (typeof patch.duration === 'number' && typeof patch.exitDuration === 'number' && patch.exitDuration > patch.duration) {
    const exit = (controls || []).find((c) => c.prop === 'exitDuration');
    const fits = site.durations.filter((ms) => ms <= patch.duration && ms >= exit.min);
    patch.exitDuration = fits.length ? fits[fits.length - 1] : clamp(exit, patch.duration);
  }
  return { patch, changed };
}
