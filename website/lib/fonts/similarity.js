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
  // Families drawn first for another script (Japanese, Hebrew, Arabic...) carry
  // a Latin set as a companion; they are not what a designer reaches for.
  if (cand.sc) return false;
  const cc = cand.c;
  if (target.cls === 'mono') return cc === 'mono';
  if (cc === 'mono' || cc === 'hand') return target.cls === 'hand';
  if (target.cls === 'display') return cc === 'display' ? !target.sub || !cand.s || cand.s === target.sub : true;
  if (target.cls === 'hand') return true;
  // Text faces get text faces of the same build: sans for sans, serif or slab for serif.
  if (cc === 'display') return false;
  if (target.cls === 'sans' || target.cls === 'unknown') return cc === 'sans';
  if (target.cls === 'serif' || target.cls === 'slab') return cc === 'serif' || cc === 'slab';
  return true;
}

// Free families designers usually reach for in place of well-known commercial
// ones. Keyed by a loose form of the name. These lead the list (each still
// scored on its metrics); the metric ranking fills the rest.
export const USUAL_SUBSTITUTES = {
  sohne: ['Inter', 'Geist', 'Hanken Grotesk'],
  circular: ['DM Sans', 'Plus Jakarta Sans', 'Figtree'],
  circularsp: ['DM Sans', 'Plus Jakarta Sans', 'Figtree'],
  circularstd: ['DM Sans', 'Plus Jakarta Sans', 'Figtree'],
  airbnbcereal: ['Plus Jakarta Sans', 'DM Sans', 'Nunito Sans'],
  cereal: ['Plus Jakarta Sans', 'DM Sans', 'Nunito Sans'],
  sfpro: ['Inter', 'Geist', 'Roboto'],
  sfprotext: ['Inter', 'Geist', 'Roboto'],
  sfprodisplay: ['Inter', 'Inter Tight', 'Geist'],
  sanfrancisco: ['Inter', 'Geist', 'Roboto'],
  helvetica: ['Inter', 'Arimo', 'Hanken Grotesk'],
  helveticaneue: ['Inter', 'Arimo', 'Hanken Grotesk'],
  neuehaasgrotesk: ['Inter', 'Inter Tight', 'Hanken Grotesk'],
  neuehaasunica: ['Inter', 'Hanken Grotesk', 'Public Sans'],
  neuehaasgrotdisp: ['Inter Tight', 'Inter', 'Hanken Grotesk'],
  haasgrotdisp: ['Inter Tight', 'Inter', 'Hanken Grotesk'],
  akzidenzgrotesk: ['Inter', 'Archivo', 'Hanken Grotesk'],
  graphik: ['Inter', 'Public Sans', 'Hanken Grotesk'],
  gtamerica: ['Inter', 'Hanken Grotesk', 'Public Sans'],
  suisseintl: ['Inter', 'Hanken Grotesk', 'Geist'],
  suisse: ['Inter', 'Hanken Grotesk', 'Geist'],
  neuemontreal: ['Inter', 'Hanken Grotesk', 'Instrument Sans'],
  ppneuemontreal: ['Inter', 'Hanken Grotesk', 'Instrument Sans'],
  whyte: ['Inter', 'Hanken Grotesk', 'Geist'],
  untitledsans: ['Inter', 'Public Sans', 'Hanken Grotesk'],
  roobert: ['Inter', 'Manrope', 'Space Grotesk'],
  aktivgrotesk: ['Inter', 'Work Sans', 'Public Sans'],
  univers: ['Roboto', 'Inter', 'Public Sans'],
  frutiger: ['Noto Sans', 'Open Sans', 'Hind'],
  myriad: ['Source Sans 3', 'PT Sans', 'Open Sans'],
  myriadpro: ['Source Sans 3', 'PT Sans', 'Open Sans'],
  adobeclean: ['Source Sans 3', 'Open Sans', 'Inter'],
  segoeui: ['Open Sans', 'Noto Sans', 'Inter'],
  proximanova: ['Montserrat', 'Figtree', 'Nunito Sans'],
  gotham: ['Montserrat', 'Figtree', 'Outfit'],
  avenir: ['Nunito Sans', 'Figtree', 'Mulish'],
  avenirnext: ['Nunito Sans', 'Figtree', 'Mulish'],
  futura: ['Jost', 'League Spartan', 'Outfit'],
  futurapt: ['Jost', 'League Spartan', 'Outfit'],
  brandongrotesque: ['Josefin Sans', 'Jost', 'Raleway'],
  gtwalsheim: ['DM Sans', 'Plus Jakarta Sans', 'Outfit'],
  apercu: ['DM Sans', 'Work Sans', 'Karla'],
  sofiapro: ['Figtree', 'Plus Jakarta Sans', 'Nunito Sans'],
  basiercircle: ['DM Sans', 'Plus Jakarta Sans', 'Figtree'],
  cerapro: ['Outfit', 'Jost', 'DM Sans'],
  ttcommons: ['Figtree', 'Manrope', 'Plus Jakarta Sans'],
  ttnorms: ['Figtree', 'Manrope', 'Plus Jakarta Sans'],
  aeonik: ['Manrope', 'Plus Jakarta Sans', 'Outfit'],
  din: ['Barlow', 'Roboto', 'Rajdhani'],
  dinpro: ['Barlow', 'Roboto', 'Rajdhani'],
  dinnext: ['Barlow', 'Roboto', 'Rajdhani'],
  dincondensed: ['Barlow Condensed', 'Oswald', 'Roboto Condensed'],
  berkeleymono: ['JetBrains Mono', 'IBM Plex Mono', 'Geist Mono'],
  sfmono: ['JetBrains Mono', 'Roboto Mono', 'IBM Plex Mono'],
  operatormono: ['JetBrains Mono', 'Fira Code', 'IBM Plex Mono'],
  menlo: ['JetBrains Mono', 'Roboto Mono', 'Source Code Pro'],
  lyontext: ['Source Serif 4', 'Newsreader', 'Literata'],
  lyon: ['Source Serif 4', 'Newsreader', 'Literata'],
  lyondisplay: ['Newsreader', 'Playfair Display', 'Source Serif 4'],
  tiempos: ['Source Serif 4', 'Newsreader', 'Literata'],
  tiempostext: ['Source Serif 4', 'Newsreader', 'Literata'],
  tiemposheadline: ['Newsreader', 'Playfair Display', 'Fraunces'],
  publico: ['Source Serif 4', 'Newsreader', 'Merriweather'],
  publicotext: ['Source Serif 4', 'Newsreader', 'Merriweather'],
  freightbig: ['Playfair Display', 'Bodoni Moda', 'DM Serif Display'],
  freightbigpro: ['Playfair Display', 'Bodoni Moda', 'DM Serif Display'],
  freighttext: ['Source Serif 4', 'Crimson Pro', 'Libre Caslon Text'],
  freighttextpro: ['Source Serif 4', 'Crimson Pro', 'Libre Caslon Text'],
  freightdisplay: ['Playfair Display', 'Cormorant', 'DM Serif Display'],
  adobecaslon: ['Libre Caslon Text', 'EB Garamond', 'Crimson Pro'],
  caslon: ['Libre Caslon Text', 'EB Garamond', 'Crimson Pro'],
  adobegaramond: ['EB Garamond', 'Cormorant Garamond', 'Crimson Pro'],
  garamond: ['EB Garamond', 'Cormorant Garamond', 'Crimson Pro'],
  canela: ['Playfair Display', 'Cormorant', 'Fraunces'],
  gtsuper: ['Playfair Display', 'Fraunces', 'Newsreader'],
  recoleta: ['Fraunces', 'Young Serif', 'Playfair Display'],
  georgia: ['Gelasio', 'Source Serif 4', 'Merriweather'],
  timesnewroman: ['Tinos', 'Libre Baskerville', 'Source Serif 4'],
};

