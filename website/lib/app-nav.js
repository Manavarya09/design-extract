// The app's sidebar, command palette and plan gating. Pure, so the shell
// (app/components/app) and the tests (app-nav.test.js, app-routes.test.js)
// share one list.
//
// An item is { id, label, path, icon, group, ... }:
//   path      the page it opens (also what makes it "current")
//   tab       a ?tab= of the project page (Assets, Stack, Robustness)
//   project   'id' | 'project': the tool works on one project, passed as ?id=
//             or ?project=; without a remembered project it opens the
//             projects list, which asks which one (?for=<item id>)
//   min       the cheapest plan that includes it ('pro' | 'agency')
//   feature   the PaywallDialog copy (lib/paywall.js FEATURES) for its lock
//   ai        it needs an AI provider on the server
//   keywords  extra words the command palette matches

import { PLANS } from './plan.js';

export const NAV = [
  {
    id: 'home', label: null, items: [
      { id: 'home', label: 'Home', path: '/dashboard', icon: 'home', keywords: 'overview dashboard' },
    ],
  },
  {
    id: 'jobs', label: 'Jobs', items: [
      { id: 'retheme', label: 'Re-theme', path: '/retheme', icon: 'retheme', min: 'pro', feature: 'retheme', keywords: 'pull request repo theme' },
      { id: 'guard', label: 'Brand Guard', path: '/guard', icon: 'guard', min: 'pro', feature: 'guard', keywords: 'brand score pr checks rules' },
      { id: 'intel', label: 'Competitor intel', path: '/intel', icon: 'intel', min: 'pro', feature: 'intel', keywords: 'competitors brief weekly market' },
    ],
  },
  {
    id: 'library', label: 'Library', items: [
      { id: 'projects', label: 'Projects', path: '/projects', icon: 'projects', keywords: 'vault snapshots sites' },
      { id: 'search', label: 'Search tokens', path: '/search', icon: 'search', keywords: 'colour color font find' },
      { id: 'history', label: 'History', path: '/history', icon: 'history', keywords: 'runs reads' },
    ],
  },
  {
    id: 'tools', label: 'Tools', items: [
      { id: 'debt', label: 'Design Debt', path: '/debt', icon: 'debt', keywords: 'css score cleanup' },
      { id: 'system', label: 'Token system', path: '/projects/system', project: 'project', icon: 'system', keywords: 'tokens scale' },
      { id: 'fonts', label: 'Fonts', path: '/fonts', icon: 'fonts', keywords: 'typefaces licence' },
      { id: 'assets', label: 'Assets', path: '/projects/view', tab: 'assets', project: 'id', icon: 'assets', min: 'pro', feature: 'capture', keywords: 'logos icons images pack' },
      { id: 'stack', label: 'Stack', path: '/projects/view', tab: 'stack', project: 'id', icon: 'stack', keywords: 'framework x-ray' },
      { id: 'robustness', label: 'Robustness', path: '/projects/view', tab: 'robustness', project: 'id', icon: 'robustness', min: 'pro', feature: 'capture', keywords: 'contrast zoom colour vision' },
      { id: 'docs', label: 'Docs sites', path: '/projects/docs', project: 'id', icon: 'docs', min: 'pro', feature: 'projects', keywords: 'hosted design system site' },
      { id: 'guidelines', label: 'Guidelines', path: '/projects/guidelines', project: 'id', icon: 'guidelines', ai: true, keywords: 'brand book' },
      { id: 'kit', label: 'UI kit', path: '/projects/kit', project: 'id', icon: 'kit', ai: true, keywords: 'components' },
      { id: 'timemachine', label: 'Time Machine', path: '/projects/history', icon: 'timemachine', min: 'pro', feature: 'timemachine', keywords: 'wayback past versions' },
      { id: 'deep', label: 'Deep Crawl', path: '/projects/deep', project: 'id', icon: 'deep', min: 'pro', feature: 'deep', keywords: 'crawl pages site-wide' },
      { id: 'monitors', label: 'Monitors', path: '/monitors', icon: 'monitors', min: 'pro', feature: 'monitors', keywords: 'alerts watch changes' },
      { id: 'compete', label: 'Side by side', path: '/compete', icon: 'compete', min: 'pro', feature: 'compete', keywords: 'competitor watch compare groups' },
      { id: 'changelog', label: 'Design changelog', path: '/log/manage', icon: 'changelog', keywords: 'public log feed publish' },
      { id: 'assistant', label: 'Assistant', path: '/assistant', icon: 'assistant', ai: true, keywords: 'ai chat ask' },
    ],
  },
  {
    id: 'workspace', label: 'Workspace', items: [
      { id: 'team', label: 'Team', path: '/workspace', icon: 'team', keywords: 'members invite seats roles' },
      { id: 'integrations', label: 'Integrations', path: '/integrations', icon: 'integrations', keywords: 'slack github figma ci' },
      { id: 'connect', label: 'Connect editor', path: '/connect', icon: 'connect', keywords: 'mcp keys cursor claude code' },
      { id: 'extension', label: 'Chrome extension', path: '/extension', icon: 'extension', keywords: 'browser' },
      { id: 'apikeys', label: 'API keys', path: '/settings/api', icon: 'key', keywords: 'http api token' },
      { id: 'agency', label: 'Agency', path: '/agency', icon: 'agency', min: 'agency', feature: 'agency', keywords: 'clients white label' },
      { id: 'reports', label: 'Client reports', path: '/reports', icon: 'reports', min: 'agency', feature: 'agency', keywords: 'agency pdf' },
      { id: 'bulk', label: 'Bulk runs', path: '/bulk', icon: 'bulk', min: 'agency', feature: 'agency', keywords: 'csv many sites' },
      { id: 'usage', label: 'Usage & billing', path: '/account/usage', icon: 'usage', keywords: 'credits invoices plan subscription' },
      { id: 'settings', label: 'Settings', path: '/account', icon: 'settings', keywords: 'account profile sign out' },
    ],
  },
];

