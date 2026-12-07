import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  APP_PREFIXES, PROXIED_PREFIX, SHELLS, staticShare, APP_ORIGIN, SITE_ORIGIN, appHref, shellFor, isAppPath, isSharedPath, oauthRedirect, routeRequest, siteHref,
} from './app-routes.js';
import { respond } from '../cloudflare/site.js';
import { NAV_ITEMS } from './app-nav.js';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const jsonc = (file) => JSON.parse(readFileSync(join(WEB, file), 'utf8').replace(/^\s*\/\/.*$/gm, ''));

test('app paths: prefixes and what sits below them, nothing that only starts the same', () => {
  for (const p of ['/dashboard', '/dashboard/', '/projects/view', '/account/usage', '/log/manage', '/retheme?project=1', '/intel']) {
    assert.equal(isAppPath(p), true, p);
  }
  for (const p of ['/', '/pricing', '/features/brand-context', '/docs', '/log', '/log/view', '/s', '/ds/view', '/gallery', '/accounting', '/guardian', '/brief/abc', '/brief/view']) {
    assert.equal(isAppPath(p), false, p);
  }
});

test('shared files are served on both hosts', () => {
  for (const p of ['/_next/static/chunks/a.js', '/brand-mark.svg', '/robots.txt', '/favicon.ico', '/404']) assert.equal(isSharedPath(p), true, p);
  for (const p of ['/pricing', '/dashboard', '/']) assert.equal(isSharedPath(p), false, p);
});

test('designlang.app sends app routes to the app host with the path and query kept', () => {
  assert.deepEqual(routeRequest('https://designlang.app/projects/view?id=abc&tab=assets'), {
    action: 'redirect', status: 301, location: 'https://app.designlang.app/projects/view?id=abc&tab=assets',
  });
  assert.equal(routeRequest('https://designlang.app/dashboard/').location, 'https://app.designlang.app/dashboard/');
  assert.equal(routeRequest('https://designlang.app/account').location, 'https://app.designlang.app/account');
  for (const p of ['/', '/pricing', '/features', '/docs/mcp', '/gallery/stripe.com', '/brand-mark.svg', '/_next/static/x.js']) {
    assert.deepEqual(routeRequest(`https://designlang.app${p}`), { action: 'pass' }, p);
  }
});

test('app.designlang.app: / is the overview, app routes stay, marketing pages go home', () => {
  assert.deepEqual(routeRequest('https://app.designlang.app/?welcome=pro'), {
    action: 'redirect', status: 302, location: 'https://app.designlang.app/dashboard?welcome=pro',
  });
  assert.equal(routeRequest('https://app.designlang.app/').location, 'https://app.designlang.app/dashboard');
  for (const p of ['/dashboard/', '/retheme', '/guard', '/projects/kit?id=1', '/account/usage', '/_next/static/a.css', '/favicon.svg', '/404']) {
    assert.deepEqual(routeRequest(`https://app.designlang.app${p}`), { action: 'pass' }, p);
  }
  assert.deepEqual(routeRequest('https://app.designlang.app/pricing?interval=year'), {
    action: 'redirect', status: 301, location: 'https://designlang.app/pricing?interval=year',
  });
  assert.equal(routeRequest('https://app.designlang.app/features/agency').location, 'https://designlang.app/features/agency');
});

