import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atomFeed, rssFeed } from './changelog/feeds.js';

const LOG = { id: 'log1', title: 'A & B <site>', host: 'example.com', created_at: '2026-10-01T00:00:00Z' };
const URLS = { page: 'https://designlang.app/log/example-com', self: 'https://api.designlang.app/api/log/example-com/feed.xml' };
const ENTRIES = [
  { id: 'old', occurred_at: '2026-10-05T00:00:00Z', severity: 'minor', headline: 'Added color #112233', payload: { sentences: ['Added color #112233'], color: [{ label: 'Palette color', from: null, to: '#112233' }] } },
  { id: 'new', occurred_at: '2026-11-02T00:00:00Z', severity: 'major', headline: 'Primary moved from #5469d4 to #635bff\u0001', payload: { sentences: ['x < y'], color: [{ label: 'Primary', from: '#5469d4', to: '#635bff' }], score: 9.5 } },
];

test('atom feed is newest first, escaped and carries entry anchors', () => {
  const xml = atomFeed(LOG, ENTRIES, URLS);
  assert.ok(xml.indexOf('id>tag:designlang.app,2026:log/log1/new') < xml.indexOf('log/log1/old'));
  assert.match(xml, /<title>A &amp; B &lt;site&gt; design changelog<\/title>/);
  assert.match(xml, /href="https:\/\/designlang\.app\/log\/example-com#e-new"/);
  assert.match(xml, /<updated>2026-11-02T00:00:00\.000Z<\/updated>/);
  assert.doesNotMatch(xml, /\u0001/);
});

test('rss feed has items with stable guids and a self link', () => {
  const xml = rssFeed(LOG, ENTRIES, URLS);
  assert.match(xml, /<rss version="2\.0"/);
  assert.equal((xml.match(/<item>/g) || []).length, 2);
  assert.match(xml, /<guid isPermaLink="false">log1\/new<\/guid>/);
  assert.match(xml, /rel="self"/);
});

test('an empty log still produces a valid feed', () => {
  const xml = atomFeed(LOG, [], URLS);
  assert.match(xml, /<updated>2026-10-01T00:00:00\.000Z<\/updated>/);
  assert.doesNotMatch(xml, /<entry>/);
});
