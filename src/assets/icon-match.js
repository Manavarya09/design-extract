// Match icons against the bundled library signature sets.
//
// Each icon is signed (icon-signature.js) and compared with every icon of every
// library: a cheap density histogram ranks the candidates, then the closest
// few are compared point by point. An icon is an "exact" match when its
// distance is within sampling noise (same shape, whatever the markup), "close"
// when it is a version or two away.
//
// A site rarely uses one library for every icon, and generic shapes (plus,
// x, check) are drawn identically in several libraries, so the library verdict
// is a vote: each icon splits one vote between the libraries that drew it
// equally well, and the site's own stroke width and cap style break ties.

import { LIBRARY_IDS, LOADERS } from './signatures/index.js';
import { chamfer, coarseDistance, coarseOf, signatureFromBase64 } from './icon-signature.js';

export const EXACT = 0.015;
export const CLOSE = 0.03;
const SHORTLIST = 40;

// Shapes every library draws alike (a chevron is a chevron): an exact match to
// one of these says little about which library a site uses.
const GENERIC = /^(chevron|angle|caret|arrow|arrows?-|plus|add|minus|remove|x|x-mark|xmark|close|check|checkmark|done|play|pause|stop|circle|dot|square|ellipsis|more|dots|menu|bars|hamburger|line|horizontal-rule|equals|slash|triangle)(\b|-|_|$)/i;
export const isGenericShape = (name) => GENERIC.test(String(name || ''));

/** 0..100 from a distance: 100 identical, 0 at 0.06 of the icon size away or more. */
export function similarityOf(d) {
  return Math.max(0, Math.min(100, Math.round((1 - d / 0.06) * 100)));
}

export function tierOf(d) {
  if (d <= EXACT) return 'exact';
  if (d <= CLOSE) return 'close';
  return 'none';
}

/** Turn a loaded library module (the generated data) into a searchable index. */
export function indexLibrary(data) {
  const icons = data.icons.map((line) => {
    const [name, vi, b64, aliases] = line.split('|');
    const sig = signatureFromBase64(b64);
    return {
      name, variant: data.variants[Number(vi)], aliases: aliases ? aliases.split(',') : [],
      sig, coarse: coarseOf(sig),
    };
  });
  return { id: data.id, name: data.name, url: data.url, license: data.license, version: data.version, defaults: data.defaults, icons };
}

const cache = new Map();

/** The index for a bundled library (cached), or null for an unknown id. */
export async function loadLibrary(id) {
  if (!LOADERS[id]) return null;
  if (!cache.has(id)) cache.set(id, LOADERS[id]().then((m) => indexLibrary(m.default)));
  return cache.get(id);
}

/** Best match of one signature in one library index: { name, variant, aliases, d } or null. */
export function bestInLibrary(sig, lib) {
  const coarse = coarseOf(sig);
  const ranked = [];
  for (const icon of lib.icons) ranked.push([coarseDistance(coarse, icon.coarse), icon]);
  ranked.sort((a, b) => a[0] - b[0]);
  let best = null;
  for (const [, icon] of ranked.slice(0, SHORTLIST)) {
    const d = chamfer(sig, icon.sig);
    if (!best || d < best.d) best = { name: icon.name, variant: icon.variant, aliases: icon.aliases, d };
  }
  return best;
}

// How well a site's own icon style agrees with a library's usual one (0..1).
function styleAgreement(style, defaults) {
  if (!style || !defaults) return 0;
  let agree = 0;
  let total = 0;
  if (style.mode && defaults.style) { total++; if (style.mode === defaults.style) agree++; }
  if (defaults.strokeWidth && style.strokeWidth) { total++; if (Math.abs(style.strokeWidth - defaults.strokeWidth) < 0.3) agree++; }
  if (defaults.linecap && style.linecap) { total++; if (style.linecap === defaults.linecap) agree++; }
  if (defaults.grid && style.grid) { total++; if (style.grid === defaults.grid) agree++; }
  return total ? agree / total : 0;
}

