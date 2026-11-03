// Plan copy for designlang.app. The limits themselves live in the `plans`
// table (supabase/migrations/20261110000000_plans_and_credits.sql); the prices
// are set on the two Dodo products. Keep this copy in step with both.

export const FREE_RUNS = 3;

export const PLAN = {
  name: 'Pro',
  price: '$9',
  period: 'month',
  yearlyPrice: '$90',
  yearlyNote: 'two months free',
  credits: 200,
  projects: 10,
  monitors: 10,
  perks: [
    '200 credits a month: one credit per extraction, motion or studio run',
    '10 projects and 10 monitors',
    'Your run history, saved to your account',
    'Cancel any time from your account page',
  ],
};

// The two ways to pay for Pro, keyed by billing interval.
export const INTERVALS = {
  month: { price: PLAN.price, period: 'month', label: 'Monthly' },
  year: { price: PLAN.yearlyPrice, period: 'year', label: 'Yearly', note: PLAN.yearlyNote },
};

export const FREE_RUNS_COPY = `${FREE_RUNS} free runs`;

// Credits left from a credit_status row ({ credits_used, credits_limit }).
export function creditsLeft(status) {
  if (!status) return null;
  const limit = Number(status.credits_limit) || 0;
  const used = Number(status.credits_used) || 0;
  return Math.max(limit - used, 0);
}

// First instant of next month, UTC: when Pro credits reset.
export function nextResetAt(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
}

// One line for the account page, e.g. "142 of 200 credits left, resets 1 Dec".
export function creditLine(status, locale) {
  if (!status) return null;
  const left = creditsLeft(status);
  const limit = Number(status.credits_limit) || 0;
  if (status.monthly) {
    const reset = status.resets_at ? new Date(status.resets_at) : nextResetAt();
    const when = reset.toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
    return `${left} of ${limit} credits left, resets ${when}`;
  }
  return `${left} of ${limit} free runs left`;
}
