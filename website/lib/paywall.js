// One place for every upgrade moment: which API answers open the paywall,
// what the dialog says, and what you get. The dialog (PaywallDialog.js) draws
// whatever paywallCopy() returns, so every Pro-gated feature reads the same.
//
// Reasons (why the wall is up):
//   sign_in     not signed in
//   subscribe   free runs used up, or the feature needs a subscription
//   quota       Pro, this month's credits are spent
//   pro_only    a Pro option on an account that has free runs left
//   seat_limit  a team workspace has used all its seats
//   limit       the plan's project (or changelog) allowance is full
//
// Copy rules: say what happened in one plain sentence, say what Pro gives for
// this feature, never nag (the dialog opens only for an action the person just
// took), and always name the free way out (the CLI) when there is one.
// paywall.test.js audits the API for every 402 code and fails on a new one
// that is not mapped here.

import { PLAN, PLANS, FREE_RUNS, JOB_LIMITS } from './plan.js';

export const REASONS = ['sign_in', 'subscribe', 'quota', 'pro_only', 'seat_limit', 'limit'];

// API error code -> reason. Every code that rides on a 402 (or a 401 sign_in)
// must be here; paywall.test.js checks that against the source.
export const CODE_REASON = {
  sign_in: 'sign_in',
  subscribe: 'subscribe',
  quota: 'quota',
  pro_only: 'pro_only',
  pro_required: 'pro_only',   // Figma: a token that follows the latest snapshot
  pin_required: 'pro_only',   // context keys: following the latest snapshot
  seat_limit: 'seat_limit',
  project_limit: 'limit',
  log_limit: 'limit',
  site_limit: 'limit',        // hosted docs sites: the plan's cap
  retheme_limit: 'limit',     // re-themes: the plan's monthly allowance is used
  guard_limit: 'limit',       // Brand Guard: the month's pull request checks are used up
};

// Reason for an API answer, or null when it is not a paywall. A 402 with a code
// we have not mapped still means "payment needed", so it falls back to subscribe.
export function reasonFor(status, code) {
  if (status === 401) return code === 'sign_in' ? 'sign_in' : null;
  if (status !== 402) return null;
  return CODE_REASON[code] || 'subscribe';
}

