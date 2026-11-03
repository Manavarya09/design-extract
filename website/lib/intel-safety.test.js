// Market Intel network safety: nothing off the competitor's site, nothing
// private, every redirect hop re-checked and pinned.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHostChecker } from './net-guard.js';
import { filterPages, guardedFetchFor, guardedGet, sameSite } from './intel/safety.js';
import { fetchSitemapUrls } from '../../src/discovery.js';
import { discoverPages } from './intel/discover.js';

// DNS for the tests: the competitor is public, its "intranet" name and
// localhost are not.
const DNS = { 'plane.test': '93.184.216.34', 'www.plane.test': '93.184.216.34', 'intranet.plane.test': '10.0.0.7', 'evil.test': '93.184.216.99', 'rebind.plane.test': '127.0.0.1' };
const checker = createHostChecker({ cacheMs: 0, lookup: async (h) => (DNS[h] ? [{ address: DNS[h], family: 4 }] : Promise.reject(new Error('nxdomain'))) });
const assertPublic = (u) => import('./net-guard.js').then((m) => m.assertPublicUrl(u, { checker }));
const O = 'https://plane.test';

test('same site: apex and www only, no subdomains, no odd ports or credentials', () => {
  assert.equal(sameSite('https://www.plane.test/pricing', O), true);
  assert.equal(sameSite('http://plane.test/', O), true);
  assert.equal(sameSite('https://docs.plane.test/', O), false);
  assert.equal(sameSite('https://plane.test.evil.test/', O), false);
  assert.equal(sameSite('https://plane.test:8443/', O), false);
  assert.equal(sameSite('https://user:pw@plane.test/', O), false);
  assert.equal(sameSite('file:///etc/passwd', O), false);
});

test('a sitemap that lists internal and private URLs: none of them is captured or saved', async () => {
  const sitemap = ['http://127.0.0.1/admin', 'http://169.254.169.254/latest/meta-data', 'https://intranet.plane.test/pricing', `${O}/pricing`, `${O}/blog`];
  const discovered = discoverPages({ origin: O, sitemapUrls: sitemap });
  const { pages, blocked } = await filterPages([...discovered, { kind: 'docs', url: 'https://intranet.plane.test/docs' }], O, { assert: assertPublic });
  assert.deepEqual(pages.map((p) => p.url), [`${O}/`, `${O}/pricing`, `${O}/blog`]);
  assert.ok(blocked.every((b) => b.reason === 'off_site'));
  assert.ok(!JSON.stringify(pages).includes('127.0.0.1') && !JSON.stringify(pages).includes('intranet'));
});

test('an off-origin discovered page and a stored page that now resolves privately are dropped', async () => {
  const r = await filterPages([
    { kind: 'home', url: `${O}/` },
    { kind: 'pricing', url: 'https://evil.test/pricing' },
    { kind: 'blog', url: 'https://www.plane.test/blog' },
  ], O, { assert: assertPublic });
  assert.deepEqual(r.pages.map((p) => p.kind), ['home', 'blog']);
  assert.deepEqual(r.blocked, [{ url: 'https://evil.test/pricing', reason: 'off_site' }]);
  const bad = await filterPages([{ kind: 'home', url: 'https://plane.test/' }], 'https://plane.test', { assert: async () => ({ ok: false, reason: 'Hostname resolves to a non-public address' }) });
  assert.deepEqual(bad.pages, []);
});

function fakeFetch(routes, seen = []) {
  return async (url, init) => {
    seen.push({ url, dispatcher: !!init.dispatcher, redirect: init.redirect });
    const r = routes[url];
    if (!r) return new Response('nope', { status: 404 });
    if (r.location) return new Response(null, { status: r.status || 302, headers: { location: r.location } });
    return new Response(r.body, { status: 200 });
  };
}
const noPin = async () => ({ pinned: true });

test('a redirect to 127.0.0.1 is blocked before it is requested', async () => {
  const seen = [];
  const fetchImpl = fakeFetch({ [`${O}/robots.txt`]: { location: 'http://127.0.0.1/robots.txt' } }, seen);
  const r = await guardedGet(`${O}/robots.txt`, { site: O, checker, fetchImpl, dispatcherFor: noPin });
  assert.equal(r.ok, false);
  assert.deepEqual(seen.map((s) => s.url), [`${O}/robots.txt`], '127.0.0.1 is never fetched');
  assert.equal(seen[0].redirect, 'manual');
  assert.equal(seen[0].dispatcher, true, 'the connection is pinned to the checked address');
});

test('a redirect to a same-site name that resolves privately is blocked too', async () => {
  const seen = [];
  const fetchImpl = fakeFetch({ [`${O}/sitemap.xml`]: { location: 'https://rebind.plane.test/sitemap.xml' } }, seen);
  // rebind.plane.test is off the site; and even www. resolving privately would fail the address check.
  assert.equal((await guardedGet(`${O}/sitemap.xml`, { site: O, checker, fetchImpl, dispatcherFor: noPin })).ok, false);
  assert.equal(seen.length, 1);
});

test('same-site redirects are followed and read', async () => {
  const fetchImpl = fakeFetch({ [`${O}/robots.txt`]: { location: 'https://www.plane.test/robots.txt' }, 'https://www.plane.test/robots.txt': { body: 'User-agent: *\nAllow: /' } });
  const r = await guardedGet(`${O}/robots.txt`, { site: O, checker, fetchImpl, dispatcherFor: noPin });
  assert.equal(r.ok, true);
  assert.match(r.text, /Allow/);
});

test('the sitemap reader, given the guarded fetch, never reaches a private address', async () => {
  const seen = [];
  const routes = {
    [`${O}/robots.txt`]: { body: `Sitemap: ${O}/sitemap.xml\nSitemap: http://127.0.0.1/internal.xml` },
    [`${O}/sitemap.xml`]: { body: `<urlset><url><loc>${O}/pricing</loc></url><url><loc>http://10.0.0.7/admin</loc></url></urlset>` },
  };
  const urls = await fetchSitemapUrls(`${O}/`, { fetchImpl: guardedFetchFor({ site: O, checker, dispatcherFor: noPin, fetchImpl: fakeFetch(routes, seen) }) });
  assert.ok(seen.every((s) => s.url.startsWith(O)), 'only the site itself is fetched');
  assert.ok(!seen.some((s) => s.url.includes('127.0.0.1')));
  const pages = await filterPages(discoverPages({ origin: O, sitemapUrls: urls }), O, { assert: assertPublic });
  assert.deepEqual(pages.pages.map((p) => p.url), [`${O}/`, `${O}/pricing`]);
});
