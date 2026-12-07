// Sitemap, robots, metadata uniqueness, JSON-LD and llms.txt.
// Run: node --test lib/seo/seo.test.js (from website/). When out/ exists
// (after npm run build:static) the exported pages are checked as well.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sitemap from '../../app/sitemap.js';
import robots, { AI_BOTS } from '../../app/robots.js';
import { PRIVATE_PREFIXES, indexableRoutes } from './routes.js';
import { publishedBrands, loadBrands } from '../brands/brands.js';
import { brandMeta, brandFaq, brandMarkdown } from '../brands/copy.js';
import { GUIDES } from '../marketing/guides.js';
import { DOCS } from '../marketing/docs.js';
import { siteLd, brandLd, guideLd } from '../marketing/schema.js';
import { buildLlms } from './llms.js';
import { featureList } from '../marketing/features.js';
import { routeRequest } from '../app-routes.js';
import { allEntries, entryMeta, relatedEntries, entrySummary } from './design-index.js';

const SITE = 'https://designlang.app';

// robots.txt matching as Google does it: prefix match, '*' wildcard, '$' end.
function blocked(path, rules) {
  return rules.some((r) => {
    const re = new RegExp('^' + r.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$').replace(/\$$/, '$'));
    return re.test(path);
  });
}

test('sitemap: absolute apex URLs, unique, no fragments, valid lastmod', () => {
  const urls = sitemap();
  assert.ok(urls.length > 50 && urls.length < 50000, `${urls.length} urls`);
  const seen = new Set();
  for (const u of urls) {
    assert.ok(u.url.startsWith(SITE), u.url);
    assert.ok(!u.url.startsWith('https://www.'), u.url);
    assert.ok(!u.url.includes('#') && !u.url.includes('?'), u.url);
    assert.ok(!u.url.endsWith('/') || u.url === SITE, `trailing slash ${u.url}`);
    assert.ok(!seen.has(u.url), `duplicate ${u.url}`);
    seen.add(u.url);
    if (u.lastModified) assert.ok(!Number.isNaN(Date.parse(u.lastModified)), `${u.url} lastmod ${u.lastModified}`);
    assert.ok(u.priority > 0 && u.priority <= 1);
  }
});

test('sitemap: every design-system page, guide and doc is listed; bot-check captures are not', () => {
  const urls = new Set(sitemap().map((u) => u.url));
  for (const b of publishedBrands()) assert.ok(urls.has(`${SITE}/design-system/${b.page}`), b.page);
  for (const g of GUIDES) assert.ok(urls.has(`${SITE}/guides/${g.slug}`), g.slug);
  for (const d of DOCS) assert.ok(urls.has(`${SITE}/docs/${d.slug}`), d.slug);
  for (const b of loadBrands().filter((x) => x.blocked)) {
    assert.ok(!urls.has(`${SITE}/design-system/${b.page}`), b.page);
    assert.ok(!urls.has(`${SITE}/gallery/${b.slug}`), b.slug);
  }
  assert.ok(urls.has(`${SITE}/design-systems`) && urls.has(`${SITE}/guides`));
});

test('robots: private routes closed to everyone, public pages open, AI crawlers named', () => {
  const r = robots();
  assert.equal(r.sitemap, `${SITE}/sitemap.xml`);
  const star = r.rules.find((x) => x.userAgent === '*');
  const ai = r.rules.find((x) => Array.isArray(x.userAgent));
  for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) assert.ok(AI_BOTS.includes(bot), bot);
  assert.deepEqual(ai.userAgent, AI_BOTS);
  for (const group of [star, ai]) {
    assert.equal(group.allow, '/');
    assert.ok(!group.disallow.includes('/') && !group.disallow.includes('/_next/'), 'must not block the site or its assets');
    assert.ok(blocked('/api/x', group.disallow), '/api/ should be blocked');
    for (const { path } of indexableRoutes()) assert.ok(!blocked(path, group.disallow), `${path} is in the sitemap but blocked`);
  }
  assert.deepEqual(star.disallow, PRIVATE_PREFIXES);
  // App, account and admin pages never render on designlang.app: the Worker
  // moves them to the app host (which has its own robots.txt), in one hop.
  for (const p of ['/account', '/admin/ops', '/dashboard', '/projects/view', '/log/manage']) {
    const r2 = routeRequest(`${SITE}${p}`);
    assert.equal(r2.action, 'redirect', p);
    assert.equal(r2.status, 301, p);
    assert.ok(r2.location.startsWith('https://app.designlang.app/'), p);
  }
});

