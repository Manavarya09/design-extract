// Marketing data: feature and comparison shape, honest-claims guards, the
// search index and JSON-LD builders. Run: node --test lib/marketing/marketing.test.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEATURES, FEATURE_ORDER, featureList } from './features.js';
import { COMPARISONS, COMPARE_ORDER, BENCH } from './compare.js';
import { DOCS, docsByGroup, EXTERNAL_DOCS } from './docs.js';
import { buildIndex, search } from './search.js';
import { featureLd, faqLd, compareLd } from './schema.js';

const cli = JSON.parse(readFileSync(new URL('../docs/cli-reference.json', import.meta.url), 'utf8'));

test('the eight flagship features exist, with every section', () => {
  assert.deepEqual(FEATURE_ORDER, ['time-machine', 'design-debt', 'monitoring', 'brand-context', 'deep-crawl', 'verified-clone', 'competitor-watch', 'agency']);
  for (const f of featureList()) {
    assert.ok(['live', 'planned'].includes(f.status), f.slug);
    assert.equal(f.h1.length, 3, f.slug);
    assert.ok(f.how.length >= 4 && f.uses.length === 3 && f.faq.length >= 4 && f.facts.length === 3, f.slug);
    assert.ok(f.cta.href.startsWith('/'), f.slug);
  }
});

test('planned features say so in their copy and never claim to be available', () => {
  for (const f of featureList().filter((x) => x.status === 'planned')) {
    assert.match(f.lede, /planned/i, f.slug);
    assert.doesNotMatch(f.h1.join(''), /now available|launch/i, f.slug);
  }
  // Design Debt and Verified Clone shipped; nothing flagship is planned now.
  assert.deepEqual(featureList().filter((x) => x.status === 'planned').map((x) => x.slug), []);
});

test('every feature links to a docs page that exists', () => {
  const slugs = new Set(DOCS.map((d) => d.slug));
  // The public site hides the hosted product's docs (the cloud-* pages).
  for (const f of featureList()) assert.ok(slugs.has(f.docs) || /^cloud-/.test(f.docs), `${f.slug} -> ${f.docs}`);
});

test('no all-caps eyebrow text and no gradient words in marketing copy', () => {
  const strings = JSON.stringify([FEATURES, COMPARISONS, DOCS]);
  assert.doesNotMatch(strings, /gradient/i);
  for (const f of featureList()) for (const [, label] of f.facts) assert.notEqual(label, label.toUpperCase());
});

test('the dembrandt benchmark numbers match the recorded bench file', () => {
  const md = readFileSync(new URL('../../../bench/results/2026-11-03-after.md', import.meta.url), 'utf8');
  assert.match(md, new RegExp(`Primary colour correct \\| ${BENCH.designlang.primary}`));
  assert.match(md, new RegExp(`Median time \\| ${BENCH.designlang.median.replace(' ', '')} \\| ${BENCH.rival.median.replace(' ', '')}`));
  assert.match(md, new RegExp(`${BENCH.rival.primary}`));
  assert.equal(BENCH.sites, 8);
  assert.equal(BENCH.date, '3 November 2026');
});

test('comparison rows have a verdict and a source for each rival', () => {
  assert.deepEqual(COMPARE_ORDER, ['dembrandt', 'tokens-studio']);
  for (const c of COMPARE_ORDER.map((slug) => COMPARISONS[slug])) {
    assert.ok(c.sources.length >= 1 && c.sources.every(([, href]) => /^https:\/\//.test(href)), c.slug);
    for (const row of c.rows) assert.ok(['us', 'them', 'tie', 'neutral'].includes(row[3]), `${c.slug}: ${row[0]}`);
    assert.ok(c.faq.length >= 3, c.slug);
  }
  // Dembrandt is ahead on several rows: the page has to show that.
  assert.ok(COMPARISONS.dembrandt.rows.filter((r) => r[3] === 'them').length >= 4);
});

test('docs: unique slugs, known groups, and the required guides', () => {
  const slugs = DOCS.map((d) => d.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const need of ['getting-started', 'cli-reference', 'mcp', 'github-action', 'figma-plugin']) {
    assert.ok(slugs.includes(need), need);
  }
  assert.equal(docsByGroup().reduce((n, g) => n + g.docs.length, 0), DOCS.length);
  for (const d of DOCS) assert.doesNotMatch(d.slug, /^cloud-/, 'hosted docs stay off the public site');
});

test('internal links in docs point at pages that exist', () => {
  const known = new Set(['/watch', '/monitors', '/history', '/compete', '/intel', '/agency', '/workspace', '/integrations', '/extension', '/projects/deep', '/docs/api']);
  for (const d of DOCS) known.add(`/docs/${d.slug}`);
  const bad = [];
  for (const d of DOCS) {
    for (const m of JSON.stringify(d.blocks).matchAll(/\]\((\/[^)#]*)/g)) if (!known.has(m[1])) bad.push(`${d.slug}: ${m[1]}`);
  }
  assert.deepEqual(bad, []);
});

const index = buildIndex({ docs: DOCS, features: featureList(), comparisons: Object.values(COMPARISONS), cli, external: EXTERNAL_DOCS });

test('search finds guides, commands, features and comparisons', () => {
  // Nothing is sold, so there is no billing page to find.
  assert.ok(!index.some((e) => e.href === '/docs/billing'));
  assert.deepEqual(search(index, 'billing credits'), []);
  assert.ok(search(index, 'verify').some((r) => r.href === '/docs/cli-reference#verify'));
  assert.equal(search(index, 'time machine')[0].href, '/features/time-machine');
  assert.ok(search(index, 'dembrandt').some((r) => r.href === '/compare/dembrandt'));
  assert.ok(search(index, 'figma').some((r) => r.href === '/docs/figma-plugin'));
});

test('search needs every word, ignores case and returns nothing for gibberish', () => {
  assert.deepEqual(search(index, 'zzzzqqqq'), []);
  assert.deepEqual(search(index, '   '), []);
  assert.deepEqual(search(index, 'MCP ZZZZQQQQ'), []);
  assert.equal(search(index, 'MCP').length > 0, true);
  assert.ok(search(index, 'mcp', 3).length <= 3);
});

test('nothing is sold: no plan names, prices, credits or pricing links in our own copy', () => {
  // Rivals’ prices stay in the comparison rows, so only our column, the docs and the features are checked.
  const ours = JSON.stringify([FEATURES, DOCS, Object.values(COMPARISONS).map((c) => [c.rows.map((r) => r[1]), c.verdict?.us])]);
  assert.doesNotMatch(ours, /\/pricing|\$\d|\bcredits?\b|\bPro\b|Team plan|Agency plan|upgrade|subscri|refund/i);
});

test('JSON-LD builders produce valid shapes', () => {
  const g = featureLd(FEATURES.monitoring)['@graph'];
  assert.deepEqual(g.map((n) => n['@type']), ['WebPage', 'BreadcrumbList', 'FAQPage', 'SoftwareApplication']);
  assert.equal(g[1].itemListElement[2].item, 'https://designlang.app/features/monitoring');
  // A live feature is described as software you can use.
  assert.ok(featureLd(FEATURES['design-debt'])['@graph'].some((n) => n['@type'] === 'SoftwareApplication'));
  assert.equal(faqLd([['q', 'a']]).mainEntity[0].acceptedAnswer.text, 'a');
  assert.equal(compareLd({ slug: 'x', title: 't', description: 'd', faq: [] })['@graph'][0].url, 'https://designlang.app/compare/x');
});