/**
 * Match a list of icons ({ id, sig, style? }) against the libraries.
 * Returns { perIcon: Map(id -> match), libraries: [...], verdict }.
 *  - perIcon match: { library, libraryName, name, variant, d, similarity, tier, others: [...] } or null
 *  - libraries: ranked [{ id, name, exact, close, votes, share, defaults }]
 *  - verdict: { library, name, variant, confidence, exact, total } or null
 */
export async function matchIcons(icons, { libraries = LIBRARY_IDS, load = loadLibrary } = {}) {
  const libs = [];
  for (const id of libraries) {
    const lib = await load(id);
    if (lib) libs.push(lib);
  }
  const tally = Object.fromEntries(libs.map((l) => [l.id, { id: l.id, name: l.name, exact: 0, specific: 0, close: 0, votes: 0, variants: {} }]));
  const perIcon = new Map();
  let eligible = 0;
  let matched = 0;

  for (const icon of icons) {
    if (!icon.sig) { perIcon.set(icon.id, null); continue; }
    eligible++;
    const hits = [];
    for (const lib of libs) {
      const b = bestInLibrary(icon.sig, lib);
      if (b && b.d <= CLOSE) hits.push({ lib, ...b });
    }
    hits.sort((a, b) => a.d - b.d);
    if (!hits.length) { perIcon.set(icon.id, null); continue; }
    matched++;

    // Libraries that drew it as well as the best one (within noise) share the vote.
    const top = hits[0].d;
    const tied = hits.filter((h) => h.d <= top + 0.004);
    const weights = tied.map((h) => 1 + styleAgreement(icon.style, h.lib.defaults));
    const wsum = weights.reduce((a, b) => a + b, 0);
    tied.forEach((h, i) => {
      const t = tally[h.lib.id];
      t.votes += weights[i] / wsum;
      if (h.d <= EXACT) {
        t.exact += 1 / tied.length;
        if (!isGenericShape(h.name)) t.specific += 1 / tied.length;
      } else t.close += 1 / tied.length;
      t.variants[h.variant] = (t.variants[h.variant] || 0) + 1;
    });

    // The icon's own label prefers the library that wins the tie by style.
    const lead = tied.map((h, i) => ({ h, w: weights[i] })).sort((a, b) => b.w - a.w || a.h.d - b.h.d)[0].h;
    perIcon.set(icon.id, {
      library: lead.lib.id, libraryName: lead.lib.name, name: lead.name, variant: lead.variant,
      aliases: lead.aliases, d: Number(lead.d.toFixed(4)), similarity: similarityOf(lead.d), tier: tierOf(lead.d),
      others: hits.filter((h) => h !== lead).slice(0, 3).map((h) => ({ library: h.lib.id, name: h.name, similarity: similarityOf(h.d) })),
    });
  }

  const ranked = libs.map((l) => ({
    ...tally[l.id],
    exact: Number(tally[l.id].exact.toFixed(2)),
    specific: Number(tally[l.id].specific.toFixed(2)),
    close: Number(tally[l.id].close.toFixed(2)),
    votes: Number(tally[l.id].votes.toFixed(2)),
    share: eligible ? Number((tally[l.id].votes / eligible).toFixed(3)) : 0,
    defaults: l.defaults,
  })).filter((l) => l.votes > 0).sort((a, b) => b.votes - a.votes);

  let verdict = null;
  const lead = ranked[0];
  // A verdict needs three exact matches, at least one of them a shape that is not
  // drawn the same everywhere (apple.com's chevron, x and play matched Font
  // Awesome exactly, which says nothing), and a fair share of the icons.
  // A site that mixes a library with its own drawings (ui.shadcn.com: Lucide in
  // the interface, custom marks elsewhere) still gets the verdict when the
  // library carries most of the icons that match anything.
  const ofMatched = lead && matched ? lead.votes / matched : 0;
  if (lead && lead.exact >= 2.99 && lead.specific >= 0.99 && (lead.share >= 0.3 || (lead.exact >= 5 && ofMatched >= 0.5))) {
    const variant = Object.entries(lead.variants).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    verdict = {
      library: lead.id, name: lead.name, variant,
      confidence: Number(Math.min(1, lead.share + (lead.exact / Math.max(1, eligible)) * 0.25).toFixed(2)),
      exact: Math.round(lead.exact), total: eligible,
    };
  }
  return { perIcon, libraries: ranked, verdict };
}
