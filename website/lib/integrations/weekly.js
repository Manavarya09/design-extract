// The weekly design report: pure helpers that turn a week of monitor data
// into one report model, used by both the email and the Slack message.

import { diffUrl } from '../alerts.js';
import { hostOf } from '../email.js';

const BARS = '▁▂▃▄▅▆▇█';
const MS_DAY = 86_400_000;

// "2026-W45", ISO 8601 week in UTC.
export function isoWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / MS_DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

// Once per ISO week, from Monday at `hourUtc`. A worker that was down on
// Monday catches up on the next tick of the same week.
export function weeklyJobDue(lastKey, now = new Date(), hourUtc = 8) {
  if (lastKey === isoWeekKey(now)) return false;
  return now.getUTCDay() !== 1 || now.getUTCHours() >= hourUtc;
}

// Drift scores as a small bar chart, at most 12 points.
export function sparkline(scores) {
  const xs = (scores || []).map(Number).filter(Number.isFinite).slice(-12);
  if (!xs.length) return '';
  const max = Math.max(...xs);
  if (max <= 0) return BARS[0].repeat(xs.length);
  return xs.map((x) => BARS[Math.min(7, Math.round((x / max) * 7))]).join('');
}

// Compare the first and last score of the week.
export function trendOf(scores) {
  const xs = (scores || []).map(Number).filter(Number.isFinite);
  if (xs.length < 2) return { key: 'flat', label: 'steady' };
  const delta = xs[xs.length - 1] - xs[0];
  if (Math.abs(delta) < 1) return { key: 'flat', label: 'steady' };
  return delta > 0 ? { key: 'up', label: `up ${delta.toFixed(1)}` } : { key: 'down', label: `down ${Math.abs(delta).toFixed(1)}` };
}

const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/**
 * rows: the output of weekly_report_data(): per monitor { monitor_id,
 * project_id, url, status, scores[], checks, failed, alerts[] }.
 */
export function buildWeeklyReport({ rows, now = new Date(), siteUrl }) {
  const since = new Date(now.getTime() - 7 * MS_DAY);
  const sites = (rows || []).map((r) => {
    const alerts = Array.isArray(r.alerts) ? r.alerts : [];
    const scores = Array.isArray(r.scores) ? r.scores : [];
    const trend = trendOf(scores);
    const newest = alerts[0];
    const oldest = alerts[alerts.length - 1];
    const topChanges = alerts.flatMap((a) => a.summary?.changes || []).slice(0, 3);
    const latest = scores.length ? Number(scores[scores.length - 1]) : null;
    return {
      host: hostOf(r.url),
      url: r.url,
      status: r.status,
      checks: Number(r.checks) || 0,
      failed: Number(r.failed) || 0,
      changes: alerts.reduce((n, a) => n + (a.summary?.count || 1), 0),
      alertCount: alerts.length,
      latest: Number.isFinite(latest) ? latest : null,
      scores,
      spark: sparkline(scores),
      trend: trend.key,
      trendLabel: trend.label,
      topChanges,
      diffUrl: newest ? diffUrl(siteUrl, r.project_id, oldest.from_snapshot, newest.to_snapshot) : null,
    };
  });
  sites.sort((a, b) => b.changes - a.changes || (a.host < b.host ? -1 : 1));
  const totals = {
    changes: sites.reduce((n, s) => n + s.changes, 0),
    sitesChanged: sites.filter((s) => s.alertCount > 0).length,
    checks: sites.reduce((n, s) => n + s.checks, 0),
  };
  return { weekLabel: `${fmtDay(since)} to ${fmtDay(now)}`, since: since.toISOString(), sites, totals };
}