test('metadata: design-system pages have unique, well-sized titles and descriptions', () => {
  const titles = new Set();
  const descs = new Set();
  for (const b of publishedBrands()) {
    const m = brandMeta(b);
    assert.ok(m.title.length >= 30 && m.title.length <= 60, `${b.page} title ${m.title.length}`);
    assert.ok(m.description.length >= 70 && m.description.length <= 160, `${b.page} description ${m.description.length}`);
    assert.equal(m.alternates.canonical, `${SITE}/design-system/${b.page}`);
    assert.ok(!titles.has(m.title) && !descs.has(m.description), b.page);
    titles.add(m.title);
    descs.add(m.description);
  }
});

test('design-system pages carry real data only', () => {
  const brands = publishedBrands();
  assert.ok(brands.length >= 25, `${brands.length} brands`);
  for (const b of brands) {
    assert.ok(!b.blocked && b.valid, b.page);
    assert.ok(b.fonts.length && b.typeScale.length >= 4, b.page);
    assert.ok(b.downloads.some((d) => d.key === 'dtcg'), `${b.page} has DTCG tokens`);
    for (const d of b.downloads) assert.ok(existsSync(join(process.cwd(), 'public', d.href)), d.href);
    assert.ok(b.similar.length >= 3 && !b.similar.includes(b.page), b.page);
    for (const s of b.similar) assert.ok(brands.some((x) => x.page === s), `${b.page} -> ${s}`);
    assert.ok(brandFaq(b).length >= 3);
    assert.match(brandMarkdown(b), new RegExp(`^# ${b.name.replace(/[.]/g, '\\.')} design system`));
  }
  // Captures of a bot-check page never become a design-system page.
  for (const b of loadBrands().filter((x) => /just a moment|attention required/i.test(x.siteTitle))) assert.ok(!b.valid, b.page);
});

test('metadata: guides and docs titles and descriptions are unique', () => {
  const titles = [...GUIDES.map((g) => g.metaTitle), ...DOCS.map((d) => d.title), ...publishedBrands().map((b) => brandMeta(b).title)];
  assert.equal(new Set(titles).size, titles.length);
  const descs = [...GUIDES.map((g) => g.description), ...DOCS.map((d) => d.summary)];
  assert.equal(new Set(descs).size, descs.length);
});

