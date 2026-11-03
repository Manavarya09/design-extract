// Shaping for /account/usage. Pure; usage.test.js covers it.
//
// Input rows come from the daily_usage() SQL function:
//   { day: '2026-11-03', tool, source, runs, units }

export const USAGE_DAYS = 30;

export const TOOL_NAMES = {
  extract: 'Reading sites', motion: 'Motion reads', studio: 'Studio', assistant: 'Design Assistant', timemachine: 'Time Machine',
  guidelines: 'Brand guidelines', kit: 'UI kit', debt: 'Design Debt scans', 'debt-pr': 'Design Debt pull requests',
};
export const SOURCE_NAMES = { web: 'Website', monitor: 'Monitors', api: 'API', bulk: 'Bulk runs' };

const dayKey = (d) => d.toISOString().slice(0, 10);

// The last `days` UTC days ending today, oldest first, zero-filled.
export function lastDays(now = new Date(), days = USAGE_DAYS) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: days }, (_, i) => dayKey(new Date(today - (days - 1 - i) * 86_400_000)));
}

function tally(rows, field, names) {
  const m = new Map();
  for (const r of rows) {
    const cur = m.get(r[field]) || { key: r[field], label: names[r[field]] || r[field], units: 0, runs: 0 };
    cur.units += Number(r.units) || 0;
    cur.runs += Number(r.runs) || 0;
    m.set(r[field], cur);
  }
  return [...m.values()].sort((a, b) => b.units - a.units);
}

/**
 * Everything the usage page draws.
 *   rows    daily_usage() rows
 *   credits credit_status row ({ credits_used, credits_limit, monthly, resets_at, plan }) or null
 */
export function buildUsage({ rows = [], credits = null, now = new Date(), days = USAGE_DAYS } = {}) {
  const keys = lastDays(now, days);
  const perDay = new Map(keys.map((k) => [k, 0]));
  const inWindow = [];
  for (const r of rows) {
    const k = String(r.day).slice(0, 10);
    if (!perDay.has(k)) continue;
    perDay.set(k, perDay.get(k) + (Number(r.units) || 0));
    inWindow.push(r);
  }
  const series = keys.map((date) => ({ date, units: perDay.get(date) }));
  const limit = Math.max(Number(credits?.credits_limit) || 0, 0);
  const used = Math.max(Number(credits?.credits_used) || 0, 0);
  return {
    series,
    total: series.reduce((n, d) => n + d.units, 0),
    busiest: series.reduce((best, d) => (d.units > best.units ? d : best), { date: null, units: 0 }),
    byTool: tally(inWindow, 'tool', TOOL_NAMES),
    bySource: tally(inWindow, 'source', SOURCE_NAMES),
    ring: {
      used, limit,
      left: Math.max(limit - used, 0),
      pct: limit ? Math.min(100, Math.round((used / limit) * 100)) : 0,
      monthly: !!credits?.monthly,
      resetsAt: credits?.resets_at || null,
      level: limit && used >= limit ? 'out' : limit && used / limit >= 0.8 ? 'high' : 'ok',
    },
    empty: inWindow.length === 0,
  };
}

// Bar geometry for the daily chart, in SVG user units.
//   -> { bars: [{ x, y, w, h, date, units }], max, ticks: [0, mid, max] }
export function barGeometry(series, { width = 600, height = 160, gap = 3 } = {}) {
  const n = series.length || 1;
  const max = Math.max(1, ...series.map((d) => d.units));
  const w = Math.max(1, (width - gap * (n - 1)) / n);
  const bars = series.map((d, i) => {
    const h = d.units ? Math.max(3, (d.units / max) * height) : 0;
    return { x: +(i * (w + gap)).toFixed(2), y: +(height - h).toFixed(2), w: +w.toFixed(2), h: +h.toFixed(2), date: d.date, units: d.units };
  });
  // Small maxima would repeat a tick (0, 1, 1), so keep each one once.
  return { bars, max, ticks: [...new Set([0, Math.ceil(max / 2), max])] };
}

// The ring's stroke dash for r = radius: [filled, gap].
export function ringDash(pct, r = 52) {
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, pct)) / 100) * c;
  return [+filled.toFixed(2), +(c - filled).toFixed(2)];
}

/**
 * The plan limits table, each row with an upgrade hint when it is full.
 *   counts { projects, monitors }, plan the plans row
 */
export function limitRows({ plan, counts = {}, credits = null }) {
  if (!plan) return [];
  const rows = [
    { key: 'credits', label: credits?.monthly ? 'Credits per month' : 'Free runs', used: Number(credits?.credits_used) || 0, limit: Number(credits?.credits_limit) || 0 },
    { key: 'projects', label: 'Projects', used: counts.projects || 0, limit: plan.max_projects },
    { key: 'monitors', label: 'Monitors', used: counts.monitors || 0, limit: plan.max_monitors },
    { key: 'snapshots', label: 'Snapshots per project', used: null, limit: plan.max_snapshots_per_project },
    { key: 'retention', label: 'Screenshot history', used: null, limit: plan.screenshot_retention_days, unit: 'days' },
  ];
  return rows.map((r) => ({
    ...r,
    // A limit of 0 on a counted row means "not on this plan".
    locked: r.used !== null && r.limit === 0,
    full: r.used !== null && r.limit > 0 && r.used >= r.limit,
  }));
}
