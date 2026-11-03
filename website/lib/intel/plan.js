// Market Intel plan limits and schedule. The competitor counts are the
// plan's JOB_LIMITS (lib/plan.js); this file adds how often each competitor
// is checked, how many watchlists you can keep, and the lane its jobs run
// in. Competitor watching is not paid in credits. The same numbers are in
// intel_plan_limits() in supabase/migrations/20261113000300_intel.sql, and
// intel-plan.test.js keeps the two in step.

import { JOB_LIMITS } from '../plan.js';
import { isoWeekKey } from '../integrations/weekly.js';

const EXTRA = {
  free: { checkHours: null, watchlists: 0, lane: 0, whiteLabel: false },
  pro: { checkHours: 24, watchlists: 2, lane: 1, whiteLabel: false },
  team: { checkHours: 24, watchlists: 10, lane: 2, whiteLabel: false },
  agency: { checkHours: 24, watchlists: 50, lane: 3, whiteLabel: true },
};

/** { competitors, checkHours, watchlists, lane, whiteLabel } for a plan key. */
export function intelLimits(planKey) {
  const key = Object.hasOwn(EXTRA, planKey) ? planKey : 'free';
  return { plan: key, competitors: JOB_LIMITS[key]?.competitors ?? 0, ...EXTRA[key] };
}

/**
 * May this account add one more site to a watchlist? Your own site does not
 * count against the competitor limit (one per watchlist).
 *   used  competitors already watched across every watchlist
 * -> { ok: true } | { ok: false, code, error }
 */
export function canAddSite({ planKey, used, role = 'competitor', watchlistHasOwn = false }) {
  const l = intelLimits(planKey);
  if (!l.competitors) return { ok: false, code: 'pro_only', error: 'Market Intel is on Pro, Team and Agency.' };
  if (role === 'own') {
    return watchlistHasOwn ? { ok: false, code: 'own_exists', error: 'This watchlist already has your site.' } : { ok: true };
  }
  if (used >= l.competitors) {
    return { ok: false, code: 'competitor_limit', error: `Your plan watches up to ${l.competitors} competitors. Remove one, or upgrade for more.` };
  }
  return { ok: true };
}

// ---- schedule -------------------------------------------------------------------

export const BRIEF_HOUR_UTC = 7;
export const INSTANT_MAX_PER_DAY = 6;      // per user: more than this waits for the brief

/**
 * The Monday brief is due for a watchlist when it is Monday (UTC) at or past
 * BRIEF_HOUR_UTC and this ISO week has no brief yet. A worker that was down
 * on Monday catches up later the same week, never twice.
 */
export function briefDue(lastWeek, now = new Date(), hourUtc = BRIEF_HOUR_UTC) {
  const week = isoWeekKey(now);
  if (lastWeek === week) return false;
  if (now.getUTCDay() === 1) return now.getUTCHours() >= hourUtc;
  return true;   // Tuesday to Sunday: catching up on a missed Monday
}

/** A watchlist's first brief waits until it has a week of checks behind it. */
export const FIRST_BRIEF_AFTER_MS = 6 * 86_400_000;

/** When the next scheduled (not confirm) check should run, with a stable per-competitor jitter. */
export function nextCheckAt(planKey, competitorId, now = Date.now()) {
  const hours = intelLimits(planKey).checkHours;
  if (!hours) return null;
  let h = 0;
  for (const ch of String(competitorId)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const jitter = (h % 120) * 60_000;   // spread a big watchlist over two hours
  return new Date(now + hours * 3_600_000 + jitter);
}

/** May one more instant alert go out to this user today? */
export function instantAllowed(sentToday) {
  return (sentToday || 0) < INSTANT_MAX_PER_DAY;
}