test('JSON-LD: no offers or prices, no ratings or reviews, valid page graphs', () => {
  const site = siteLd({ description: 'd', definition: 'x', version: '1.0.0', keywords: ['a'] });
  const json = JSON.stringify(site);
  assert.doesNotMatch(json, /aggregateRating|"review"|ratingValue/);
  const types = site['@graph'].map((n) => n['@type']);
  for (const t of ['Organization', 'WebSite', 'SoftwareApplication']) assert.ok(types.includes(t), t);
  const org = site['@graph'].find((n) => n['@type'] === 'Organization');
  assert.ok(org.logo.url.endsWith('.png'));
  assert.ok(org.sameAs.some((u) => u.includes('github.com')) && org.sameAs.some((u) => u.includes('npmjs.com')) && org.sameAs.some((u) => u.includes('linkedin.com/company/designlang')));
  // Nothing is sold: the software is marked free and carries no offers.
  assert.doesNotMatch(json, /"offers"|Offer|"price|priceCurrency/);
  assert.equal(site['@graph'].find((n) => n['@type'] === 'SoftwareApplication').isAccessibleForFree, true);
  const b = publishedBrands()[0];
  const ld = brandLd(b, brandMeta(b));
  assert.deepEqual(ld['@graph'].map((n) => n['@type']), ['WebPage', 'Dataset', 'BreadcrumbList']);
  for (const g of GUIDES) {
    const gl = guideLd(g);
    const howto = gl['@graph'].find((n) => n['@type'] === 'HowTo');
    assert.equal(howto.step.length, g.steps.length);
    assert.doesNotMatch(JSON.stringify(gl), /`/, `${g.slug} JSON-LD has raw markdown`);
  }
});

test('llms.txt says what is free, names no price or plan, and lists the free tools', () => {
  const txt = buildLlms({
    version: '1.0.0', definition: 'designlang is a tool.',
    guides: GUIDES, docs: DOCS, features: featureList(), brands: publishedBrands(), comparisons: [], indexCount: 1000,
  });
  assert.ok(txt.includes('free and open source (MIT)'));
  assert.ok(txt.includes('free with a Google account, with a daily limit'));
  assert.doesNotMatch(txt, /\/pricing(?![-\w])|\$\d|\bcredits?\b|\bPro (?:plan|is)\b|(?:of|on) Pro\b|a month|## Plans/);
  for (const href of ['/slop', '/design-index', '/leaderboard', '/bench', '/library']) assert.ok(txt.includes(`${SITE}${href}`), href);
  assert.ok(txt.includes('1,000 public sites'));
  // The committed file is generated from the same data.
  const committed = readFileSync(join(process.cwd(), 'public', 'llms.txt'), 'utf8');
  assert.ok(!/\/pricing(?![-\w])/.test(committed) && committed.includes('## Cost'), 'public/llms.txt is stale: run node scripts/gen-seo-files.mjs');
});

test('Design Index entries: search-length titles and descriptions, data-only summaries, linked to each other', () => {
  const all = allEntries();
  if (!all.length) return;
  const titles = new Set();
  for (const e of all) {
    const m = entryMeta(e.domain, e);
    assert.ok(m.title.length <= 70, `${e.domain} title ${m.title.length}`);
    assert.ok(m.description.length <= 160, `${e.domain} description ${m.description.length}`);
    titles.add(m.title);
    assert.ok(entrySummary(e.domain, e).startsWith(e.domain));
  }
  assert.equal(titles.size, all.length);
  // Every entry is linked from at least one other entry page.
  const linked = new Set();
  for (const e of all) {
    const { sameFont, nearby } = relatedEntries(e.domain);
    for (const x of [...sameFont, ...nearby]) { assert.notEqual(x.domain, e.domain); linked.add(x.domain); }
  }
  for (const e of all) assert.ok(linked.has(e.domain), `${e.domain} has no inbound entry link`);
  const map = sitemap().filter((u) => u.url.includes('/design-index/') && !u.url.endsWith('/compare'));
  assert.equal(map.length, all.length);
  for (const u of map) assert.ok(u.lastModified, `${u.url} has no lastmod`);
});

// The exported pages, when a static build is present.
const OUT = join(process.cwd(), 'out');
test('exported pages: unique titles and descriptions, self canonicals, noindex where private', { skip: !existsSync(join(OUT, 'index.html')) && 'no out/ build' }, async () => {
  const { audit } = await import('../../scripts/seo-audit.mjs');
  const r = audit();
  assert.deepEqual(r.dupTitles, [], 'duplicate titles');
  assert.deepEqual(r.dupDescriptions, [], 'duplicate descriptions');
  assert.deepEqual(r.issues.filter((i) => i.sev === 'error'), []);
  const byRoute = Object.fromEntries(r.pages.map((p) => [p.route, p]));
  for (const route of ['/account', '/dashboard', '/admin/ops', '/ds/view', '/s', '/projects']) {
    if (byRoute[route]) assert.match(byRoute[route].robots || '', /noindex/, route);
  }
  for (const p of r.indexable) assert.ok(!PRIVATE_PREFIXES.some((x) => p.route.startsWith(x.replace(/\$$/, ''))) || p.route.startsWith('/s') && p.route !== '/s', `${p.route} is indexable but private`);
});
