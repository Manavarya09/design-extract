// Which pages of a competitor to watch: home, pricing, product, changelog,
// blog, careers, docs and signup, found from the sitemap and the nav, at
// most MAX_PAGES. Pure: the worker fetches the sitemap (src/discovery.js,
// same-origin and guarded) and the home page, and passes both in here.

export const MAX_PAGES = 8;
export const KINDS = ['home', 'pricing', 'product', 'changelog', 'blog', 'careers', 'docs', 'signup'];

// Path rules first (the strongest signal), then nav labels.
const RULES = {
  pricing: { path: /^\/(pricing|plans?|prices?|price-plans|buy)(\/|$)/, label: /^(pricing|plans( (&|and) pricing)?|prices)$/i },
  product: { path: /^\/(product|products|features?|platform|solutions?|tour|how-it-works)(\/|$)/, label: /^(product|products|features|platform|solutions?|tour)$/i },
  changelog: { path: /^\/(changelog|change-log|release-notes|releases|whats-new|what-s-new|updates|now|new)(\/|$)/, label: /^(changelog|release notes|what'?s new|updates|now|new)$/i },
  blog: { path: /^\/(blog|news|journal|stories|articles|insights|newsroom|press)(\/|$)/, label: /^(blog|news|journal|stories|newsroom)$/i },
  careers: { path: /^\/(careers|jobs|join-us|join|work-with-us|hiring|about\/careers|company\/careers)(\/|$)/, label: /^(careers|jobs|we'?re hiring|join us)$/i },
  docs: { path: /^\/(docs|documentation|developers?|guides|help|api|reference|learn)(\/|$)/, label: /^(docs|documentation|developers?|api|help( center)?)$/i },
  signup: { path: /^\/(signup|sign-up|register|join|get-started|start|trial|try|onboarding|create-account)(\/|$)/, label: /^(sign up|signup|get started|start (for )?free|try (it )?(for )?free|start free trial|get .{1,20} free|start building|create (an )?account)$/i },
};
// Subdomains a company puts these pages on (docs.example.com, blog.example.com).
const SUBDOMAIN = { docs: /^(docs|developers?|help|support)\./, blog: /^(blog|news)\./, careers: /^(careers|jobs)\./, changelog: /^(changelog|updates)\./, signup: /^(app|dashboard|signup)\./ };
const LOCALE = /^\/[a-z]{2}(-[a-z]{2,4})?(\/|$)/i;

export function bareHost(host) {
  return String(host || '').toLowerCase().replace(/^www\./, '');
}

/** The kind of a URL on this site, or null. */
export function classifyUrl(raw, origin, label = '') {
  let u, home;
  try { u = new URL(raw, origin); home = new URL(origin); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = bareHost(u.hostname);
  const root = bareHost(home.hostname);
  const sameSite = host === root;
  const sub = !sameSite && host.endsWith(`.${root}`) ? host.slice(0, -root.length - 1) + '.' : null;
  if (!sameSite && !sub) return null;
  let path = (u.pathname.replace(/\/+$/, '') || '/').toLowerCase();
  if (sameSite && LOCALE.test(path) && path.split('/').length > 2) path = path.replace(LOCALE, '/');
  if (sameSite && path === '/') return 'home';
  if (sub) {
    for (const [kind, re] of Object.entries(SUBDOMAIN)) if (re.test(sub)) return kind;
    return null;
  }
  for (const kind of KINDS.slice(1)) if (RULES[kind].path.test(path)) return kind;
  const l = String(label || '').trim();
  if (l) for (const kind of KINDS.slice(1)) if (RULES[kind].label.test(l)) return kind;
  return null;
}

function depth(u) {
  return new URL(u).pathname.split('/').filter(Boolean).length;
}

// The index page of a section (/blog, not /blog/post-12), when one exists.
function score(c) {
  const d = depth(c.url);
  const fromNav = c.source === 'nav' ? 30 : c.source === 'link' ? 10 : 0;
  const sub = new URL(c.url).hostname.split('.').length > 2 && !/^www\./.test(new URL(c.url).hostname) ? -5 : 0;
  return fromNav - d * 12 + sub - (new URL(c.url).search ? 20 : 0);
}

/**
 * Pick the pages to watch.
 *   origin       "https://linear.app"
 *   nav          [{ label, href }] from the home page (extract.js)
 *   links        same-origin paths found on the home page
 *   sitemapUrls  absolute URLs from the sitemap
 *   own          true for the user's own site (same pages, nothing extra)
 * -> [{ kind, url, source }], home first, at most MAX_PAGES.
 */
export function discoverPages({ origin, nav = [], links = [], sitemapUrls = [], max = MAX_PAGES } = {}) {
  const home = new URL(origin);
  const candidates = [];
  const add = (href, source, label) => {
    let u;
    try { u = new URL(href, home); } catch { return; }
    u.hash = '';
    const kind = classifyUrl(u.toString(), home.origin, label);
    if (!kind || kind === 'home') return;
    candidates.push({ kind, url: `${u.origin}${u.pathname.replace(/\/+$/, '') || '/'}${u.search}`, source });
  };
  for (const n of nav) if (n?.href) add(n.href, 'nav', n.label);
  for (const l of links) add(l, 'link');
  for (const s of sitemapUrls.slice(0, 5000)) add(s, 'sitemap');

  const best = new Map();
  for (const c of candidates) {
    const cur = best.get(c.kind);
    if (!cur || score(c) > score(cur)) best.set(c.kind, c);
  }
  const pages = [{ kind: 'home', url: `${home.origin}/`, source: 'root' }];
  for (const kind of KINDS.slice(1)) if (best.has(kind)) pages.push(best.get(kind));
  return pages.slice(0, Math.max(1, Math.min(max, MAX_PAGES)));
}

// ---- sitemap diff -----------------------------------------------------------

const SECTION = /^\/(changelog|release-notes|releases|blog|news|product|products|features|solutions|customers|integrations|careers|jobs|docs)(\/|$)/;

/** Paths of a sitemap, normalised (no locale prefix, no trailing slash), capped. */
export function sitemapPaths(urls, origin, cap = 3000) {
  const out = new Set();
  let host;
  try { host = bareHost(new URL(origin).hostname); } catch { return []; }
  for (const raw of urls || []) {
    let u;
    try { u = new URL(raw); } catch { continue; }
    if (bareHost(u.hostname) !== host) continue;
    let p = (u.pathname.replace(/\/+$/, '') || '/').toLowerCase();
    if (LOCALE.test(p) && p.split('/').length > 2) continue;   // a translated copy of another page
    out.add(p);
    if (out.size >= cap) break;
  }
  return [...out].sort();
}

/**
 * Pages that appeared or went since the last sitemap read, grouped by section.
 * A sitemap that shrank to under half (a broken deploy, a timeout) is not
 * read as mass removal.
 */
export function diffSitemap(before, after) {
  if (!before?.length || !after?.length) return { added: [], removed: [] };
  const a = new Set(before), b = new Set(after);
  const added = after.filter((p) => !a.has(p));
  const removed = after.length < before.length * 0.5 ? [] : before.filter((p) => !b.has(p));
  const section = (p) => (SECTION.exec(p)?.[1] || p.split('/')[1] || '').toLowerCase();
  return {
    added: added.map((p) => ({ path: p, section: section(p) })),
    removed: removed.map((p) => ({ path: p, section: section(p) })),
  };
}
