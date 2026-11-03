// Fair use for PR checks. The database is the authority (claim_guard_check in
// 20261113000200_guard.sql); this mirrors it for the pricing copy, the page
// and the in-memory store the tests use.

export const GUARD_CAPS = { free: 0, pro: 300, pro_legacy: 300, team: 2000, agency: 6000 };

export const capFor = (plan) => GUARD_CAPS[plan] ?? 0;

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
  if (!limit) return 'PR checks are included on Pro (300 a month) and Team (2,000 a month).';
  const left = Math.max(0, limit - used);
  return `${used} of ${limit} PR checks used this month, ${left} left. Re-runs on the same commit are free.`;
}