test('www moves to the apex and http to https, in one hop, path and query kept', () => {
  assert.deepEqual(routeRequest('https://www.designlang.app/pricing?interval=year'), {
    action: 'redirect', status: 301, location: 'https://designlang.app/pricing?interval=year',
  });
  assert.equal(routeRequest('https://www.designlang.app/').location, 'https://designlang.app/');
  assert.deepEqual(routeRequest('http://designlang.app/gallery/stripe-com'), {
    action: 'redirect', status: 301, location: 'https://designlang.app/gallery/stripe-com',
  });
  assert.equal(routeRequest('http://www.designlang.app/docs').location, 'https://designlang.app/docs');
  // An app page on www or http goes straight to the app host.
  assert.deepEqual(routeRequest('https://www.designlang.app/projects/view?id=p1'), {
    action: 'redirect', status: 301, location: 'https://app.designlang.app/projects/view?id=p1',
  });
  assert.equal(routeRequest('http://app.designlang.app/guard').location, 'https://app.designlang.app/guard');
  assert.equal(routeRequest('http://app.designlang.app/').location, 'https://app.designlang.app/dashboard');
  assert.equal(routeRequest('http://app.designlang.app/').status, 301);
  // A share page on www moves to the apex, which then proxies it.
  assert.equal(routeRequest('https://www.designlang.app/s/abc').location, 'https://designlang.app/s/abc');
  // https apex is untouched.
  assert.deepEqual(routeRequest('https://designlang.app/pricing'), { action: 'pass' });
  const r = respond(new Request('http://www.designlang.app/bench'));
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), 'https://designlang.app/bench');
});

test('other hosts (localhost, previews) always pass', () => {
  for (const u of ['http://localhost:3000/pricing', 'http://localhost:3000/dashboard', 'https://designlang.example.workers.dev/', 'not a url']) {
    assert.deepEqual(routeRequest(u), { action: 'pass' }, u);
  }
});

test('the Worker redirects only GET and HEAD, and hands everything else to the assets', () => {
  const r = respond(new Request('https://designlang.app/guard?x=1'));
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), 'https://app.designlang.app/guard?x=1');
  const home = respond(new Request('https://app.designlang.app/?welcome=team'));
  assert.equal(home.status, 302);
  assert.equal(home.headers.get('cache-control'), 'no-store');
  assert.equal(respond(new Request('https://designlang.app/pricing')), null);
  assert.equal(respond(new Request('https://designlang.app/dashboard', { method: 'POST' })), null);
});

test('wrangler.jsonc runs the Worker first for exactly the app routes', () => {
  const site = jsonc('wrangler.jsonc');
  assert.equal(site.main, 'cloudflare/site.js');
  assert.equal(site.assets.binding, 'ASSETS');
  // The funding manifest is answered by the Worker too, so sponsors' tools can read it.
  const want = ['/.well-known/funding-manifest-urls', ...APP_PREFIXES.flatMap((p) => [p, `${p}/*`]), `${PROXIED_PREFIX}*`, ...SHELLS.map((s) => `${s.prefix}/*`)].sort();
  assert.deepEqual([...site.assets.run_worker_first].sort(), want);
  // www is attached here too; a Cloudflare redirect rule 301s it to the apex.
  assert.deepEqual(site.routes.filter((r) => r.pattern !== 'www.designlang.app'), [{ pattern: 'designlang.app', custom_domain: true }]);
});

test('changelogs, docs sites and briefs are served by their shell pages; real pages under them are not', { skip: SHELLS.length === 0 && 'this build has no shell pages' }, () => {
  assert.equal(shellFor('/log/acme'), '/log/view');
  assert.equal(shellFor('/log/u_abc123/'), '/log/view');
  assert.equal(shellFor('/ds/stripe'), '/ds/view');
  assert.equal(shellFor('/ds/stripe/colors'), '/ds/view');
  assert.equal(shellFor('/brief/abcdefghijklmnopqrstuv'), '/brief/view');
  for (const p of ['/log', '/log/view', '/log/embed', '/log/manage', '/log/opengraph-image', '/ds/view', '/brief/view', '/log/__next._full.txt', '/pricing']) {
    assert.equal(shellFor(p), null, p);
  }
  for (const s of SHELLS) for (const p of [s.shell, ...s.pages]) assert.ok(existsSync(join(WEB, `app${p}/page.js`)) || p.endsWith('opengraph-image'), p);

  assert.deepEqual(routeRequest('https://designlang.app/log/acme?x=1'), { action: 'rewrite', location: '/log/view' });
  assert.deepEqual(routeRequest('https://designlang.app/ds/stripe/type'), { action: 'rewrite', location: '/ds/view' });
  assert.deepEqual(routeRequest('https://designlang.app/brief/abcdefghijklmnopqrstuv'), { action: 'rewrite', location: '/brief/view' });
  assert.deepEqual(routeRequest('https://designlang.app/log'), { action: 'pass' });
  assert.deepEqual(routeRequest('https://designlang.app/log/manage'), { action: 'redirect', status: 301, location: 'https://app.designlang.app/log/manage' });
  assert.deepEqual(routeRequest('https://app.designlang.app/log/manage'), { action: 'pass' });
  assert.deepEqual(routeRequest('https://app.designlang.app/log/acme'), { action: 'redirect', status: 301, location: 'https://designlang.app/log/acme' });
  assert.deepEqual(routeRequest('https://designlang.workers.dev/ds/stripe'), { action: 'rewrite', location: '/ds/view' });
});

