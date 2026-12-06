// What the awards pages render, built once per build from the scored sites.

import { loadAwards, asOf } from './data.js';
import { rank, standing, craftAwards, mostImproved, periodAwards } from './rank.js';
import { CRAFTS } from './crafts.js';
import { kindById, leagueById } from './categories.js';

export const fmtDate = (iso) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function periodLabel(p) {
  if (p.unit === 'day') return fmtDate(p.start);
  if (p.unit === 'month') return new Date(`${p.start}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `${shortDate(p.start)} to ${fmtDate(p.end)}`;
}

// Up to `n` colours that identify a site: its role colours, then its page
// background and its most-used neutrals.
export function palette(site, n = 6) {
  const c = site.reading.colors;
  const all = [...c.roles.map((r) => r.hex), c.bg, ...c.neutrals.map((x) => x.hex)].filter(Boolean);
  return [...new Set(all)].slice(0, n);
}

// A site's colours with how often each is used, most used first, for the
// band on its page: widths follow real usage (square root, so a rare accent
// is still visible).
export function paletteUse(site, n = 8) {
  const c = site.reading.colors;
  const pick = (list) => {
    const seen = new Map();
    for (const x of list) if (x.hex && !seen.has(x.hex)) seen.set(x.hex, { hex: x.hex, count: x.count || 1, role: x.role || null });
    return [...seen.values()];
  };
  // The role colours are always shown; the most-used neutrals fill the rest.
  const roles = pick(c.roles).slice(0, n);
  const rest = pick(c.neutrals).filter((x) => !roles.some((r) => r.hex === x.hex)).sort((a, b) => b.count - a.count).slice(0, n - roles.length);
  return [...roles, ...rest].sort((a, b) => b.count - a.count);
}

export const MIN_FIELD = 3;

let cache = null;
export function awardsView() {
  if (cache) return cache;
  const { sites, refused } = loadAwards();
  const crafts = craftAwards(sites);
  const improved = mostImproved(sites);
  const periods = { day: periodAwards(sites, 'day'), week: periodAwards(sites, 'week'), month: periodAwards(sites, 'month') };

  // Every honour a site holds, for its page, its row and its certificate.
  const honours = new Map(sites.map((s) => [s.host, []]));
  const add = (site, label, note) => honours.get(site.host).push({ label, note });
  for (const a of crafts) for (const s of a.winners) add(s, a.award, a.sharedBy > 1 ? `shared by ${a.sharedBy}` : null);
  for (const w of improved.winners) add(w.site, 'Most improved', `+${w.change.delta}`);
  for (const unit of ['month', 'week', 'day']) {
    for (const p of periods[unit]) for (const s of p.winners) add(s, `Site of the ${unit}`, periodLabel(p));
  }
  // Leading a kind or a league is an honour once it has MIN_FIELD sites.
  for (const kind of new Set(sites.map((s) => s.kind))) {
    const rows = rank(sites, { kind });
    if (rows.length < MIN_FIELD) continue;
    for (const r of rows.filter((x) => x.rank === 1)) add(r.site, `First in ${kindById(kind).label}`, `of ${rows.length}`);
  }
  for (const league of new Set(sites.map((s) => s.league).filter(Boolean))) {
    const rows = rank(sites, { league });
    if (rows.length < MIN_FIELD) continue;
    for (const r of rows.filter((x) => x.rank === 1)) add(r.site, `First in the ${leagueById(league).label.toLowerCase()} league`, `of ${rows.length}`);
  }

  cache = { sites, refused, crafts, improved, periods, honours, overall: rank(sites), asOf: asOf(sites) };
  return cache;
}

// The light row the board sends to the browser, in the shape rank() reads.
export function boardRows(view = awardsView()) {
  return view.sites.map((s) => ({
    host: s.host, name: s.name, kind: s.kind, league: s.league, readAt: s.readAt,
    palette: palette(s, 5),
    honours: view.honours.get(s.host).filter((h) => !h.label.startsWith('Site of the day')).map((h) => h.label),
    result: { overall: s.result.overall, crafts: Object.fromEntries(CRAFTS.map((c) => [c.id, { score: s.result.crafts[c.id].score, depth: s.result.crafts[c.id].depth || 0 }])) },
  }));
}

export function siteView(host, view = awardsView()) {
  const site = view.sites.find((s) => s.host === host);
  if (!site) return null;
  return { site, stand: standing(view.sites, host), honours: view.honours.get(host) };
}
