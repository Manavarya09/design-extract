import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseSitemapXml, sitemapsFromRobots, rankSitemapUrls, fetchSitemapUrls } from '../src/discovery.js';

describe('sitemap discovery', () => {
  it('parses urlset, index and CDATA locs', () => {
    assert.deepEqual(parseSitemapXml('<urlset><url><loc>https://a.com/x</loc></url><url><loc><![CDATA[https://a.com/y]]></loc></url></urlset>'),
      { isIndex: false, urls: ['https://a.com/x', 'https://a.com/y'] });
    assert.equal(parseSitemapXml('<sitemapindex><sitemap><loc>https://a.com/s1.xml</loc></sitemap></sitemapindex>').isIndex, true);
  });

  it('reads Sitemap: lines from robots.txt', () => {
    assert.deepEqual(sitemapsFromRobots('User-agent: *\nSitemap: https://a.com/s.xml\nsitemap: https://a.com/t.xml'), ['https://a.com/s.xml', 'https://a.com/t.xml']);
  });

  it('ranks key pages first, spreads across sections and skips noise', () => {
    const urls = [
      'https://a.com/', 'https://a.com/login', 'https://a.com/pricing', 'https://a.com/docs/a', 'https://a.com/docs/b', 'https://a.com/docs/c',
      'https://a.com/about', 'https://a.com/blog/post-1', 'https://a.com/de/pricing', 'https://other.com/pricing', 'https://a.com/logo.png',
      'https://a.com/tag/news', 'https://a.com/features',
    ];
    const r = rankSitemapUrls(urls, 'https://a.com/', 4);
    assert.equal(r.length, 4);
    assert.equal(r[0], 'https://a.com/pricing');
    assert.ok(!r.some((u) => /login|other\.com|\/de\/|png|tag/.test(u)));
    assert.equal(r.filter((u) => /\/docs\//.test(u)).length <= 1, true);
  });

  it('fetches via robots.txt and one index level without throwing on failures', async () => {
    const pages = {
      'https://a.com/robots.txt': 'Sitemap: https://a.com/index.xml',
      'https://a.com/index.xml': '<sitemapindex><sitemap><loc>https://a.com/p.xml</loc></sitemap><sitemap><loc>https://a.com/images.xml</loc></sitemap></sitemapindex>',
      'https://a.com/p.xml': '<urlset><url><loc>https://a.com/pricing</loc></url></urlset>',
    };
    const fetchImpl = async (u) => (pages[u] ? { ok: true, text: async () => pages[u] } : { ok: false, text: async () => '' });
    assert.deepEqual(await fetchSitemapUrls('https://a.com/', { fetchImpl }), ['https://a.com/pricing']);
    assert.deepEqual(await fetchSitemapUrls('https://a.com/', { fetchImpl: async () => { throw new Error('net'); } }), []);
  });
});
