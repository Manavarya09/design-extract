// This month's allowances on the overview and in the top bar: re-themes, pull
// request checks, competitors watched (lib/plan.js JOB_LIMITS) and credits.
// Pure, so the route and the tests agree (dashboard.test.js).

import { JOB_LIMITS } from '../plan.js';
import { rethemeStatus } from './jobs.js';

const int = (v) => Math.max(0, Math.round(Number(v) || 0));

function meter(key, label, used, limit, href, unit) {
  const u = int(used);
  const l = int(limit);
  return {
    key, label, used: u, limit: l, left: Math.max(0, l - u),
    pct: l ? Math.min(100, Math.round((u / l) * 100)) : 0,
    included: l > 0, unit, href,
  };
}

/**
 * plan          the workspace plan key (free, pro, team, agency)
 * rethemesUsed  retheme_used() for the workspace this month
 * prChecks      guard_usage_for(): { used, limit }
 * competitors   competitors Market Intel watches (intel_competitors, role 'competitor')
 * credits       creditsView() of credit_status
 */
export function allowancesView({ plan = 'free', rethemesUsed = 0, prChecks = null, competitors = 0, credits = null } = {}) {
  const limits = JOB_LIMITS[plan] || JOB_LIMITS.free;
  return [
    meter('rethemes', 'Re-themes', rethemesUsed, limits.rethemes, '/retheme', 'pull requests'),
    meter('prChecks', 'PR checks', prChecks?.used, prChecks?.limit ?? limits.prChecks, '/guard', 'checks'),
    meter('competitors', 'Competitors', competitors, limits.competitors, '/intel', 'watched'),
    meter('credits', credits?.monthly === false ? 'Free runs' : 'Credits', credits?.used, credits?.limit, '/account/usage', 'credits'),
  ];
}

// The newest re-theme pull requests, shaped like the job card's latest.
export function recentRethemes(rows = [], limit = 3) {
  return (Array.isArray(rows) ? rows : []).slice(0, limit).map((r) => rethemeStatus(r).latest);
}

const CONCLUSION = { success: 'On brand', neutral: 'Findings', failure: 'Blocked', action_required: 'Blocked', skipped: 'Skipped' };

// The newest Brand Guard pull request checks.
export function recentChecks(rows = [], limit = 4) {
  return (Array.isArray(rows) ? rows : []).slice(0, limit).map((c) => ({
    repo: c.repo || null,
    number: Number.isFinite(Number(c.pr_number)) ? Number(c.pr_number) : null,
    score: c.score == null ? null : Math.max(0, Math.min(100, Math.round(Number(c.score)))),
    flagged: int(c.flagged),
    verdict: CONCLUSION[c.conclusion] || 'Checked',
    tone: c.conclusion === 'success' ? 'ok' : c.conclusion === 'failure' || c.conclusion === 'action_required' ? 'bad' : 'warn',
    createdAt: c.created_at || null,
  }));
}
