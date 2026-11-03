// Two daily jobs about credits, run from runDaily:
//
//   sendCreditAlerts   one email when a Pro account reaches 80% of the month's
//                      credits and one at 100%, each once per month
//   sendUsageSummaries on the first run of a new month, last month's usage
//
// Everything arrives through `deps` (deps.mjs has the real ones):
//   creditRows()                  [{ user_id, credits_used, credits_limit, resets_at }] for monthly plans
//   monthlyUsage(fromIso, toIso)  [{ user_id, tool, source, runs, units }]
//   sendAccountEmail({ userId, kind, period, render })  -> { sent } | { skipped } | { error }
// A deps object without them skips the jobs.

import { sendBudget } from '../lib/alerts.js';
import { renderCreditsEmail, renderUsageSummaryEmail } from '../lib/email-account.js';

export const WARN_AT = 0.8;

// 0, 80 or 100.
export function creditLevel(used, limit) {
  const u = Number(used) || 0;
  const l = Number(limit) || 0;
  if (l <= 0) return 0;
  if (u >= l) return 100;
  return u / l >= WARN_AT ? 80 : 0;
}

export async function sendCreditAlerts(deps, { now = new Date() } = {}) {
  if (!deps.creditRows || !deps.sendAccountEmail) return null;
  const period = now.toISOString().slice(0, 7);
  const out = { checked: 0, sent80: 0, sent100: 0, skipped: 0, overBudget: 0 };
  let budget = sendBudget(await deps.emailsSentToday(now));
  for (const row of await deps.creditRows()) {
    out.checked++;
    const level = creditLevel(row.credits_used, row.credits_limit);
    if (!level) continue;
    if (budget <= 0) { out.overBudget++; continue; }
    const res = await deps.sendAccountEmail({
      userId: row.user_id,
      kind: level === 100 ? 'credits_100' : 'credits_80',
      period,
      render: ({ siteUrl, unsubscribeUrl }) => renderCreditsEmail({
        level, used: Number(row.credits_used), limit: Number(row.credits_limit), resetsAt: row.resets_at, unsubscribeUrl, siteUrl,
      }),
    });
    if (res.sent) {
      budget--;
      await deps.countEmail(now);
      out[level === 100 ? 'sent100' : 'sent80']++;
    } else if (res.error) {
      deps.log('credit email not sent', row.user_id, res.error);
    } else {
      out.skipped++;
    }
  }
  return out;
}

// [first day of last month, first day of this month) in UTC.
export function previousMonth(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return {
    start, end,
    key: start.toISOString().slice(0, 7),
    label: start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  };
}

// Rows for one user -> [{ key, units }] largest first.
function group(rows, field) {
  const m = new Map();
  for (const r of rows) m.set(r[field], (m.get(r[field]) || 0) + Number(r.units));
  return [...m].map(([key, units]) => ({ key, units })).sort((a, b) => b.units - a.units);
}

export async function sendUsageSummaries(deps, { now = new Date() } = {}) {
  if (!deps.monthlyUsage || !deps.creditRows || !deps.sendAccountEmail) return null;
  const month = previousMonth(now);
  const state = await deps.getState('usage_summary');
  if (state?.month === month.key) return null;

  const byUser = new Map();
  for (const r of await deps.monthlyUsage(month.start.toISOString(), month.end.toISOString())) {
    if (!byUser.has(r.user_id)) byUser.set(r.user_id, []);
    byUser.get(r.user_id).push(r);
  }
  const limits = new Map((await deps.creditRows()).map((r) => [r.user_id, Number(r.credits_limit)]));

  const out = { users: 0, sent: 0, skipped: 0, overBudget: 0, errors: 0 };
  let budget = sendBudget(await deps.emailsSentToday(now));
  for (const [userId, rows] of byUser) {
    const used = rows.reduce((n, r) => n + Number(r.units), 0);
    if (!used || !limits.has(userId)) { out.skipped++; continue; }
    out.users++;
    if (budget <= 0) { out.overBudget++; continue; }
    const res = await deps.sendAccountEmail({
      userId, kind: 'usage_summary', period: month.key,
      render: ({ siteUrl, unsubscribeUrl }) => renderUsageSummaryEmail({
        month: month.label, used, limit: limits.get(userId), runs: rows.reduce((n, r) => n + Number(r.runs), 0),
        byTool: group(rows, 'tool'), bySource: group(rows, 'source'), unsubscribeUrl, siteUrl,
      }),
    });
    if (res.sent) { budget--; out.sent++; await deps.countEmail(now); }
    else if (res.error) { out.errors++; deps.log('usage summary not sent', userId, res.error); }
    else out.skipped++;
  }
  // Slots keep a re-run from sending twice, so only a clean pass closes the month.
  if (!out.overBudget && !out.errors) await deps.setState('usage_summary', { month: month.key });
  return out;
}
