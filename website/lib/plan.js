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
  docsSites: 3,
  perks: [
    '200 credits a month: one credit per extraction, motion or studio run',
    '10 projects and 10 monitors',
    '3 hosted design-system docs sites, with versions, a password and a static ZIP export',
    'Your run history, saved to your account',
    'Cancel any time from your account page',
  ],
};

// Every plan on the pricing page. Free and Pro are personal; Team and Agency
// are bought for a workspace and its seats share the credits. The limits
// themselves live in the `plans` table (see the workspaces migration), and the
// prices on the Dodo products.
export const PLANS = {
  free: {
    key: 'free', name: 'Free', price: '$0', yearlyPrice: '$0', seats: 1, credits: FREE_RUNS, projects: 1, monitors: 0, docsSites: 0,
    perks: [
      `${FREE_RUNS} live runs on designlang.app`,
      'The CLI, with every feature, on your own machine',
      '1 project in the Vault',
    ],
  },
  pro: {
    key: 'pro', name: PLAN.name, price: PLAN.price, yearlyPrice: PLAN.yearlyPrice, seats: 1, credits: PLAN.credits,
    projects: PLAN.projects, monitors: PLAN.monitors, perks: PLAN.perks,
  },
  team: {
    key: 'team', name: 'Team', price: '$29', yearlyPrice: '$290', seats: 5, credits: 1000, projects: 50, monitors: 25, docsSites: 15,
    perks: [
      '5 seats, with owner, admin, editor and viewer roles',
      '1,000 credits a month, shared by the whole team',
      '50 projects and 25 monitors, checked daily',
      '15 hosted docs sites',
      'Comments on snapshots, tokens and components, with @mentions',
    ],
  },
  agency: {
    key: 'agency', name: 'Agency', price: '$79', yearlyPrice: '$790', seats: 15, credits: 3500, projects: 200, monitors: 100, docsSites: 50,
    perks: [
      '15 seats and the same roles as Team',
      '3,500 credits a month, shared',
      '200 projects and 100 monitors, checked daily',
      '50 hosted docs sites',
      'Everything in Team',
    ],
  },
};

// The plans you can buy for a workspace, in the order they are shown.
export const WORKSPACE_PLAN_KEYS = ['team', 'agency'];

export const ENTERPRISE = {
  name: 'Enterprise',
  email: 'manavarya0178@gmail.com',
  perks: ['More seats, credits and monitors than Agency', 'Invoicing and a signed agreement', 'Help setting it up'],
};

export function enterpriseMailto() {
  const subject = encodeURIComponent('designlang Enterprise');
  return `mailto:${ENTERPRISE.email}?subject=${subject}`;
}

// "$29/month" or "$290/year" for a plan key and billing interval.
export function planPrice(key, interval = 'month') {
  const plan = PLANS[key];
  if (!plan) return null;
  return interval === 'year' ? `${plan.yearlyPrice}/year` : `${plan.price}/month`;
}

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
