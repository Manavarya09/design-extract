// Competitor Watch: the comparison logic. Pure functions over snapshot data
// (schema v1, see src/snapshot/index.js), so the API, the weekly digest and
// the tests all share one implementation.
//
//   summarizeSnapshot(data)        one site, as the compare page shows it
//   paletteDistance(a, b)          how far apart two palettes are (OKLab dE)
//   compareSites(sites)            side by side, each competitor against "mine"
//   changesBetween(before, after)  what changed, from the engine's diff
//   trendSeries({ sites, now })    weekly values for the charts
//
// Snapshots may be partial (only roles, colors, fonts, sizes, spacing, radii
// and scores): everything here reads only those fields.

import { deltaE, diffSnapshots } from '../../../src/snapshot/index.js';
import { labelFor } from '../vault/view.js';

const DAY = 86_400_000;
export const WEEK = 7 * DAY;
export const MAX_SITES = 5;
export const MAX_WEEKS = 12;

const HEX = /^#[0-9a-f]{6}$/i;
const isHex = (v) => typeof v === 'string' && HEX.test(v);

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return String(url || '').replace(/^https?:\/\//, '').replace(/\/.*$/, ''); }
}

// ---- one site ------------------------------------------------------------

// The colours that stand for a site: its roles, then its palette by area.
// weight is what the distance uses, so a brand colour counts even when it
// paints little.
export function keyPalette(data, limit = 8) {
  const out = [];
  const add = (hex, weight, role = null) => {
    if (!isHex(hex)) return;
    const h = hex.toLowerCase();
    const found = out.find((c) => c.hex === h);
    if (found) { found.weight = Math.max(found.weight, weight); found.role ??= role; return; }
    out.push({ hex: h, weight, role });
  };
  const roles = data?.roles || {};
  for (const role of ['primary', 'secondary', 'accent', 'text', 'background', 'surface']) {
    add(roles[role], role === 'primary' ? 0.3 : role === 'background' || role === 'text' ? 0.15 : 0.1, role);
  }
  for (const c of data?.colors || []) add(c.hex, (c.share || 0) + 0.005);
  return out.sort((a, b) => b.weight - a.weight || (a.hex < b.hex ? -1 : 1)).slice(0, limit);
}

export function summarizeSnapshot(data) {
  if (!data) return null;
  const roles = data.roles || {};
  const families = (data.fonts || []).map((f) => String(f.family || '').toLowerCase()).filter(Boolean);
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  return {
    palette: keyPalette(data),
    primary: isHex(roles.primary) ? roles.primary.toLowerCase() : null,
    background: isHex(roles.background) ? roles.background.toLowerCase() : null,
    text: isHex(roles.text) ? roles.text.toLowerCase() : null,
    fontHeading: roles.fontHeading || null,
    fontBody: roles.fontBody || null,
    families: families.slice(0, 4),
    sizes: Array.isArray(data.sizes) ? data.sizes : [],
    spacingBase: num(data.spacing?.base),
    spacingScale: Array.isArray(data.spacing?.scale) ? data.spacing.scale : [],
    radii: Array.isArray(data.radii) ? data.radii : [],
    a11y: num(data.scores?.a11y),
    overall: num(data.scores?.overall),
  };
}

// ---- two sites -----------------------------------------------------------

function directed(a, b) {
  let sum = 0, weight = 0;
  for (const c of a) {
    let best = Infinity;
    for (const d of b) best = Math.min(best, deltaE(c.hex, d.hex));
    if (best === Infinity) continue;
    sum += c.weight * best;
    weight += c.weight;
  }
  return weight ? sum / weight : null;
}

/**
 * Weighted mean OKLab distance between two palettes (0 = the same colours),
 * measured both ways so neither side's extra colours are ignored.
 * Accepts snapshot data or the output of keyPalette(). Null if either is empty.
 */
