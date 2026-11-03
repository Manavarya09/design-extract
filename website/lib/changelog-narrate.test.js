import { test } from 'node:test';
import assert from 'node:assert/strict';
import { narrateDiff } from './changelog/narrate.js';
import { isSlug, isToken, parseRef, slugFromHost } from './changelog/refs.js';
import { newToken } from './changelog/tokens.js';
import { changelogBadge, relativeTime } from './changelog/badge.js';
import { isIndexable, jsonLd, pageUrl, robotsFor, safeJson } from './changelog/seo.js';

const DIFF = {
  score: 12.345,
  severity: 'major',
  changes: [
    { key: 'colors.palette.#aaaaaa', category: 'colors', kind: 'changed', severity: 'minor', from: '#AAAAAA', to: '#bbbbbb', deltaE: 4.123 },
    { key: 'colors.role.primary', category: 'colors', kind: 'changed', severity: 'major', from: '#5469d4', to: '#635bff', deltaE: 4.1 },
    { key: 'font.heading', category: 'type', kind: 'changed', severity: 'major', from: 'Sohne', to: { family: 'Inter' } },
    { key: 'spacing.base', category: 'spacing', kind: 'changed', severity: 'major', from: 4, to: 8 },
    { key: 'shadows.0', category: 'shadows', kind: 'added', severity: 'minor', to: { layers: [{ x: 0, y: 4, blur: 12, spread: 0 }] } },
  ],
};

test('narrateDiff leads with the most severe change and groups the rest', () => {
  const p = narrateDiff(DIFF);
  assert.match(p.headline, /^Primary moved from #5469d4 to #635bff, and 4 more changes$/);
  assert.equal(p.severity, 'major');
  assert.equal(p.score, 12.3);
  assert.deepEqual(p.counts, { major: 3, minor: 2, patch: 0 });
  assert.equal(p.color.length, 2);
  assert.equal(p.color[0].deltaE, 4.1);
  assert.equal(p.color[1].from, '#aaaaaa');
  assert.equal(p.type[0].text, 'Heading font changed from Sohne to Inter');
  assert.equal(p.spacing[0].text, 'Base spacing unit changed from 4px to 8px');
  assert.equal(p.shape[0].text, 'Added shadow 0px 4px 12px 0px');
});

test('narrateDiff returns null when there is nothing to publish', () => {
  assert.equal(narrateDiff({ changes: [] }), null);
  assert.equal(narrateDiff(null), null);
  assert.equal(narrateDiff({ changes: [{ key: 'x', severity: 'none' }] }), null);
});

test('narrateDiff is deterministic', () => {
  assert.deepEqual(narrateDiff(DIFF), narrateDiff(structuredClone(DIFF)));
});

test('tokens are unguessable and slugs cannot shadow pages or tokens', () => {
  const a = newToken();
  assert.ok(isToken(a));
  assert.notEqual(a, newToken());
  assert.equal(parseRef(a).by, 'token');
  assert.equal(parseRef('stripe-com').by, 'slug');
  assert.equal(parseRef('view'), null);
  assert.equal(parseRef('manage'), null);
  assert.equal(parseRef('has_underscore'), null);
  assert.equal(parseRef('../etc'), null);
  assert.equal(isSlug('a--b'), true);
  assert.equal(slugFromHost('Stripe.com'), 'stripe-com');
  assert.equal(slugFromHost('www.stripe.com'), 'www-stripe-com');
});

test('badge states the last change and escapes text', () => {
  const now = Date.parse('2026-11-12T00:00:00Z');
  assert.equal(relativeTime('2026-11-03T00:00:00Z', now), '9 days ago');
  assert.equal(relativeTime(null, now), 'no changes yet');
  const svg = changelogBadge({ lastChangeAt: '2026-11-03T00:00:00Z' }, now);
  assert.match(svg, /last change 9 days ago/);
  assert.ok(svg.startsWith('<svg'));
  assert.doesNotMatch(changelogBadge({ label: '<x>' }, now), /<x>/);
});

const LOG = { id: 'l1', title: 'Stripe', host: 'stripe.com', site_url: 'https://stripe.com', token: newToken(), slug: 'stripe-com', listed: true, enabled: true, verified_at: '2026-11-01T00:00:00Z' };
const ENTRIES = [{ id: 'e1', occurred_at: '2026-11-03T00:00:00Z', severity: 'major', headline: 'Primary moved </script>', payload: { sentences: ['a', 'b'] } }];

test('only a verified, listed log is indexable', () => {
  assert.equal(isIndexable(LOG), true);
  assert.equal(robotsFor(LOG), 'index,follow');
  assert.equal(robotsFor({ ...LOG, listed: false }), 'noindex,nofollow');
  assert.equal(robotsFor({ ...LOG, verified_at: null }), 'noindex,nofollow');
  assert.equal(robotsFor({ ...LOG, enabled: false }), 'noindex,nofollow');
  assert.equal(pageUrl(LOG), 'https://designlang.app/log/stripe-com');
  assert.equal(pageUrl({ ...LOG, listed: false }, { ref: LOG.token }), `https://designlang.app/log/${LOG.token}`);
});

test('JSON-LD describes the page, its changes and a breadcrumb, and cannot break out of a script tag', () => {
  const ld = jsonLd(LOG, ENTRIES, { ref: LOG.token });
  const types = ld['@graph'].map((n) => n['@type']);
  assert.deepEqual(types, ['CollectionPage', 'BreadcrumbList']);
  const list = ld['@graph'][0].mainEntity.itemListElement;
  assert.equal(list[0].item['@type'], 'Article');
  assert.equal(list[0].item.url, 'https://designlang.app/log/stripe-com#e-e1');
  assert.doesNotMatch(safeJson(ld), /<\/script>/);
});

test('host to slug is one-to-one, so two hosts can never share an address', () => {
  const hosts = ['my-site.com', 'my.site.com', 'stripe.com', 'stripe.io', 'www.stripe.com', 'a-b.c.com', 'a.b-c.com', 'a--b.com', 'a.b.com'];
  const slugs = hosts.map(slugFromHost);
  assert.ok(slugs.every(Boolean));
  assert.equal(new Set(slugs).size, hosts.length);
  assert.equal(slugFromHost('my-site.com'), 'my--site-com');
  assert.equal(slugFromHost('my.site.com'), 'my-site-com');
  // Not hostnames, or too long to be a slug: no slug, so the log stays unlisted.
  for (const bad of ['localhost', '', 'a..com', '-a.com', 'a_b.com', `${'a'.repeat(40)}.com`]) assert.equal(slugFromHost(bad), null);
});
