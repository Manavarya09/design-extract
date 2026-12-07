// Which host serves which page. designlang.app is the marketing site and
// app.designlang.app is the product; both serve the same static export
// (scripts/build-static.mjs), and the Worker in cloudflare/site.js sends each
// request to the right host with routeRequest(). The app shell
// (app/components/app) and the marketing nav use isAppPath() for the same
// decision, so a page never shows the wrong chrome. Pure, so the tests can
// pin it (app-routes.test.js).

export const SITE_HOST = 'designlang.app';
export const WWW_HOST = `www.${SITE_HOST}`;
export const APP_HOST = 'app.designlang.app';
export const SITE_ORIGIN = `https://${SITE_HOST}`;
export const APP_ORIGIN = `https://${APP_HOST}`;

// The overview. The app host's "/" goes here, query kept (?welcome=pro). No
// trailing slash: the export writes dashboard.html, which the assets serve at
// /dashboard (html_handling auto-trailing-slash).
export const APP_HOME = '/dashboard';

// Slop Score share pages are rendered by the API server; designlang.app/s/<id>
// is the link people share.
export const API_ORIGIN = 'https://api.designlang.app';
export const PROXIED_PREFIX = '/s/';

// A page proxied from the API server names its own build's assets as
// /_next/...; under designlang.app those must come from the API host.
export function absolutizeNext(html, origin = API_ORIGIN) {
  return String(html)
    .replace(/(\s(?:src|href)=["'])\/_next\//g, `$1${origin}/_next/`)
    .replace(/url\((["']?)\/_next\//g, `url($1${origin}/_next/`);
}

// A proxied share page is served as finished HTML: its scripts are dropped.
// Hydrating it under designlang.app fails (React "Connection closed" on a
// client component from the API build) and blanked the page; everything it
// shows is already in the server-rendered HTML. JSON-LD stays for search.
export function staticShare(html) {
  return String(html)
    .replace(/<script\b(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<link\b[^>]*\bas=["']script["'][^>]*>/gi, '')
    .replace(/<link\b[^>]*\brel=["']modulepreload["'][^>]*>/gi, '');
}

// Every route that belongs to the product. A path matches a prefix when it
// is the prefix itself or sits below it (/projects/view matches /projects).
// /log is public (published changelogs); only /log/manage is the app.
export const APP_PREFIXES = Object.freeze([
  '/dashboard', '/read', '/score', '/brand', '/verify', '/studio-preview',
  '/retheme', '/guard', '/intel',
  '/projects', '/search', '/history',
  '/debt', '/fonts', '/monitors', '/compete', '/assistant', '/log/manage',
  '/workspace', '/integrations', '/connect', '/extension', '/settings',
  '/account', '/agency', '/bulk', '/reports', '/admin',
]);

function cleanPath(pathname) {
  const p = String(pathname || '/').split(/[?#]/)[0] || '/';
  return p.length > 1 ? p.replace(/\/+$/, '') || '/' : p;
}

export function isAppPath(pathname) {
  const p = cleanPath(pathname);
  return APP_PREFIXES.some((pre) => p === pre || p.startsWith(`${pre}/`));
}

// Files both hosts serve as they are: the build's scripts and styles, images,
// fonts, the 404 page, robots.txt and the like (anything with an extension).
export function isSharedPath(pathname) {
  const p = cleanPath(pathname);
  if (p.startsWith('/_next/')) return true;
  if (p === '/404') return true;
  const last = p.slice(p.lastIndexOf('/') + 1);
  return /\.[a-z0-9]{1,8}$/i.test(last);
}

// Pages a static export cannot list one by one: every /log/<ref>,
// /ds/<ref>/<page...> and /brief/<id> is answered by one shell page that reads
// the address in the browser. The Worker serves the shell under the visited
// URL. `pages` are the real pages under the same prefix, served as they are
// (/log/manage among them, which belongs to the app).
// The public site has no /log, /ds or /brief pages (they belong to the app
// build), so it has no shells to serve.
export const SHELLS = Object.freeze([]);

// The shell page that answers this path, or null when it is a real page.
export function shellFor(pathname) {
  const p = cleanPath(pathname);
  if (isSharedPath(p)) return null;
  for (const s of SHELLS) {
    if (!p.startsWith(`${s.prefix}/`)) continue;
    if (s.pages.some((x) => p === x || p.startsWith(`${x}/`))) return null;
    return s.shell;
  }
  return null;
}

/**
 * What to do with a request URL:
 *   { action: 'pass' }                          serve the static file
 *   { action: 'redirect', location, status }    send the browser elsewhere
 *   { action: 'proxy', location }               fetch it from the API server
 *   { action: 'rewrite', location }             serve that page (a shell) under this URL
 * www.designlang.app and plain http on any of our hosts move (301) to the
 * https apex or app host, in one hop: a www link to an app page goes straight
 * to the app host. Hosts other than ours (localhost, *.workers.dev previews)
 * always pass, so a preview serves every page, shells included.
 */
export function routeRequest(rawUrl) {
  let url;
  try { url = new URL(rawUrl); } catch { return { action: 'pass' }; }
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  const tail = `${path}${url.search}`;

  if ((host === WWW_HOST || host === SITE_HOST || host === APP_HOST) && (host === WWW_HOST || url.protocol === 'http:')) {
    const canonical = `https://${host === WWW_HOST ? SITE_HOST : host}${tail}`;
    const next = routeRequest(canonical);
    if (next.action === 'redirect') return { ...next, status: 301 };
    return { action: 'redirect', status: 301, location: canonical };
  }

  if (host === SITE_HOST) {
    if (path.startsWith(PROXIED_PREFIX)) return { action: 'proxy', location: `${API_ORIGIN}${tail}` };
    if (isAppPath(path)) return { action: 'redirect', status: 301, location: `${APP_ORIGIN}${tail}` };
    const shell = shellFor(path);
    return shell ? { action: 'rewrite', location: shell } : { action: 'pass' };
  }
  if (host === APP_HOST) {
    if (path === '/' || path === '') return { action: 'redirect', status: 302, location: `${APP_ORIGIN}${APP_HOME}${url.search}` };
    if (isAppPath(path) || isSharedPath(path)) return { action: 'pass' };
    return { action: 'redirect', status: 301, location: `${SITE_ORIGIN}${tail}` };
  }
  const shell = isAppPath(path) ? null : shellFor(path);
  return shell ? { action: 'rewrite', location: shell } : { action: 'pass' };
}

// An absolute link to a page of the product from wherever the page is open.
// On the two real hosts it is the app host; elsewhere (localhost, previews)
// it stays relative so local builds keep working.
export function appHref(path = APP_HOME, hostname = typeof window === 'undefined' ? '' : window.location.hostname) {
  const p = path.startsWith('/') ? path : `/${path}`;
  const h = String(hostname || '').toLowerCase();
  if (h === SITE_HOST || h === `www.${SITE_HOST}`) return `${APP_ORIGIN}${p}`;
  return p;
}

// The same for marketing pages linked from inside the app.
export function siteHref(path = '/', hostname = typeof window === 'undefined' ? '' : window.location.hostname) {
  const p = path.startsWith('/') ? path : `/${path}`;
  return String(hostname || '').toLowerCase() === APP_HOST ? `${SITE_ORIGIN}${p}` : p;
}

// Marketing pages where a sign-in is the first step of buying: the buyer
// comes back to the same page and carries on to checkout.
export const STAY_PATHS = Object.freeze(['/pricing']);

// Where people land on the site once signed in: the library, with the
// "Your brand" form open. The app (app.designlang.app) is paused, so nothing
// on the site sends people there after sign-in.
export const SITE_HOME = '/library?brand=add';

// Where OAuth sends people back after sign-in. Signing in on the marketing
// site lands on the library with the brand form open, except when the caller
// asks to stay (signing in to copy a prompt), which returns to the same page.
// Signing in inside the app returns to the same page. Anywhere else
// (localhost) it is the page you were on.
export function oauthRedirect(href, { stay = false } = {}) {
  let url;
  try { url = new URL(href); } catch { return href; }
  const host = url.hostname.toLowerCase();
  if (host === SITE_HOST || host === `www.${SITE_HOST}`) {
    if (isAppPath(url.pathname)) return `${APP_ORIGIN}${url.pathname}${url.search}`;
    if (stay || STAY_PATHS.includes(cleanPath(url.pathname))) return `${SITE_ORIGIN}${url.pathname}${url.search}`;
    return `${SITE_ORIGIN}${SITE_HOME}`;
  }
  url.hash = '';
  return url.toString();
}