export const NAV_ITEMS = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.id })));
export const navItem = (id) => NAV_ITEMS.find((i) => i.id === id) || null;

const RANK = { free: 0, pro: 1, team: 2, agency: 3 };
export const planRank = (key) => RANK[key] ?? 0;

/**
 * The plan the app should treat this person as on.
 *   profilePaid    their own Pro subscription is live (useAccount's paid)
 *   creditPlan     credit_status.plan, the plan their credits come from
 *   workspacePlan  the plan of the workspace they are working in
 *   welcomePlan    ?welcome=<plan> just after checkout, before the webhook lands
 */
export function planState({ profilePaid = false, creditPlan = null, workspacePlan = null, welcomePlan = null } = {}) {
  const known = (k) => (k && PLANS[k] ? k : null);
  const candidates = [known(workspacePlan), known(creditPlan), profilePaid ? 'pro' : null, known(welcomePlan)].filter(Boolean);
  const plan = candidates.sort((a, b) => planRank(b) - planRank(a))[0] || 'free';
  return { plan, paid: plan !== 'free', name: PLANS[plan].name };
}

// No upgrade prompts for anyone on a paid plan.
export const showUpgrade = (state) => !state?.paid;

export function isLocked(item, state) {
  if (!item?.min) return false;
  return planRank(state?.plan || 'free') < planRank(item.min);
}

// The marketing nav's account slot: { signIn, openApp, plans }. Signed out
// sees "Sign in" and "See plans"; signed in sees "Open app", and "See plans"
// only on Free. While the session loads it shows nothing, so a paid account
// never sees an upsell flash. `paid` is useAccount's (their own Pro) or any
// paid workspace plan.
export function navActions({ enabled = true, loading = false, user = null, paid = false } = {}) {
  if (!enabled) return { signIn: false, openApp: false, plans: true };
  if (loading) return { signIn: false, openApp: false, plans: false };
  if (!user) return { signIn: true, openApp: false, plans: true };
  return { signIn: false, openApp: true, plans: !paid };
}

// The pricing page's button on a plan card: "Open the app" for the plan you
// are on, else the existing buy / sign-in action.
export function pricingAction({ user = null, plan = 'free', card }) {
  if (user && plan === card && plan !== 'free') return 'open_app';
  return 'default';
}

// The page an item opens, given the project last opened in this browser.
export function itemHref(item, projectId = null) {
  if (!item.project) return item.path;
  if (!projectId) return `/projects?for=${encodeURIComponent(item.id)}`;
  const q = new URLSearchParams({ [item.project]: projectId });
  if (item.tab) q.set('tab', item.tab);
  return `${item.path}?${q}`;
}

