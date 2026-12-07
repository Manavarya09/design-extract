// Site-wide merged tokens (with a confidence per token) and per-page
// inconsistencies against them. Pure.
//
// A token's confidence says how sure we are that it is a deliberate part of the
// system rather than an accident: it blends how many pages use it with how much
// of the site's paint, text or spacing it accounts for.

import { deltaE } from '../../../src/snapshot/color.js';

export const COLOR_MERGE_DE = 3;       // colours this close are one colour
export const COLOR_OFF_DE = 6;         // a colour this far from every token is off-token
export const TOKEN_MIN_CONFIDENCE = 0.25;
export const SIZE_TOLERANCE = 0.5;     // px
const MAX_COLOR_TOKENS = 24;

const r2 = (n) => Math.round(n * 100) / 100;
const clamp01 = (n) => Math.max(0, Math.min(1, n));

export function confidenceOf({ pages, total, share, fullShare = 0.1 }) {
  const coverage = total ? pages / total : 0;
  return r2(clamp01(0.65 * coverage + 0.35 * clamp01(share / fullShare)));
}

function tally(profiles, field) {
  const m = new Map(); // value -> { uses, pages }
  let total = 0;
  for (const p of profiles) {
    for (const [value, n] of Object.entries(p[field] || {})) {
      const cur = m.get(value) || { uses: 0, pages: 0 };
      cur.uses += n;
      cur.pages += 1;
      m.set(value, cur);
      total += n;
    }
  }
  return { m, total };
}

function mergeColors(profiles) {
  const { m, total } = tally(profiles, 'colors');
  const entries = [...m.entries()].map(([hex, v]) => ({ hex, ...v, pageSet: null })).sort((a, b) => b.uses - a.uses);
  // Greedy: the most used colour in a neighbourhood leads it. Page counts of
  // merged members are approximated by the max, since a page can use several.
  const merged = [];
  for (const e of entries) {
    const home = merged.find((c) => deltaE(c.hex, e.hex) <= COLOR_MERGE_DE);
    if (home) { home.uses += e.uses; home.pages = Math.max(home.pages, e.pages); home.members.push(e.hex); }
    else merged.push({ hex: e.hex, uses: e.uses, pages: e.pages, members: [e.hex] });
  }
  const n = profiles.length;
  return merged
    .map((c) => ({
      hex: c.hex, uses: c.uses, share: r2(total ? c.uses / total : 0), pages: Math.min(c.pages, n),
      coverage: r2(n ? Math.min(c.pages, n) / n : 0),
      confidence: confidenceOf({ pages: Math.min(c.pages, n), total: n, share: total ? c.uses / total : 0 }),
      merged: c.members.length,
    }))
    .sort((a, b) => b.confidence - a.confidence || b.uses - a.uses);
}

function mergeNumbers(profiles, field, { fullShare }) {
  const { m, total } = tally(profiles, field);
  const n = profiles.length;
  return [...m.entries()].map(([v, x]) => ({
    value: Number(v), uses: x.uses, share: r2(total ? x.uses / total : 0), pages: x.pages, coverage: r2(n ? x.pages / n : 0),
    confidence: confidenceOf({ pages: x.pages, total: n, share: total ? x.uses / total : 0, fullShare }),
  })).sort((a, b) => b.confidence - a.confidence || a.value - b.value);
}

/** The base unit (4, 8, ...) most spacing values sit on. */
export function detectBase(spacing) {
  let best = { base: 4, score: -1 };
  const total = spacing.reduce((s, e) => s + e.uses, 0) || 1;
  for (const base of [4, 8, 5, 6]) {
    const on = spacing.filter((e) => e.value % base === 0).reduce((s, e) => s + e.uses, 0);
    // Prefer the larger base when it explains nearly as much (8 over 4).
    const score = on / total + (base === 8 ? 0.03 : 0);
    if (score > best.score) best = { base, score };
  }
  return best.base;
}

/**
 * Merge page profiles into one token set.
 * Returns { pages, colors, sizes, spacing: { base, scale }, radii }; each item
 * has confidence 0..1, and only items at TOKEN_MIN_CONFIDENCE or more are
 * in the token lists (`tokens`), the rest are `stray`.
 */
export function mergeTokens(profiles) {
  const colors = mergeColors(profiles);
  const sizes = mergeNumbers(profiles, 'sizes', { fullShare: 0.08 });
  const spacingAll = mergeNumbers(profiles, 'spacing', { fullShare: 0.08 });
  const radii = mergeNumbers(profiles, 'radii', { fullShare: 0.1 });
  const base = detectBase(spacingAll);
  const keep = (list, cap = 40) => {
    const tokens = list.filter((x) => x.confidence >= TOKEN_MIN_CONFIDENCE).slice(0, cap);
    const set = new Set(tokens);
    return { tokens, stray: list.filter((x) => !set.has(x)).length };
  };
  const c = keep(colors, MAX_COLOR_TOKENS);
  const s = keep(sizes);
  const sp = keep(spacingAll.filter((e) => e.value % base === 0 || e.confidence >= 0.5));
  const rd = keep(radii, 12);
  return {
    pages: profiles.length,
    colors: c.tokens, strayColors: c.stray,
    sizes: s.tokens.sort((a, b) => a.value - b.value), straySizes: s.stray,
    spacing: { base, scale: sp.tokens.sort((a, b) => a.value - b.value), stray: sp.stray },
    radii: rd.tokens.sort((a, b) => a.value - b.value),
    // Overall: how settled the system is, the mean confidence of its tokens.
    confidence: meanConfidence([...c.tokens, ...s.tokens, ...sp.tokens, ...rd.tokens]),
  };
}

