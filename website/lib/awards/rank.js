// Ranking and awards over scored sites. Pure: no file system, no clock.
//
// A site here is { host, kind, league, readAt, result, history } where result
// is a scored scoreReading() result and history is every scored read of the
// site, oldest first, as { readAt, methodVersion, overall }.

import { CRAFTS } from './crafts.js';

const valueOf = (site, craft) => (craft && craft !== 'overall' ? site.result.crafts[craft]?.score ?? null : site.result.overall);
const byName = (a, b) => a.host.localeCompare(b.host);

const depthOf = (site, craft) => (craft && craft !== 'overall' ? site.result.crafts[craft]?.depth ?? 0 : 0);
// Order inside a tie on a craft score: more evidence behind the score first
// (accessibility: more colour pairs tested), then the higher overall score.
const tieOrder = (craft) => (a, b) => depthOf(b, craft) - depthOf(a, craft) || b.result.overall - a.result.overall;

// Standard competition ranking: equal scores share a rank and the next rank
// skips (1, 2, 2, 4). Sites inside a tie are listed in tieOrder, then by
// host name; the shared rank does not change.
export function rank(sites, { kind = null, league = null, craft = 'overall' } = {}) {
  const pool = sites
    .filter((s) => (!kind || s.kind === kind) && (!league || s.league === league))
    .map((s) => ({ site: s, value: valueOf(s, craft) }))
    .filter((r) => r.value !== null)
    .sort((a, b) => b.value - a.value || tieOrder(craft)(a.site, b.site) || byName(a.site, b.site));
  let last = null;
  let lastRank = 0;
  const rows = pool.map((r, i) => {
    if (r.value !== last) { last = r.value; lastRank = i + 1; }
    return { ...r, rank: lastRank };
  });
  const counts = new Map();
  for (const r of rows) counts.set(r.rank, (counts.get(r.rank) || 0) + 1);
  return rows.map((r) => ({ ...r, tied: counts.get(r.rank) > 1, of: rows.length }));
}

// Where one site stands: overall, in its kind, in its league, and per craft.
export function standing(sites, host) {
  const site = sites.find((s) => s.host === host);
  if (!site) return null;
  const find = (opts) => rank(sites, opts).find((r) => r.site.host === host) || null;
  const pick = (r) => (r ? { rank: r.rank, of: r.of, tied: r.tied, value: r.value } : null);
  return {
    overall: pick(find({})),
    kind: pick(find({ kind: site.kind })),
    league: site.league ? pick(find({ league: site.league })) : null,
    crafts: Object.fromEntries(CRAFTS.map((c) => [c.id, pick(find({ craft: c.id }))])),
  };
}

// The winner of a craft: highest craft score. A tie goes to the site with
// more evidence behind the score, then to the higher overall score; if those
// are equal too, the award is shared.
export function craftAward(sites, craft, opts = {}) {
  const rows = rank(sites, { ...opts, craft });
  if (!rows.length) return { craft, winners: [], value: null, sharedBy: 0, runnersUp: [] };
  const top = rows.filter((r) => r.rank === 1);
  const order = tieOrder(craft);
  const winners = top.filter((r) => order(top[0].site, r.site) === 0).map((r) => r.site);
  return {
    craft,
    value: rows[0].value,
    winners,
    sharedBy: winners.length,
    // How many sites had the top craft score before the tie-break.
    topScoreCount: top.length,
    runnersUp: rows.filter((r) => !winners.includes(r.site)).slice(0, 3).map((r) => ({ site: r.site, value: r.value })),
  };
}

export function craftAwards(sites, opts = {}) {
  return CRAFTS.map((c) => ({ ...c, ...craftAward(sites, c.id, opts) }));
}

// Most improved: for a site with two or more scored reads, the newest overall
// score minus the one before it. Both reads must be scored under the same
// method version, or the difference would measure the method and not the site.
export function improvement(site) {
  const h = site.history || [];
  if (h.length < 2) return null;
  const [prev, last] = h.slice(-2);
  if (prev.methodVersion !== last.methodVersion) return null;
  return { from: prev.overall, to: last.overall, delta: Math.round((last.overall - prev.overall) * 10) / 10, fromDate: prev.readAt, toDate: last.readAt };
}

export function mostImproved(sites) {
  const all = sites.map((site) => ({ site, change: improvement(site) })).filter((r) => r.change);
  const gains = all.filter((r) => r.change.delta > 0).sort((a, b) => b.change.delta - a.change.delta || byName(a.site, b.site));
  const winners = gains.filter((r) => r.change.delta === gains[0].change.delta);
  return { eligible: all, winners, sharedBy: winners.length };
}

// ---------- site of the day, week and month ----------

const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

// The period a date falls in: { key, start, end } with ISO dates, UTC.
// Weeks run Monday to Sunday and are named by ISO week number.
export function periodOf(date, unit) {
  const d = new Date(`${String(date).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  if (unit === 'day') return { key: iso(d), start: iso(d), end: iso(d) };
  if (unit === 'month') {
    const end = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0);
    return { key: iso(d).slice(0, 7), start: `${iso(d).slice(0, 7)}-01`, end: iso(end) };
  }
  const monday = d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY;
  const thursday = new Date(monday + 3 * DAY);
  const jan1 = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = Math.floor((thursday.getTime() - jan1) / (7 * DAY)) + 1;
  return { key: `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`, start: iso(monday), end: iso(monday + 6 * DAY) };
}

// Site of the day, week or month: the highest overall score among the sites
// whose current reading was taken in that period. Equal scores share it.
// Newest period first. A period with no reads has no entry and no winner.
export function periodAwards(sites, unit) {
  const groups = new Map();
  for (const site of sites) {
    const p = periodOf(site.readAt, unit);
    if (!p) continue;
    if (!groups.has(p.key)) groups.set(p.key, { ...p, unit, sites: [] });
    groups.get(p.key).sites.push(site);
  }
  return [...groups.values()]
    .sort((a, b) => b.start.localeCompare(a.start))
    .map((g) => {
      const best = Math.max(...g.sites.map((s) => s.result.overall));
      const winners = g.sites.filter((s) => s.result.overall === best).sort(byName);
      return { key: g.key, unit, start: g.start, end: g.end, reads: g.sites.length, value: best, winners, sharedBy: winners.length };
    });
}