// The href for a project picked from /projects?for=<item id>, or null.
export function forProjectHref(itemId, projectId) {
  const item = navItem(itemId);
  return item?.project ? itemHref(item, projectId) : null;
}

// Which item is the current page. The project page's tabs count as their
// own items; any other project page counts as Projects.
export function activeItem(pathname, search = '') {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';
  const tab = new URLSearchParams(search).get('tab');
  const exact = NAV_ITEMS.filter((i) => i.path === path);
  if (exact.length) return (exact.find((i) => i.tab && i.tab === tab) || exact.find((i) => !i.tab) || null)?.id || (path === '/projects/view' ? 'projects' : null);
  const below = NAV_ITEMS.filter((i) => path.startsWith(`${i.path}/`)).sort((a, b) => b.path.length - a.path.length)[0];
  if (below) return below.id;
  return null;
}

// The command palette's quick actions.
export const ACTIONS = [
  { id: 'act-read', label: 'Read a site', hint: 'Saves it as a project. 1 credit.', href: '/dashboard#read', keywords: 'extract new project url' },
  { id: 'act-retheme', label: 'Re-theme a repo', hint: 'Open a pull request in a site’s design', href: '/retheme', keywords: 'pull request' },
  { id: 'act-competitor', label: 'Add a competitor', hint: 'Watch their key pages', href: '/intel', keywords: 'intel watch market' },
  { id: 'act-editor', label: 'Connect an editor', hint: 'Brand rules over MCP in Cursor or Claude Code', href: '/connect', keywords: 'mcp key cursor claude windsurf' },
  { id: 'act-team', label: 'Create a team workspace', hint: 'Invite people and share a brand', href: '/workspace?new=1', keywords: 'invite members' },
  { id: 'act-billing', label: 'Open usage and billing', hint: 'Credits, invoices and your plan', href: '/account/usage', keywords: 'invoice plan cancel' },
];

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

// Score how well text matches a query: every query word must start a word of
// the label or keywords ("st" finds Stack, not "request"); a label that
// starts with the query ranks first. 0 means no match.
export function matchScore(query, label, keywords = '') {
  const q = norm(query).trim();
  if (!q) return 1;
  const l = norm(label);
  const hay = `${l} ${norm(keywords)}`.split(/[^a-z0-9#]+/).filter(Boolean);
  const words = q.split(/\s+/);
  if (!words.every((w) => hay.some((h) => h.startsWith(w)))) return 0;
  if (l.startsWith(q)) return 4;
  if (l.includes(q)) return 3;
  if (words.every((w) => l.includes(w))) return 2;
  return 1;
}

/**
 * Command palette results for a query, grouped and ranked:
 * [{ group: 'Tools' | 'Projects' | 'Actions', items: [{ id, label, hint, href, locked }] }]
 * projects: [{ id, name, root_url }]
 */
export function paletteResults(query, { projects = [], projectId = null, state = null, limit = 8 } = {}) {
  const rank = (rows) => rows
    .map((r) => ({ ...r, score: matchScore(query, r.label, r.keywords) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score, keywords, ...r }) => r);
  const groupLabel = Object.fromEntries(NAV.map((g) => [g.id, g.label || 'Home']));
  const tools = rank(NAV_ITEMS.map((i) => ({
    id: i.id, label: i.label, hint: groupLabel[i.group], href: itemHref(i, projectId), keywords: i.keywords, locked: isLocked(i, state), feature: i.feature || null, min: i.min || null,
  })));
  const proj = rank(projects.map((p) => {
    let host = '';
    try { host = new URL(p.root_url).hostname.replace(/^www\./, ''); } catch { host = ''; }
    return { id: `p-${p.id}`, label: p.name || host, hint: host, href: `/projects/view?id=${encodeURIComponent(p.id)}`, keywords: host, projectId: p.id };
  }));
  const acts = rank(ACTIONS.map((a) => ({ ...a })));
  return [
    { group: 'Actions', items: acts },
    { group: 'Tools', items: tools },
    { group: 'Projects', items: proj },
  ].filter((g) => g.items.length);
}
