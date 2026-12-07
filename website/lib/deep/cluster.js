// Component inventory and near-duplicate clustering. Pure.
//
// Every distinct style of a component kind is a variant. Variants that differ
// by less than a visible amount (a 1px padding drift, a #1a1a1a vs #1b1b1b
// background) are one cluster. The result reads like:
//   "7 button styles; these 3 cover 94% of uses; these 4 are one-offs"

import { deltaE } from '../../../src/snapshot/color.js';
import { KINDS } from './profile.js';

export const NEAR = { de: 4, radius: 2, pad: 2, fontSize: 1, weight: 100 };
export const CORE_COVERAGE = 0.9;

function colorNear(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a === b || deltaE(a, b) <= NEAR.de;
}

// Both fully round (pills) count as the same radius whatever the huge number is.
const radiusNear = (a, b) => (a >= 100 && b >= 100) || Math.abs(a - b) <= NEAR.radius;

/** True when two styles are visually the same component. */
export function nearDuplicate(a, b) {
  if (!colorNear(a.bg, b.bg) || !colorNear(a.color, b.color)) return false;
  if (!!a.border !== !!b.border) return false;
  if (a.border && (Math.abs(a.border.w - b.border.w) > 1 || !colorNear(a.border.color, b.border.color))) return false;
  if (!radiusNear(a.radius, b.radius)) return false;
  if (a.pad.some((v, i) => Math.abs(v - b.pad[i]) > NEAR.pad)) return false;
  if (Math.abs(a.fontSize - b.fontSize) > NEAR.fontSize) return false;
  if (Math.abs(a.fontWeight - b.fontWeight) > NEAR.weight) return false;
  return a.shadow === b.shadow;
}

/**
 * Cluster variants. Input [{ style, count, pages: string[] }] (one entry per
 * distinct style across the site). Greedy by use: the most used style leads a
 * cluster and absorbs everything near it.
 * Returns { total, uses, clusters, core, oneOffs, coverage, sentence }.
 */
export function clusterVariants(variants, { kind = 'component', coverage = CORE_COVERAGE } = {}) {
  const sorted = [...variants].sort((a, b) => b.count - a.count);
  const clusters = [];
  for (const v of sorted) {
    const home = clusters.find((c) => nearDuplicate(c.style, v.style));
    if (home) {
      home.count += v.count;
      home.members += 1;
      for (const p of v.pages) home.pageSet.add(p);
    } else {
      clusters.push({ style: v.style, count: v.count, members: 1, pageSet: new Set(v.pages) });
    }
  }
  clusters.sort((a, b) => b.count - a.count);
  const uses = clusters.reduce((s, c) => s + c.count, 0);

  // Core: the smallest set of leading clusters that covers `coverage` of uses.
  let run = 0;
  let coreN = 0;
  for (const c of clusters) {
    if (uses > 0 && run / uses >= coverage) break;
    run += c.count;
    coreN++;
  }
  const out = clusters.map((c, i) => ({
    id: `${kind}-${i + 1}`,
    style: c.style,
    count: c.count,
    share: uses ? Math.round((c.count / uses) * 1000) / 1000 : 0,
    pages: c.pageSet.size,
    pageUrls: [...c.pageSet].slice(0, 20),
    members: c.members,
    role: i < coreN ? 'core' : 'one-off',
  }));
  const covered = uses ? Math.round((run / uses) * 100) : 0;
  const oneOffs = out.length - coreN;
  return {
    kind, total: out.length, uses, core: coreN, oneOffs, coverage: covered / 100, clusters: out,
    sentence: describe(kind, out.length, coreN, oneOffs, covered),
  };
}

function describe(kind, total, core, oneOffs, covered) {
  if (total === 0) return `No ${kind} styles found`;
  const noun = `${kind} ${total === 1 ? 'style' : 'styles'}`;
  if (oneOffs === 0) return total === 1 ? `1 ${kind} style covers 100% of uses` : `${total} ${noun}; all ${total} are in regular use`;
  return `${total} ${noun}; these ${core} cover ${covered}% of uses; ${oneOffs === 1 ? 'this 1 is a one-off' : `these ${oneOffs} are one-offs`}`;
}

/**
 * The site inventory from page profiles.
 * Returns { kinds: { button: clusterResult, ... }, pagesByKind } where each
 * cluster knows how many uses and pages it has.
 */
export function buildInventory(profiles) {
  const kinds = {};
  for (const kind of KINDS) {
    const byKey = new Map();
    for (const p of profiles) {
      for (const v of p.variants || []) {
        if (v.kind !== kind) continue;
        const cur = byKey.get(v.key) || { style: v.style, count: 0, pages: [] };
        cur.count += v.count;
        cur.pages.push(p.url);
        byKey.set(v.key, cur);
      }
    }
    kinds[kind] = clusterVariants([...byKey.values()], { kind });
  }
  return kinds;
}
