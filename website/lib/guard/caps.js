// The monthly PR check allowance. PR checks are not paid in credits: each
// plan includes JOB_LIMITS.prChecks a month, per workspace per UTC month. The
// database is the authority (claim_guard_check in 20261113000200_guard.sql,
// whose guard_limits rows match these); this mirrors it for the page, the
// API's guard_limit refusal, and the in-memory store the tests use.

import { JOB_LIMITS } from '../plan.js';

export const GUARD_CAPS = Object.freeze({
  ...Object.fromEntries(Object.entries(JOB_LIMITS).map(([k, v]) => [k, v.prChecks])),
  pro_legacy: JOB_LIMITS.pro.prChecks,
});

export const capFor = (plan) => GUARD_CAPS[plan] ?? 0;

// Is there a check left this month? (The API refuses with guard_limit when not.)
export const allowanceLeft = ({ used = 0, limit = 0 } = {}) => limit > 0 && used < limit;

/**
 * decideClaim({ plan, used, alreadyBilled }) -> { ok, billed, reason?, used, limit }
 * A re-run on a head commit that was already billed is free.
 */
export function decideClaim({ plan, used = 0, alreadyBilled = false }) {
  const limit = capFor(plan);
  if (alreadyBilled) return { ok: true, billed: false, used, limit, plan };
  if (limit === 0) return { ok: false, reason: 'not_included', used, limit, plan };
  if (used >= limit) return { ok: false, reason: 'cap', used, limit, plan };
  return { ok: true, billed: true, used: used + 1, limit, plan };
}

export function usageLine({ used = 0, limit = 0 } = {}) {
  if (!limit) return `PR checks are included on Pro (${JOB_LIMITS.pro.prChecks} a month) and Team (${JOB_LIMITS.team.prChecks.toLocaleString('en-US')} a month).`;
  const left = Math.max(0, limit - used);
  return `${used} of ${limit} PR checks used this month, ${left} left. Re-runs on the same commit are free. Not paid in credits.`;
}