export function paletteDistance(a, b) {
  const pa = Array.isArray(a) ? a : keyPalette(a);
  const pb = Array.isArray(b) ? b : keyPalette(b);
  if (!pa.length || !pb.length) return null;
  const x = directed(pa, pb), y = directed(pb, pa);
  if (x == null || y == null) return null;
  return Math.round(((x + y) / 2) * 10) / 10;
}

// Plain words for a distance: under 8 is hard to tell apart at a glance.
export function distanceBand(d) {
  if (d == null) return null;
  if (d < 8) return 'close';
  if (d < 16) return 'similar';
  return 'distinct';
}

function same(a, b) {
  return !!a && !!b && String(a).toLowerCase() === String(b).toLowerCase();
}

/**
 * sites: [{ id, url, role: 'mine' | 'competitor', data }]   (data null until a first check)
 * -> { rows, leaders } with every competitor measured against "mine".
 */
export function compareSites(sites) {
  const list = (sites || []).slice(0, MAX_SITES);
  const mine = list.find((s) => s.role === 'mine');
  const mineSummary = mine ? summarizeSnapshot(mine.data) : null;

  const rows = list.map((s) => {
    const summary = summarizeSnapshot(s.data);
    let vsMine = null;
    if (summary && mineSummary && s.role !== 'mine') {
      const distance = paletteDistance(summary.palette, mineSummary.palette);
      vsMine = {
        paletteDistance: distance,
        band: distanceBand(distance),
        sameHeadingFont: same(summary.fontHeading, mineSummary.fontHeading),
        sameBodyFont: same(summary.fontBody, mineSummary.fontBody),
        sameSpacingBase: summary.spacingBase != null && summary.spacingBase === mineSummary.spacingBase,
        a11yDelta: summary.a11y != null && mineSummary.a11y != null ? summary.a11y - mineSummary.a11y : null,
        overallDelta: summary.overall != null && mineSummary.overall != null ? summary.overall - mineSummary.overall : null,
      };
    }
    return { id: s.id, url: s.url, host: hostOf(s.url), role: s.role, ready: !!summary, summary, vsMine };
  });

  // Who is best on each score, among sites that have one.
  const leader = (key) => {
    const scored = rows.filter((r) => r.summary?.[key] != null);
    if (scored.length < 2) return null;
    const top = Math.max(...scored.map((r) => r.summary[key]));
    const winners = scored.filter((r) => r.summary[key] === top);
    return winners.length === 1 ? winners[0].id : null;
  };
  const closest = rows
    .filter((r) => r.vsMine?.paletteDistance != null)
    .sort((a, b) => a.vsMine.paletteDistance - b.vsMine.paletteDistance)[0];
  return { rows, leaders: { a11y: leader('a11y'), overall: leader('overall'), closest: closest?.id || null } };
}

// ---- what changed --------------------------------------------------------

const SEV = { major: 0, minor: 1, patch: 2 };

/**
 * The engine's diff between two snapshots, cut down for a card or an email.
 * before null = this is the first reading, nothing to compare yet.
 * -> { baseline, score, severity, count, top: [{ key, label, kind, severity, from, to, deltaE }] }
 */
export function changesBetween(before, after, { max = 5, diff = diffSnapshots } = {}) {
  if (!after) return { baseline: false, empty: true, score: 0, severity: 'none', count: 0, top: [] };
  if (!before) return { baseline: true, score: 0, severity: 'none', count: 0, top: [] };
  const d = diff(before, after);
  const changes = [...(d.changes || [])].sort(
    (a, b) => (SEV[a.severity] ?? 3) - (SEV[b.severity] ?? 3) || String(a.key).localeCompare(String(b.key)),
  );
  return {
    baseline: false,
    score: d.score ?? 0,
    severity: d.severity || 'none',
    count: changes.length,
    top: changes.slice(0, max).map((c) => ({
      key: c.key, label: labelFor(c), kind: c.kind, severity: c.severity, from: c.from ?? null, to: c.to ?? null, deltaE: c.deltaE ?? null,
    })),
  };
}

// The newest snapshot taken at or before `time`. snaps are { at (ms), ... } ascending.
export function asOf(snaps, time) {
  let found = null;
  for (const s of snaps || []) {
    if (s.at <= time) found = s; else break;
  }
  return found;
}

