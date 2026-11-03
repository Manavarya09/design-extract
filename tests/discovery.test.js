import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isSameOrigin, parseSitemapXml, sitemapsFromRobots, rankSitemapUrls, fetchSitemapUrls } from '../src/discovery.js';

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

  it('only treats the same scheme, host and port as same-origin', () => {
    assert.equal(isSameOrigin('https://a.com/x', 'https://a.com/'), true);
    assert.equal(isSameOrigin('https://a.com:443/x', 'https://a.com/'), true);
    for (const u of ['http://a.com/x', 'https://a.com:8443/x', 'https://www.a.com/x', 'file:///etc/passwd', 'http://127.0.0.1/', 'nonsense']) {
      assert.equal(isSameOrigin(u, 'https://a.com/'), false, u);
    }
  });

  it('ignores cross-origin Sitemap: lines and never requests internal hosts', async () => {
    const seen = [];
    const fetchImpl = async (u) => {
      seen.push(u);
      if (u.endsWith('/robots.txt')) return { ok: true, status: 200, text: async () => 'Sitemap: http://169.254.169.254/latest\nSitemap: https://a.com/s.xml' };
      return { ok: true, status: 200, text: async () => '<urlset><url><loc>https://a.com/pricing</loc></url></urlset>' };
    };
    assert.deepEqual(await fetchSitemapUrls('https://a.com/', { fetchImpl }), ['https://a.com/pricing']);
    assert.ok(seen.every((u) => u.startsWith('https://a.com/')), seen.join());
  });

  it('re-checks every redirect hop and uses manual redirects', async () => {
    const seen = [];
    const fetchImpl = async (u, opts) => {
      seen.push(u);
      assert.equal(opts.redirect, 'manual');
      if (u === 'https://a.com/robots.txt') return { ok: false, status: 302, headers: new Headers({ location: 'http://10.0.0.5/robots.txt' }), text: async () => '' };
      return { ok: false, status: 404, headers: new Headers(), text: async () => '' };
    };
    assert.deepEqual(await fetchSitemapUrls('https://a.com/', { fetchImpl }), []);
    assert.ok(!seen.some((u) => u.includes('10.0.0.5')));
  });

  it('runs the requestGuard hook before each fetch and honours a block', async () => {
    const guarded = [];
    const fetchImpl = async () => ({ ok: true, status: 200, text: async () => '<urlset><url><loc>https://a.com/pricing</loc></url></urlset>' });
    const out = await fetchSitemapUrls('https://a.com/', { fetchImpl, requestGuard: async (u) => { guarded.push(u); return false; } });
    assert.deepEqual(out, []);
    assert.ok(guarded.length >= 1);
    const thrown = await fetchSitemapUrls('https://a.com/', { fetchImpl, requestGuard: async () => { throw new Error('private address'); } });
    assert.deepEqual(thrown, []);
  });

  it('caps the response size', async () => {
    const big = '<urlset>' + '<url><loc>https://a.com/p</loc></url>'.repeat(200000) + '</urlset>';
    const fetchImpl = async () => ({ ok: true, status: 200, text: async () => big });
    const out = await fetchSitemapUrls('https://a.com/', { fetchImpl, maxBytes: 1000, maxUrls: 5000 });
    assert.ok(out.length > 0 && out.length < 60);
  });

  it('rankSitemapUrls compares origins, not just hostnames', () => {
    const r = rankSitemapUrls(['http://a.com/pricing', 'https://a.com:8443/about', 'https://a.com/features'], 'https://a.com/', 5);
    assert.deepEqual(r, ['https://a.com/features']);
  });
});