function meanConfidence(list) {
  return list.length ? r2(list.reduce((s, t) => s + t.confidence, 0) / list.length) : 0;
}

function nearestColor(hex, tokens) {
  let best = null;
  for (const t of tokens) {
    const d = deltaE(hex, t.hex);
    if (!best || d < best.d) best = { hex: t.hex, d };
  }
  return best;
}

const onGrid = (v, base, scale) => v % base === 0 || scale.some((t) => Math.abs(t.value - v) < 0.01);

/**
 * Per-page inconsistencies against the merged tokens.
 * Returns { pages: [{ url, colors, spacing, type, score }], worst, totals } where
 * each dimension is { off, total, share, examples }.
 */
// A value the site uses on many pages is part of its system even if it is
// off the grid or missing from the merged token list: vercel.com paints its
// status pink #bd2864 on 6 of 20 pages, linear.app spaces with 14px on 7.
// Calling those "inconsistent" buried the real one-offs. Hairlines (2px and
// under) are borders and focus rings, not spacing choices.
export const DE_FACTO_MIN_PAGES = 3;
export const DE_FACTO_SHARE = 0.1;
export const HAIRLINE_PX = 2;

function pagePresence(profiles, field, norm = (v) => v) {
  const m = new Map();
  for (const p of profiles) for (const v of Object.keys(p[field] || {})) m.set(norm(v), (m.get(norm(v)) || 0) + 1);
  return m;
}

export function findInconsistencies(profiles, tokens) {
  const colorTokens = tokens.colors;
  const sizeTokens = tokens.sizes;
  const { base, scale } = tokens.spacing;
  const deFacto = Math.max(DE_FACTO_MIN_PAGES, Math.ceil(DE_FACTO_SHARE * profiles.length));
  const colorPages = pagePresence(profiles, 'colors', (v) => v.toLowerCase());
  const spacingPages = pagePresence(profiles, 'spacing', Number);
  const sizePages = pagePresence(profiles, 'sizes', Number);
  const systemic = (m, v) => (m.get(v) || 0) >= deFacto;
  const agg = { colors: new Map(), spacing: new Map(), type: new Map() };
  const note = (kind, value, n, nearest, url) => {
    const cur = agg[kind].get(value) || { value, nearest, uses: 0, pages: new Set() };
    cur.uses += n; cur.pages.add(url);
    agg[kind].set(value, cur);
  };
  const pages = profiles.map((p) => {
    const cOff = []; let cTotal = 0; let cOffUses = 0;
    for (const [hex, n] of Object.entries(p.colors || {})) {
      cTotal += n;
      if (!colorTokens.length) continue;
      const near = nearestColor(hex, colorTokens);
      if (near && near.d > COLOR_OFF_DE && !systemic(colorPages, hex.toLowerCase())) { cOffUses += n; cOff.push({ value: hex, count: n, nearest: near.hex, distance: r2(near.d) }); note('colors', hex, n, near.hex, p.url); }
    }
    const sOff = []; let sTotal = 0; let sOffUses = 0;
    for (const [v, n] of Object.entries(p.spacing || {})) {
      sTotal += n;
      if (Number(v) > HAIRLINE_PX && !onGrid(Number(v), base, scale) && !systemic(spacingPages, Number(v))) { sOffUses += n; sOff.push({ value: Number(v), count: n, nearest: nearestGrid(Number(v), base) }); note('spacing', Number(v), n, nearestGrid(Number(v), base), p.url); }
    }
    const tOff = []; let tTotal = 0; let tOffUses = 0;
    for (const [v, n] of Object.entries(p.sizes || {})) {
      tTotal += n;
      if (!sizeTokens.length) continue;
      const near = sizeTokens.reduce((b, t) => (Math.abs(t.value - v) < Math.abs(b.value - v) ? t : b));
      if (Math.abs(near.value - Number(v)) > SIZE_TOLERANCE && !systemic(sizePages, Number(v))) { tOffUses += n; tOff.push({ value: Number(v), count: n, nearest: near.value }); note('type', Number(v), n, near.value, p.url); }
    }
    const dim = (off, offUses, total) => ({
      off: off.length, uses: offUses, total, share: r2(total ? offUses / total : 0),
      examples: off.sort((a, b) => b.count - a.count).slice(0, 5),
    });
    const colorsD = dim(cOff, cOffUses, cTotal);
    const spacingD = dim(sOff, sOffUses, sTotal);
    const typeD = dim(tOff, tOffUses, tTotal);
    return {
      url: p.url, colors: colorsD, spacing: spacingD, type: typeD,
      score: Math.round(((colorsD.share + spacingD.share + typeD.share) / 3) * 100),
    };
  });
  const worst = [...pages].sort((a, b) => b.score - a.score).slice(0, 10).map((p) => ({ url: p.url, score: p.score }));
  const mean = (k) => r2(pages.length ? pages.reduce((s, p) => s + p[k].share, 0) / pages.length : 0);
  const top = (m) => [...m.values()].sort((a, b) => b.uses - a.uses).slice(0, 20).map((o) => ({ value: o.value, nearest: o.nearest, uses: o.uses, pages: o.pages.size }));
  return {
    pages, worst,
    totals: { colors: mean('colors'), spacing: mean('spacing'), type: mean('type') },
    offenders: { colors: top(agg.colors), spacing: top(agg.spacing), type: top(agg.type) },
  };
}

function nearestGrid(v, base) {
  return Math.max(base, Math.round(v / base) * base);
}
