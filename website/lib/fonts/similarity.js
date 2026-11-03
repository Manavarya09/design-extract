// Ranking the Google Fonts catalogue by how closely each family matches a font.
//
// A font is described by ratios of its design size, so fonts with different
// units-per-em compare fairly:
//   x          x-height / em          the biggest driver of how a size "feels"
//   h          cap height / em
//   w          average Latin advance / em (text width)
//   weights    the weights the site uses
//   cls        sans | serif | slab | mono | display | hand | unknown
//
// distance() is a weighted mean of per-feature differences, each scaled by what
// counts as a noticeable difference for that feature (about 6% of the em for
// heights, 8% for width, 300 for weight) and capped at 2 so one wild feature
// cannot hide a good match. score is 100 at distance 0 and 0 at distance 2.

import { catalogue, normName } from './catalogue.js';

export const WEIGHTS = { x: 3, h: 2, w: 3, weight: 2, cls: 3, italic: 0.5 };
const SCALE = { x: 0.06, h: 0.06, w: 0.08, weight: 300 };
const CAP = 2;

// How far apart two classes are, 0 (same) to 1.
const CLASS_GAP = {
  'sans:sans': 0, 'serif:serif': 0, 'slab:slab': 0, 'mono:mono': 0, 'display:display': 0, 'hand:hand': 0,
  'serif:slab': 0.5, 'slab:serif': 0.5, 'sans:display': 0.7, 'display:sans': 0.7, 'serif:display': 0.7, 'display:serif': 0.7,
};

const clampNorm = (diff, scale) => Math.min(Math.abs(diff) / scale, CAP);

// Class from, in order: the Google Fonts catalogue (when the font is one of its
// families), the font's fixed-pitch flag, PANOSE serif style, then the name.
export function classOf({ family, fixedPitch, panose, catalogueEntry }) {
  if (catalogueEntry) return { cls: catalogueEntry.c === 'display' ? (catalogueEntry.s || 'display') : catalogueEntry.c, known: true };
  if (fixedPitch) return { cls: 'mono', known: true };
  const style = panose && panose[0] === 2 ? panose[1] : 0;
  if (style >= 11 && style <= 15) return { cls: 'sans', known: true };
  if (style === 6) return { cls: 'slab', known: true };
  if (style >= 2 && style <= 10) return { cls: 'serif', known: true };
  const name = String(family || '');
  if (/\bmono|\bcode\b|\bconsol|courier/i.test(name)) return { cls: 'mono', known: true };
  if (/\bslab\b/i.test(name)) return { cls: 'slab', known: true };
  if (/\bsans\b|grotesk|grotesque/i.test(name)) return { cls: 'sans', known: true };
  if (/\bserif\b|\bgaramond|\bcaslon|\bbaskerville|\bdidot|\bbodoni/i.test(name)) return { cls: 'serif', known: true };
  return { cls: 'unknown', known: false };
}