test('the static build writes no splat rule that could catch a real page', () => {
  const src = readFileSync(join(WEB, 'scripts/build-static.mjs'), 'utf8');
  const rules = src.match(/const REDIRECTS = `([^`]*)`/)[1];
  for (const s of SHELLS) assert.ok(!rules.includes(`${s.prefix}/*`), `${s.prefix}/* is in _redirects`);
});

test('the Worker serves a shell page under the visited URL', { skip: SHELLS.length === 0 && 'this build has no shell pages' }, async () => {
  const site = (await import('../cloudflare/site.js')).default;
  let asked = null;
  const env = { ASSETS: { fetch: (req) => { asked = new URL(req.url); return new Response('ok'); } } };
  await site.fetch(new Request('https://designlang.app/log/acme?limit=5'), env);
  assert.equal(asked.pathname, '/log/view');
  assert.equal(asked.search, '?limit=5');
  await site.fetch(new Request('https://app.designlang.app/log/manage'), env);
  assert.equal(asked.pathname, '/log/manage');
});

// This checkout may hold the public site only, without the app's own config and pages.
test('wrangler.app.jsonc serves the same export on app.designlang.app', { skip: !existsSync(join(WEB, 'wrangler.app.jsonc')) && 'no app config in this checkout' }, () => {
  const app = jsonc('wrangler.app.jsonc');
  const site = jsonc('wrangler.jsonc');
  assert.notEqual(app.name, site.name);
  assert.equal(app.main, site.main);
  assert.equal(app.assets.directory, site.assets.directory);
  assert.deepEqual(app.routes, [{ pattern: 'app.designlang.app', custom_domain: true }]);
  assert.deepEqual(app.assets.run_worker_first, ['/*', '!/_next/*']);
});

test('links between the hosts are absolute only on the real hosts', () => {
  assert.equal(appHref('/dashboard', 'designlang.app'), `${APP_ORIGIN}/dashboard`);
  assert.equal(appHref('/dashboard', 'app.designlang.app'), '/dashboard');
  assert.equal(appHref('/dashboard', 'localhost'), '/dashboard');
  assert.equal(siteHref('/pricing', 'app.designlang.app'), `${SITE_ORIGIN}/pricing`);
  assert.equal(siteHref('/pricing', 'designlang.app'), '/pricing');
});

test('OAuth returns to the app host after a sign-in on the marketing site', () => {
  assert.equal(oauthRedirect('https://designlang.app/'), 'https://designlang.app/library?brand=add');
  assert.equal(oauthRedirect('https://designlang.app/features'), 'https://designlang.app/library?brand=add');
  assert.equal(oauthRedirect('https://designlang.app/retheme?project=p1'), 'https://app.designlang.app/retheme?project=p1');
  assert.equal(oauthRedirect('https://app.designlang.app/guard#rules'), 'https://app.designlang.app/guard');
  assert.equal(oauthRedirect('http://localhost:3000/pricing'), 'http://localhost:3000/pricing');
});

test('OAuth returns to the same marketing page on /pricing or when asked to stay (subscribe, claim)', () => {
  assert.equal(oauthRedirect('https://designlang.app/pricing'), 'https://designlang.app/pricing');
  assert.equal(oauthRedirect('https://designlang.app/pricing/?interval=year#pro'), 'https://designlang.app/pricing/?interval=year');
  assert.equal(oauthRedirect('https://www.designlang.app/pricing'), 'https://designlang.app/pricing');
  assert.equal(oauthRedirect('https://designlang.app/features/agency', { stay: true }), 'https://designlang.app/features/agency');
  assert.equal(oauthRedirect('https://designlang.app/features/agency', { stay: false }), 'https://designlang.app/library?brand=add');
  // An app page still goes to the app host, stay or not.
  assert.equal(oauthRedirect('https://designlang.app/guard', { stay: true }), 'https://app.designlang.app/guard');
  assert.equal(oauthRedirect('http://localhost:3000/pricing', { stay: true }), 'http://localhost:3000/pricing');
});

// Every page under app/ either belongs to the app (and the sidebar reaches
// it) or is a marketing / public page. Nothing is orphaned.
function pages(dir, base = '') {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === 'api' || name.startsWith('_') || name === 'components') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...pages(full, `${base}/${name}`));
    else if (name === 'page.js') out.push(base || '/');
  }
  return out;
}

// App pages reached from inside another page rather than the sidebar.
const REACHED_FROM_A_PAGE = {
  '/projects/view': '/projects', '/projects/diff': '/projects/view', '/projects/tokens': '/projects/view', '/projects/debt': '/projects/view',
  '/projects/history': '/projects/view', '/projects/system': '/projects/view', '/fonts': '/projects/view',
  '/integrations': '/monitors', '/debt/report': '/projects/debt', '/intel/competitor': '/intel',
  '/workspace/join': 'an invite link', '/admin/ops': 'operators only',
};

// Tools that are built but not part of the product's story yet. They keep
// working by URL; nothing in the sidebar or the project page sends people there.
const PARKED = [
  '/agency', '/assistant', '/bulk', '/compete', '/debt', '/extension', '/guard', '/history', '/log/manage',
  '/projects/deep', '/projects/docs', '/projects/guidelines', '/projects/kit', '/reports', '/search',
];

test('every app page is in the sidebar or linked from a page that is', () => {
  const hrefs = new Set(NAV_ITEMS.map((i) => i.path));
  const appPages = pages(join(WEB, 'app')).filter(isAppPath);
  if (!appPages.length) return; // the public site alone: no app pages to check
  assert.ok(appPages.length > 20);
  for (const p of appPages) {
    assert.ok(hrefs.has(p) || REACHED_FROM_A_PAGE[p] || PARKED.includes(p), `${p} has no way in from the app`);
  }
  for (const i of NAV_ITEMS) assert.equal(isAppPath(i.path), true, `${i.id} points outside the app`);
  assert.ok(existsSync(join(WEB, 'app/dashboard/page.js')));
});

test('the marketing sitemap lists no page that redirects to the app', async () => {
  const { indexableRoutes } = await import('./seo/routes.js');
  for (const r of indexableRoutes()) assert.equal(isAppPath(r.path), false, r.path);
});

test('a proxied share page loses its scripts but keeps its content and JSON-LD', () => {
  const html = '<head><link rel="preload" as="script" href="/_next/a.js"><script src="/_next/b.js" async></script><script type="application/ld+json">{"@type":"WebPage"}</script></head><body><h1>Score 5/100</h1><script>self.__next_f.push([1,"x"])</script></body>';
  const out = staticShare(html);
  assert.ok(out.includes('<h1>Score 5/100</h1>'));
  assert.ok(out.includes('application/ld+json'));
  assert.ok(!out.includes('__next_f'));
  assert.ok(!out.includes('b.js'));
  assert.ok(!out.includes('as="script"'));
});
