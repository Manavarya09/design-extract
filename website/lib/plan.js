// Plan copy for designlang.app. The limits themselves live in the `plans`
// table (supabase/migrations, latest 20261120000100_launch_plans.sql); the
// prices are set on the Dodo products. Keep this copy in step with both.

export const FREE_RUNS = 3;
// How free browser reads work on designlang.app: one read without an account,
// then FREE_RUNS more once signed in. Say it this way everywhere.
export const FREE_READS_COPY = `Your first read is free. Sign in for ${FREE_RUNS} more.`;

export const PLAN = {
  name: 'Pro',
  price: '$19',
  period: 'month',
  yearlyPrice: '$180',
  yearlyNote: 'three months free',
  credits: 300,
  repos: 3,
  projects: 10,
  monitors: 10,
  docsSites: 3,
  perks: [
    'Verify & Fix in Cursor and Claude Code: unlimited hosted checks, with a fix for every issue',
    'PR checks on 3 repos against your confirmed brand',
    'Originality check against up to 5 competitors',
    'The full Slop Score report: every tell, where it is, and its fix',
    'Studio preview: screens designed from your brand and checked before you see them',
    '300 credits a month for reads and Studio previews',
  ],
};

// The founding offer: Pro for a year at this price, kept for as long as the
// subscription runs, for the first FOUNDING.limit buyers.
export const FOUNDING = { price: '$99', interval: 'year', limit: 100 };
export const foundingOpen = (sold) => Number.isFinite(sold) && sold < FOUNDING.limit;

export const FREE_VERIFY_RUNS = 5;
export const FREE_VERIFY_RUNS_COPY = `${FREE_VERIFY_RUNS} hosted checks a month`;

// What each plan gets of the three jobs (lib/marketing/jobs.js). These are
// monthly allowances counted on their own, not paid for with credits.
//   rethemes     re-theme pull requests opened
//   prChecks     pull requests checked by Brand Guard
//   competitors  competitor sites watched, with alerts and the weekly brief
export const JOB_LIMITS = {
  free: { rethemes: 0, prChecks: 0, competitors: 0 },
  pro: { rethemes: 5, prChecks: 300, competitors: 5 },
  team: { rethemes: 20, prChecks: 1500, competitors: 20 },
  agency: { rethemes: 60, prChecks: 5000, competitors: 100 },
};

// The one place credits are explained.
export const CREDITS_EXPLAINED = 'Credits pay for one-off reads: a live extraction is 1 credit, a Time Machine capture 1, a Deep Crawl 1 per 10 pages. Re-themes and competitor watching are not paid in credits; each plan includes a monthly allowance of those. Credits reset on the 1st (UTC), and a run that fails gives its credit back.';

const n = (v) => v.toLocaleString('en-US');

// The plan card's lead: one line per job, then what matters beyond the jobs.
export function jobLines(key) {
  const l = JOB_LIMITS[key];
  if (!l || !l.rethemes) return [];
  return [
    { job: 'retheme', label: `${n(l.rethemes)} re-theme pull requests a month` },
    { job: 'guard', label: 'Your saved design systems in Cursor and Claude Code over MCP' },
    { job: 'intel', label: `${n(l.competitors)} competitors watched daily, with instant alerts and the Monday brief${key === 'agency' ? ' (white-label)' : ''}` },
  ];
}

// Every plan on the pricing page. Free and Pro are personal; Team and Agency
// are bought for a workspace and its seats share the credits. The limits
// themselves live in the `plans` table (see the workspaces migration), and the
// prices on the Dodo products.
export const PLANS = {
  free: {
    key: 'free', name: 'Free', price: '$0', yearlyPrice: '$0', seats: 1, credits: FREE_RUNS, projects: 1, monitors: 0, docsSites: 0,
    verifyRuns: FREE_VERIFY_RUNS, brandFiles: 1,
    perks: [
      'The CLI and local MCP server, unlimited: extraction, every format, slop and verify-ui on your machine',
      'The Slop Score, Design Index, AI Design Leaderboard and DesignBench',
      '1 confirmed brand file',
      `${FREE_VERIFY_RUNS_COPY} from your editor`,
    ],
  },
  pro: {
    key: 'pro', name: PLAN.name, price: PLAN.price, yearlyPrice: PLAN.yearlyPrice, seats: 1, credits: PLAN.credits, repos: PLAN.repos,
    projects: PLAN.projects, monitors: PLAN.monitors, perks: PLAN.perks,
  },
  team: {
    key: 'team', name: 'Team', price: '$59', yearlyPrice: '$590', seats: 5, extraSeat: '$10', credits: 1500, projects: 50, monitors: 25, docsSites: 15,
    perks: [
      'One shared, confirmed brand that every seat and every editor checks against',
      'PR checks on all your repos',
      '5 seats included; more at $10 a month each (write to us to add them)',
      '1,500 credits a month, shared by the team',
      'DESIGN.md and DTCG tokens from the shared brand for every repo and editor',
    ],
  },
  agency: {
    key: 'agency', name: 'Agency', price: '$149', yearlyPrice: '$1,490', from: true, seats: 15, credits: 3500, projects: 200, monitors: 100, docsSites: 50,
    perks: [
      'A brand file for every client, checked in every editor and pull request',
      'White-label proof-of-brand reports: every screen and PR, scored week by week',
      '15 seats and 3,500 shared credits a month',
      'The HTTP API',
    ],
  },
};

// The plans you can buy for a workspace, in the order they are shown.
export const WORKSPACE_PLAN_KEYS = ['team', 'agency'];

export const LABS = {
  name: 'Labs',
  email: 'manav@designlang.app',
  perks: ['Private design evaluations of your model or app builder', 'Your own brand briefs and screens on the leaderboard engine', 'A written report with every score explained'],
};

export const ENTERPRISE = {
  name: 'Enterprise',
  email: 'manav@designlang.app',
  perks: ['More re-themes and competitors than Agency', 'More seats and credits', 'Invoicing and a signed agreement', 'Help setting it up'],
};

export function enterpriseMailto() {
  const subject = encodeURIComponent('designlang Enterprise');
  return `mailto:${ENTERPRISE.email}?subject=${subject}`;
}

// "$29/month" or "$290/year" for a plan key and billing interval.
export function planPrice(key, interval = 'month') {
  const plan = PLANS[key];
  if (!plan) return null;
  const from = plan.from ? 'from ' : '';
  return interval === 'year' ? `${from}${plan.yearlyPrice}/year` : `${from}${plan.price}/month`;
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