// Which feature an API path belongs to, for the feature-specific headline.
const FEATURE_PATHS = [
  [/^\/api\/retheme/, 'retheme'],
  [/^\/api\/guard/, 'guard'],
  [/^\/api\/intel/, 'intel'],
  [/^\/api\/monitors/, 'monitors'],
  [/^\/api\/compete/, 'compete'],
  [/^\/api\/timemachine/, 'timemachine'],
  [/^\/api\/vault\/deep|^\/api\/deep/, 'deep'],
  [/^\/api\/vault\/projects\/[^/]+\/rerun/, 'capture'],
  [/^\/api\/vault\/projects\/[^/]+\/robustness/, 'robustness'],
  [/^\/api\/vault\/projects\/[^/]+\/assets/, 'assets'],
  [/^\/api\/vault\/systems/, 'system'],
  [/^\/api\/debt/, 'debt'],
  [/^\/api\/ds\/manage/, 'docs'],
  [/^\/api\/vault/, 'projects'],
  [/^\/api\/workspaces?/, 'workspace'],
  [/^\/api\/invites/, 'workspace'],
  [/^\/api\/context/, 'context'],
  [/^\/api\/log/, 'changelog'],
  [/^\/api\/agency|^\/api\/v1/, 'agency'],
  [/^\/api\/integrations/, 'integrations'],
  [/^\/api\/ds\//, 'projects'],
];

export function featureForPath(pathname) {
  const path = String(pathname || '');
  for (const [re, feature] of FEATURE_PATHS) if (re.test(path)) return feature;
  return 'run';
}

// What a call to the API means for the paywall: { reason, feature } or null.
export function paywallFor({ status, code, path }) {
  const reason = reasonFor(status, code);
  if (!reason) return null;
  // The rerun route answers pro_only for responsive/interaction capture only; a
  // plain re-read that runs out of runs is just a run.
  let feature = featureForPath(path);
  if (feature === 'capture' && reason !== 'pro_only') feature = 'projects';
  return { reason, feature };
}

// ---- copy ---------------------------------------------------------------

const L = JOB_LIMITS;

export const FEATURES = {
  retheme: {
    name: 'Re-theme',
    headline: 'Re-theming your app is part of Pro',
    gets: [
      `${L.pro.rethemes} re-theme pull requests a month on ${PLAN.name}, ${L.team.rethemes} on Team, ${L.agency.rethemes} on Agency`,
      'Tokens, Tailwind, shadcn components and fonts rewritten in your real repo',
      'Before and after screenshots and a brand-match score on every pull request',
    ],
  },
  guard: {
    name: 'Brand Guard',
    headline: 'Brand Guard is part of Pro',
    gets: [
      'Your brand rules served to Cursor and Claude over MCP while they code',
      `${L.pro.prChecks} pull request checks a month on ${PLAN.name}, with one-click fix commits`,
      'A drift dashboard for the live site',
    ],
  },
  intel: {
    name: 'Competitor intel',
    headline: 'Competitor intel is part of Pro',
    gets: [
      `${L.pro.competitors} competitors on ${PLAN.name}, ${L.team.competitors} on Team, ${L.agency.competitors} on Agency`,
      'An alert when their pricing, branding or launches change',
      'A weekly brief with before and after screenshots',
    ],
  },
  run: {
    name: 'Live runs',
    headline: 'Keep reading sites here',
    gets: PLAN.perks.slice(0, 3),
  },
  projects: {
    name: 'Projects',
    headline: 'Keep more projects',
    gets: [`${PLAN.projects} projects, each with its full history`, 'Compare any two snapshots', `${PLAN.credits} credits a month for re-reads`],
  },
  capture: {
    name: 'Responsive and interaction capture',
    headline: 'Responsive and interaction capture is part of Pro',
    gets: ['Read a site at phone, tablet and desktop widths', 'Capture hover, focus and open states', `Uses your ${PLAN.credits} monthly credits`],
  },
  monitors: {
    name: 'Monitors',
    headline: 'Monitoring is part of Pro',
    gets: [`Up to ${PLAN.monitors} monitors, checked daily`, 'An email when a design changes and the change holds', 'A weekly design report'],
  },
  compete: {
    name: 'Competitor Watch',
    headline: 'Competitor Watch is part of Pro',
    gets: [`Watch ${JOB_LIMITS.pro.competitors} competitors, checked daily (${JOB_LIMITS.team.competitors} on Team, ${JOB_LIMITS.agency.competitors} on Agency)`, 'Instant alerts for price changes, launches and rebrands', 'A brief every Monday, by email and Slack'],
  },
  timemachine: {
    name: 'Design Time Machine',
    headline: 'The Design Time Machine is part of Pro',
    gets: ["Read a site's design history back through time", 'See when each color and font changed', 'Captures use your monthly credits'],
  },
  deep: {
    name: 'Deep Crawl',
    headline: 'Deep Crawl is part of Pro',
    gets: ['Read 50 to 200 pages of a site in one run', 'Group pages by template', 'About 10 pages per credit'],
  },
  robustness: {
    name: 'Robustness',
    headline: 'The robustness matrix is part of Pro',
    gets: ['The page under RTL, 200% text, 320px reflow, forced colours and dark mode', 'WCAG 2.2 target size, focus and contrast checks', '3 credits a run, returned if nothing was measured'],
  },
  assets: {
    name: 'Asset pack',
    headline: 'The asset pack is part of Pro',
    gets: ['Every icon as SVG, matched to the icon libraries', 'A logo kit, favicons and social images', '2 credits a pack, returned if nothing was found'],
  },
  system: {
    name: 'Token system',
    headline: 'Token systems are part of Pro',
    gets: ['Primitives, semantic tokens and components from a snapshot', 'A dark mode that passes WCAG AA', 'Save, export and diff against the live site'],
  },
  debt: {
    name: 'Design Debt',
    headline: 'Design Debt history is part of Pro',
    gets: ['A saved score for every scan, with the trend', 'A ranked cleanup plan per project', 'The cleanup pull request bot'],
  },
  docs: {
    name: 'Docs sites',
    headline: 'Hosted docs sites are part of Pro',
    gets: [`${PLAN.docsSites} hosted design-system docs sites`, 'Versions, a password and a static ZIP export', 'Updates by itself when you save a snapshot'],
  },
  context: {
    name: 'Agent connection',
    headline: 'Following the latest design is part of Pro',
    gets: ['An AI editor or Figma that always gets the newest snapshot', 'Pick any snapshot, and a dark-mode capture', 'No re-pinning after each change'],
  },
  changelog: {
    name: 'Public changelog',
    headline: 'Publish more changelogs with Pro',
    gets: ['More public design changelogs', 'Fed by your monitors automatically', 'A feed anyone can follow'],
  },
  agency: {
    name: 'Agency tools',
    headline: 'Bulk and API runs need credits',
    gets: [`${PLANS.agency.credits.toLocaleString('en-US')} credits a month on Agency, shared`, 'Bulk runs and a public API', 'Client reports'],
  },
  integrations: {
    name: 'Integrations',
    headline: 'Hosted extraction is part of Pro',
    gets: ['Run extraction in your CI without a runner', 'Slack alerts and a weekly report', `${PLAN.credits} credits a month`],
  },
  workspace: {
    name: 'Team workspace',
    headline: 'Add more people to your workspace',
    gets: [`Team: ${PLANS.team.seats} seats and ${PLANS.team.credits.toLocaleString('en-US')} shared credits`, `Agency: ${PLANS.agency.seats} seats and ${PLANS.agency.credits.toLocaleString('en-US')} shared credits`, 'Owner, admin, editor and viewer roles'],
  },
};

const CLI = 'The CLI stays free: npx designlang <site>';

/**
 * What the dialog says.
 *   reason   one of REASONS
 *   feature  a key of FEATURES
 *   signedIn whether there is a session (an expired one still sees sign-in)
 *   resetOn  "1 Dec" for the quota text
 * Returns { reason, title, body, gets, actions: [{ id, label, kind }], cli }.
 *   action ids: sign_in_github, sign_in_google, subscribe, plans, usage, close
 */
export function paywallCopy({ reason, feature = 'run', signedIn = true, resetOn = 'the 1st (UTC)' } = {}) {
  const f = FEATURES[feature] || FEATURES.run;
  // Anyone who is not signed in can only be asked to sign in.
  const r = !signedIn || reason === 'sign_in' ? 'sign_in' : REASONS.includes(reason) ? reason : 'subscribe';
  switch (r) {
    case 'sign_in':
      return {
        reason: r, feature, title: feature === 'run' ? 'Sign in to run it here' : `Sign in to use ${f.name.toLowerCase()}`,
        body: `You get ${FREE_RUNS} free runs on the website. After that, ${PLAN.name} is ${PLAN.price} a ${PLAN.period} or ${PLAN.yearlyPrice} a year, with ${PLAN.credits} credits a month.`,
        gets: [], cli: CLI,
        actions: [{ id: 'sign_in_google', label: 'Continue with Google', kind: 'primary' }, { id: 'sign_in_github', label: 'Continue with GitHub', kind: 'quiet' }],
      };
    case 'quota':
      return {
        reason: r, feature, title: "You've used this month's credits",
        body: `Your ${PLAN.credits} credits reset on ${resetOn}. Until then your projects and history are all still here, and you can run sites free with the CLI.`,
        gets: [], cli: CLI,
        actions: [{ id: 'usage', label: 'See your usage', kind: 'primary' }, { id: 'close', label: 'Not now', kind: 'quiet' }],
      };
    case 'seat_limit':
      return {
        reason: r, feature: 'workspace', title: FEATURES.workspace.headline,
        body: 'Every seat in this workspace is taken. Revoke an open invite, or move up a plan for more seats.',
        gets: FEATURES.workspace.gets, cli: null,
        actions: [{ id: 'plans', label: 'Compare Team and Agency', kind: 'primary' }, { id: 'close', label: 'Not now', kind: 'quiet' }],
      };
    case 'limit':
      if (f === FEATURES.docs) {
        return {
          reason: r, feature, title: 'Your plan is full',
          body: 'You have published all the docs sites your plan allows. Delete one, or move up a plan.',
          gets: f.gets, cli: null,
          actions: [{ id: 'plans', label: 'See plans', kind: 'primary' }, { id: 'close', label: 'Not now', kind: 'quiet' }],
        };
      }
      if (f === FEATURES.retheme) {
        return {
          reason: r, feature, title: "You've used this month's re-themes",
          body: `Your plan's re-themes reset on ${resetOn}. Only runs that opened a pull request count. Team has ${L.team.rethemes} a month and Agency ${L.agency.rethemes}, and the local version is free with the CLI.`,
          gets: f.gets, cli: 'npx designlang retheme <url> --dir .',
          actions: [{ id: 'plans', label: 'See plans', kind: 'primary' }, { id: 'close', label: 'Not now', kind: 'quiet' }],
        };
      }
      return {
        reason: r, feature, title: f === FEATURES.changelog ? f.headline : 'Your plan is full',
        body: f === FEATURES.changelog
          ? 'You have published all the changelogs your plan allows. Delete one, or move up a plan.'
          : `Every project on your plan is in use. Open an existing one, delete one you no longer need, or move up a plan. ${PLAN.name} has ${PLAN.projects}.`,
        gets: FEATURES.projects.gets, cli: null,
        actions: [{ id: 'plans', label: 'See plans', kind: 'primary' }, { id: 'close', label: 'Not now', kind: 'quiet' }],
      };
    case 'pro_only':
      return {
        reason: r, feature, title: f.headline,
        body: `This is a ${PLAN.name} option. ${PLAN.name} is ${PLAN.price} a ${PLAN.period} or ${PLAN.yearlyPrice} a year, and you can cancel any time.`,
        gets: f.gets, cli: CLI,
        actions: [{ id: 'subscribe', label: 'Subscribe', kind: 'primary' }, { id: 'close', label: 'Not now', kind: 'quiet' }],
      };
    default:
      return {
        reason: 'subscribe', feature,
        title: feature === 'run' ? `You've used your ${FREE_RUNS} free runs` : f.headline,
        body: `${PLAN.name} is ${PLAN.price} a ${PLAN.period} or ${PLAN.yearlyPrice} a year, and you can cancel any time.`,
        gets: f.gets, cli: CLI,
        actions: [{ id: 'subscribe', label: 'Subscribe', kind: 'primary' }, { id: 'close', label: 'Not now', kind: 'quiet' }],
      };
  }
}
