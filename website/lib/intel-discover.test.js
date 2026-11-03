// Market Intel: which pages of a competitor are watched.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHtml } from './intel/tree.js';
import { extractPage } from './intel/extract.js';
import { MAX_PAGES, classifyUrl, diffSitemap, discoverPages, sitemapPaths } from './intel/discover.js';

const O = 'https://plane.test';

test('classify: paths, labels, subdomains and locales', () => {
  assert.equal(classifyUrl(`${O}/`, O), 'home');
  assert.equal(classifyUrl(`${O}/pricing`, O), 'pricing');
  assert.equal(classifyUrl(`${O}/plans/`, O), 'pricing');
  assert.equal(classifyUrl(`${O}/de/pricing`, O), 'pricing');
  assert.equal(classifyUrl(`${O}/features/roadmaps`, O), 'product');
  assert.equal(classifyUrl(`${O}/releases`, O), 'changelog');
  assert.equal(classifyUrl(`${O}/now`, O), 'changelog');
  assert.equal(classifyUrl(`${O}/blog/how-we-ship`, O), 'blog');
  assert.equal(classifyUrl(`${O}/jobs`, O), 'careers');
  assert.equal(classifyUrl(`${O}/developers`, O), 'docs');
  assert.equal(classifyUrl('https://docs.plane.test/start', O), 'docs');
  assert.equal(classifyUrl(`${O}/register`, O), 'signup');
  assert.equal(classifyUrl(`${O}/x7`, O, 'Get started'), 'signup');
  assert.equal(classifyUrl(`${O}/x8`, O, "What's new"), 'changelog');
  assert.equal(classifyUrl('https://elsewhere.test/pricing', O), null);
  assert.equal(classifyUrl(`${O}/about`, O), null);
});

test('discover: nav first, index pages over posts, home first, one per kind, at most 8', () => {
  const home = extractPage(parseHtml(readFileSync(new URL('./intel/fixtures/home-saas.html', import.meta.url), 'utf8')), { url: `${O}/`, kind: 'home' });
  const sitemap = [
    `${O}/`, `${O}/pricing`, `${O}/blog`, `${O}/blog/how-we-ship`, `${O}/blog/a/b`, `${O}/changelog/2026-10-agents`,
    `${O}/features/roadmaps`, `${O}/fr/pricing`, `${O}/get-started`, 'https://docs.plane.test/', 'https://evil.test/pricing',
  ];
  const pages = discoverPages({ origin: O, nav: home.nav, links: home.links, sitemapUrls: sitemap });
  assert.deepEqual(pages.map((p) => [p.kind, p.url.replace(O, '')]), [
    ['home', '/'], ['pricing', '/pricing'], ['product', '/features'], ['changelog', '/changelog'],
    ['blog', '/blog'], ['careers', '/careers'], ['docs', '/docs'], ['signup', '/signup'],
  ]);
  assert.equal(pages.length, MAX_PAGES);
  assert.equal(pages.find((p) => p.kind === 'pricing').source, 'nav');
});

test('discover: sitemap fills in what the nav lacks, and the cap holds', () => {
  const pages = discoverPages({ origin: O, nav: [{ label: 'Pricing', href: '/pricing' }], sitemapUrls: [`${O}/changelog`, `${O}/careers/engineer`, `${O}/careers`] });
  assert.deepEqual(pages.map((p) => p.kind), ['home', 'pricing', 'changelog', 'careers']);
  assert.equal(pages.find((p) => p.kind === 'careers').url, `${O}/careers`);
  assert.equal(discoverPages({ origin: O, sitemapUrls: [`${O}/pricing`, `${O}/blog`, `${O}/docs`], max: 2 }).length, 2);
});

test('sitemap paths and their diff', () => {
  const before = sitemapPaths([`${O}/a`, `${O}/b/`, `${O}/de/a`, 'https://x.test/c', `${O}/features/x`], O);
  assert.deepEqual(before, ['/a', '/b', '/features/x']);
  const after = sitemapPaths([`${O}/a`, `${O}/b`, `${O}/features/x`, `${O}/features/agents`], O);
  assert.deepEqual(diffSitemap(before, after), { added: [{ path: '/features/agents', section: 'features' }], removed: [] });
  // A sitemap that came back half empty is not "every page removed".
  assert.deepEqual(diffSitemap(['/1', '/2', '/3', '/4'], ['/1']).removed, []);
});