// "400", "700", "100 900", "bold", "normal" -> numbers.
export function parseWeights(list) {
  const out = new Set();
  for (const raw of list || []) {
    const s = String(raw).toLowerCase().trim();
    if (s === 'normal') out.add(400);
    else if (s === 'bold') out.add(700);
    else {
      const nums = s.match(/\d+/g)?.map(Number).filter((n) => n >= 1 && n <= 1000) || [];
      if (nums.length === 2) { out.add(nums[0]); out.add(nums[1]); } else if (nums.length === 1) out.add(nums[0]);
    }
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * The comparable description of a font.
 * @param {object} p  { family, metrics (from the file), catalogueEntry, weights, italic, classHint }
 */
export function describeTarget({ family, metrics, catalogueEntry, weights, italic = false, classHint }) {
  let x; let h; let w;
  if (metrics?.unitsPerEm) {
    if (metrics.xHeight) x = metrics.xHeight / metrics.unitsPerEm;
    if (metrics.capHeight) h = metrics.capHeight / metrics.unitsPerEm;
    if (metrics.widthAvg) w = metrics.widthAvg / metrics.unitsPerEm;
  }
  if (catalogueEntry) {
    x ??= catalogueEntry.x / catalogueEntry.u;
    h ??= catalogueEntry.h / catalogueEntry.u;
    w ??= catalogueEntry.w / catalogueEntry.u;
  }
  const fromFile = classOf({ family, fixedPitch: metrics?.fixedPitch, panose: metrics?.panose, catalogueEntry });
  const cls = classHint && !fromFile.known ? { cls: classHint, known: true } : fromFile;
  const wl = parseWeights(weights);
  return {
    family, x, h, w, cls: cls.cls, clsKnown: cls.known,
    weights: wl.length ? wl : [400],
    italic: !!italic,
  };
}

function weightGap(target, cand) {
  const [lo, hi] = cand.wt;
  const gaps = target.weights.map((wt) => (wt < lo ? lo - wt : wt > hi ? wt - hi : 0));
  return gaps.reduce((a, b) => a + b, 0) / gaps.length;
}

/** { distance, parts } between a target and one catalogue entry. */
export function distance(target, cand) {
  const parts = {};
  let sum = 0;
  let total = 0;
  const add = (key, norm) => { parts[key] = norm; sum += WEIGHTS[key] * norm; total += WEIGHTS[key]; };
  if (target.x != null) add('x', clampNorm(target.x - cand.x / cand.u, SCALE.x));
  if (target.h != null) add('h', clampNorm(target.h - cand.h / cand.u, SCALE.h));
  if (target.w != null) add('w', clampNorm(target.w - cand.w / cand.u, SCALE.w));
  add('weight', clampNorm(weightGap(target, cand), SCALE.weight));
  if (target.clsKnown) {
    const cc = cand.c === 'display' ? (cand.s || 'display') : cand.c;
    add('cls', (CLASS_GAP[`${target.cls}:${cc}`] ?? 1) * 1);
  }
  if (target.italic && !cand.i) add('italic', 1);
  return { distance: total ? sum / total : CAP, parts };
}

const scoreOf = (d) => Math.max(0, Math.round(100 * (1 - d / CAP)));

function reasons(target, cand, parts) {
  const out = [];
  const pct = (a, b) => Math.abs(a - b) / b * 100;
  if (target.x != null && parts.x <= 0.5) out.push(`x-height within ${Math.max(1, Math.round(pct(cand.x / cand.u, target.x)))}%`);
  if (target.h != null && parts.h <= 0.5) out.push(`cap height within ${Math.max(1, Math.round(pct(cand.h / cand.u, target.h)))}%`);
  if (target.w != null && parts.w <= 0.5) out.push(`text width within ${Math.max(1, Math.round(pct(cand.w / cand.u, target.w)))}%`);
  const lo = cand.wt[0];
  const hi = cand.wt[1];
  if (parts.weight === 0) out.push(lo === hi ? `weight ${lo}` : `covers weights ${lo} to ${hi}`);
  if (target.clsKnown && parts.cls === 0) out.push(`same style: ${cand.c === 'display' ? cand.s || 'display' : cand.c}`);
  return out;
}

// Which candidates may be suggested at all.
function eligible(target, cand) {
  const cc = cand.c;
  if (target.cls === 'mono') return cc === 'mono';
  if (cc === 'mono') return false;
  if (target.cls === 'unknown') return cc !== 'hand' && cc !== 'display';
  if (target.cls === 'display' || target.cls === 'hand') return true;
  // Text faces: no script or decorative display families as stand-ins.
  return cc !== 'hand' && !(cc === 'display' && !cand.s);
}

/**
 * The closest catalogue families.
 * @returns {Array<{ family, score, distance, class, reasons, entry }>}
 */
export function rankAlternatives(target, { families = catalogue.families, limit = 3, exclude = [] } = {}) {
  const skip = new Set([target.family, ...exclude].map(normName));
  const scored = [];
  for (const cand of families) {
    if (skip.has(normName(cand.n)) || !eligible(target, cand)) continue;
    const { distance: d, parts } = distance(target, cand);
    // Among near ties prefer the family more sites use: a small, steady nudge.
    const nudge = 0.04 * Math.log10(Math.max(cand.p, 1)) / 4;
    scored.push({ cand, d, parts, rank: d + nudge });
  }
  scored.sort((a, b) => a.rank - b.rank || (a.cand.n < b.cand.n ? -1 : 1));
  return scored.slice(0, limit).map(({ cand, d, parts }) => ({
    family: cand.n,
    score: scoreOf(d),
    distance: Math.round(d * 1000) / 1000,
    class: cand.c === 'display' ? cand.s || 'display' : cand.c,
    reasons: reasons(target, cand, parts),
    entry: cand,
  }));
}