// Biggest movers first. entries: [{ id, host, change }] where change is from changesBetween().
export function rankMovers(entries) {
  return [...entries]
    .filter((e) => e.change && !e.change.baseline && e.change.count > 0)
    .sort((a, b) => b.change.score - a.change.score || a.host.localeCompare(b.host));
}

// ---- trends --------------------------------------------------------------

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function weekLabel(ms) {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

// Week ends, oldest first; the last one is `now`.
export function weekEnds(now, weeks = MAX_WEEKS) {
  const n = Math.max(1, Math.min(weeks, 52));
  return Array.from({ length: n }, (_, i) => now - (n - 1 - i) * WEEK);
}

/**
 * Weekly values for the trend charts. A monitor only stores a snapshot when
 * something changed, so each week carries the latest snapshot forward.
 *
 * sites: [{ id, host, role, snaps: [{ at, data }] ascending, checks?: [{ at, drift }] }]
 * -> { weeks: [{ end, label }], series: [{ id, host, role, a11y[], overall[], distance[], drift[] }] }
 * Values are null before a site has any snapshot. distance is the palette
 * distance to "mine" that week (null for "mine" itself).
 */
export function trendSeries({ sites, now, weeks = MAX_WEEKS }) {
  const ends = weekEnds(now, weeks);
  const mine = (sites || []).find((s) => s.role === 'mine');
  const mineAt = ends.map((t) => asOf(mine?.snaps, t));

  const series = (sites || []).slice(0, MAX_SITES).map((s) => {
    const at = ends.map((t) => asOf(s.snaps, t));
    const summaries = at.map((x) => (x ? summarizeSnapshot(x.data) : null));
    return {
      id: s.id, host: s.host || hostOf(s.url), role: s.role,
      a11y: summaries.map((x) => x?.a11y ?? null),
      overall: summaries.map((x) => x?.overall ?? null),
      distance: s.role === 'mine' ? ends.map(() => null) : ends.map((_, i) => (at[i] && mineAt[i] ? paletteDistance(at[i].data, mineAt[i].data) : null)),
      drift: ends.map((end, i) => {
        const start = i === 0 ? end - WEEK : ends[i - 1];
        const inWeek = (s.checks || []).filter((c) => c.at > start && c.at <= end && c.drift != null);
        return inWeek.length ? Math.max(...inWeek.map((c) => c.drift)) : null;
      }),
    };
  });
  return { weeks: ends.map((end) => ({ end, label: weekLabel(end) })), series };
}

/**
 * Everything the compare page and the digest need for one group, from
 * loaded rows. group sites: [{ id, url, role, snaps: [{ id, at, data }] ascending,
 * full: { latest, weekAgo } (complete snapshot data for the diff), checks }]
 */
export function buildComparison({ sites, now }) {
  const cutoff = now - WEEK;
  const entries = sites.map((s) => {
    const latest = s.snaps[s.snaps.length - 1] || null;
    return { ...s, host: hostOf(s.url), latest };
  });
  const comparison = compareSites(entries.map((s) => ({ id: s.id, url: s.url, role: s.role, data: s.latest?.data || null })));
  const none = { baseline: false, score: 0, severity: 'none', count: 0, top: [] };
  const changes = entries.map((s) => {
    const before = asOf(s.snaps, cutoff);
    let change;
    if (!s.latest) change = { ...none, empty: true };
    else if (!before) change = { ...none, baseline: true };           // first reading: nothing older to compare
    else if (before.id === s.latest.id) change = none;                // unchanged all week
    else change = changesBetween(s.full?.weekAgo ?? before.data, s.full?.latest ?? s.latest.data);
    return { id: s.id, host: s.host, role: s.role, change };
  });
  const trends = trendSeries({
    sites: entries.map((s) => ({ id: s.id, host: s.host, role: s.role, snaps: s.snaps, checks: s.checks })),
    now,
  });
  return { ...comparison, changes, movers: rankMovers(changes), trends };
}