// Loose key, as src/font-intel/identify.js looseKey: no accents, case, spacing,
// style words or "variable"/"VF"/"web"/"pro"-style suffixes.
function substituteKey(name) {
  return String(name || '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b(variable|var|vf|web|webfont|std|lt|regular|book|buch|text web)\b/gi, ' ')
    .toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export function usualSubstitutes(...names) {
  for (const n of names) {
    const k = substituteKey(n);
    if (USUAL_SUBSTITUTES[k]) return USUAL_SUBSTITUTES[k];
    const shorter = k.replace(/(pro|next|display|text|sans|neue)$/, '');
    if (shorter !== k && USUAL_SUBSTITUTES[shorter]) return USUAL_SUBSTITUTES[shorter];
  }
  return null;
}

// Two families with the same metrics to a few thousandths of an em are the same
// design under two names (Heebo is Roboto with Hebrew): show only one.
function sameMetrics(a, b) {
  const r = (e, k) => e[k] / e.u;
  return ['x', 'h', 'w', 'a', 'd'].every((k) => Math.abs(r(a, k) - r(b, k)) < 0.003);
}

// A steady preference for families more sites use: designers pick a family with
// a track record over an obscure near-twin. 0 for the most used, about 0.18 at rank 1000.
const popularityCost = (p) => 0.06 * Math.log10(Math.max(p || 9999, 1));

/**
 * The closest catalogue families.
 * @param {object} target   describeTarget(...)
 * @param {object} [opts]   { families, limit, exclude, prefer: [family names that lead when they qualify] }
 * @returns {Array<{ family, score, distance, class, reasons, entry, usual? }>}
 */
export function rankAlternatives(target, { families = catalogue.families, limit = 3, exclude = [], prefer = [] } = {}) {
  const skip = new Set([target.family, ...exclude].map(normName));
  const scored = [];
  for (const cand of families) {
    if (skip.has(normName(cand.n)) || !eligible(target, cand)) continue;
    const { distance: d, parts } = distance(target, cand);
    scored.push({ cand, d, parts, rank: d + popularityCost(cand.p) });
  }
  scored.sort((a, b) => a.rank - b.rank || (a.cand.n < b.cand.n ? -1 : 1));

  const picked = [];
  const take = (s, usual) => {
    if (picked.length >= limit || picked.some((p) => p.cand === s.cand || sameMetrics(p.cand, s.cand))) return;
    picked.push({ ...s, usual });
  };
  for (const name of prefer) {
    const cand = families.find((f) => normName(f.n) === normName(name));
    if (!cand || skip.has(normName(cand.n)) || cand.sc) continue;
    const { distance: d, parts } = distance(target, cand);
    take({ cand, d, parts }, true);
  }
  for (const s of scored) take(s, false);
  return picked
    .map(({ cand, d, parts, usual }) => ({
      family: cand.n,
      score: scoreOf(d),
      distance: Math.round(d * 1000) / 1000,
      class: cand.c === 'display' ? cand.s || 'display' : cand.c,
      reasons: [...(usual ? ['a common free stand-in for this family'] : []), ...reasons(target, cand, parts)],
      entry: cand,
      ...(usual && { usual: true }),
    }))
    .sort((a, b) => b.score - a.score || (a.family < b.family ? -1 : 1));
}
