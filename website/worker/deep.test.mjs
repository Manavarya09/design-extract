import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runDeepJob, pool } from './deep.mjs';
import { deepTick } from './deep-loop.mjs';
import { DEEP_CAPS } from '../lib/deep/limits.js';

const ORIGIN = 'https://example.com';
const job = (over = {}) => ({ id: 'j1', user_id: 'u1', project_id: 'p1', url: `${ORIGIN}/`, max_pages: 50, units: 5, run_id: 9, ...over });

const row = (o = {}) => ({
  tag: 'p', classList: '', role: '', hasText: true, width: 100, height: 20, color: 'rgb(20, 20, 20)', backgroundColor: 'rgba(0, 0, 0, 0)',
  borderColor: 'rgb(0, 0, 0)', borderWidth: '0px', borderRadius: '0px', boxShadow: 'none', fontSize: '16px', fontWeight: '400',
  paddingTop: '8px', paddingRight: '8px', paddingBottom: '8px', paddingLeft: '8px', marginTop: '0px', marginBottom: '0px', gap: 'normal', fontFamily: 'Inter', ...o,
});
const design = (url) => ({
  meta: { url },
  _raw: { light: { computedStyles: [row(), row({ tag: 'button', backgroundColor: 'rgb(79, 70, 229)', color: 'rgb(255, 255, 255)', borderRadius: '8px' }), row({ fontSize: '19px' })] } },
});

// HTML with enough elements to count as real. Each distinct non-post kind gets
// its own mix of structural tags, so it hashes as its own template.
const SHAPES = ['aside', 'form', 'table', 'dl', 'figure', 'details', 'dialog', 'video', 'iframe', 'select'];
const kindIds = new Map();
const html = (kind, links = '') => {
  if (!kindIds.has(kind)) kindIds.set(kind, kindIds.size + 1);
  const id = kindIds.get(kind);
  const shape = SHAPES.map((t, i) => ((id >> i) & 1 ? `<${t}></${t}>` : '')).join('');
  return `<html><body><header><nav>${links}</nav></header><main>${
    kind === 'post' ? '<article>' + '<p>x</p>'.repeat(8) + '<img src=a></article>' : `<section>${shape}<ul><li>a</li></ul></section>`
  }${'<div><a href="/z">z</a></div>'.repeat(12)}</main><footer></footer></body></html>`;
};

function world({ pages = {}, robots = null, extractFail = [], safe = { ok: true }, sitemap = [], opts = {} } = {}) {
  const w = {
    probes: [], extracted: [], touches: [], failed: [], completed: null, cancelled: null, inflight: 0, maxInflight: 0, clock: 0, cancelAt: null,
  };
  const nav = Object.keys(pages).filter((p) => p !== '/').map((p) => `<a href="${p}">${p}</a>`).join('');
  w.deps = {
    log: () => {},
    now: () => w.clock,
    engine: 'test',
    assertPublicUrl: async () => safe,
    fetchRobots: async () => robots,
    fetchSitemapUrls: async () => sitemap,
    fetchHtml: async (url) => {
      w.probes.push(url);
      const p = new URL(url).pathname;
      const kind = p === '/' ? 'home' : pages[p];
      if (!kind) return null;
      const body = html(kind, p === '/' ? nav : '');
      return { html: body, bytes: opts.probeBytes ?? body.length };
    },
    extract: async (url) => {
      w.inflight++; w.maxInflight = Math.max(w.maxInflight, w.inflight);
      await new Promise((r) => setTimeout(r, 5));
      w.inflight--;
      w.extracted.push(url);
      w.clock += opts.msPerPage || 0;
      if (extractFail.includes(new URL(url).pathname)) throw new Error('boom');
      return { design: design(url), shot: Buffer.from('webp-bytes') };
    },
    requestCount: () => opts.requests || 0,
    touch: async (j, progress) => { w.touches.push(progress); return w.cancelAt != null && w.extracted.length >= w.cancelAt; },
    fail: async (j, message) => { w.failed.push(message); },
    cancel: async (j, a) => { w.cancelled = a; },
    complete: async (j, a) => { w.completed = a; },
  };
  return w;
}

// 40 posts sharing one template, plus a few distinct pages.
const manyPosts = () => ({
  ...Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`/blog/post-number-${i}`, 'post'])),
  '/pricing': 'pricing', '/about': 'about', '/docs': 'docs',
});

test('pages sharing a template are sampled, not all crawled', async () => {
  const w = world({ pages: manyPosts() });
  assert.equal(await runDeepJob(job(), w.deps), 'done');
  const posts = w.extracted.filter((u) => u.includes('/blog/'));
  assert.equal(posts.length, DEEP_CAPS.perTemplate);
  assert.ok(w.extracted.includes(`${ORIGIN}/pricing`) && w.extracted.includes(`${ORIGIN}/about`));
  assert.equal(w.completed.report.templates.length, 5);
  assert.equal(w.completed.report.templates.find((t) => t.pages === 40).sampled.length, 3);
});

test('extraction runs three pages at a time', async () => {
  const pages = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`/s${i}/x`, `kind${i}`]));
  const w = world({ pages });
  await runDeepJob(job(), w.deps);
  assert.equal(w.maxInflight, 3);
  assert.equal(w.extracted.length, 13);
});

test('the page limit is a hard cap', async () => {
  const pages = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`/s${i}/x`, `kind${i}`]));
  const w = world({ pages });
  await runDeepJob(job({ max_pages: 50 }), w.deps);
  assert.equal(w.extracted.length, 50);
  assert.equal(w.completed.units, 5, '50 pages cost 5 credits');
});

test('robots.txt: disallowed paths are never fetched or extracted', async () => {
  const w = world({ pages: { '/pricing': 'pricing', '/private/a': 'a', '/private/b': 'b' }, robots: 'User-agent: *\nDisallow: /private/' });
  assert.equal(await runDeepJob(job(), w.deps), 'done');
  assert.ok(!w.probes.some((u) => u.includes('/private')));
  assert.ok(!w.extracted.some((u) => u.includes('/private')));
  assert.equal(w.completed.report.crawl.skippedByRobots, 2);
  assert.equal(w.completed.report.crawl.robots, true);
});

test('robots.txt that disallows the home page fails the job', async () => {
  const w = world({ pages: { '/pricing': 'p' }, robots: 'User-agent: designlang\nDisallow: /' });
  assert.equal(await runDeepJob(job(), w.deps), 'failed');
  assert.match(w.failed[0], /robots\.txt/);
  assert.equal(w.extracted.length, 0);
});

test('a non-public address fails before any request', async () => {
  const w = world({ safe: { ok: false, reason: 'Private IP addresses are not allowed' } });
  assert.equal(await runDeepJob(job(), w.deps), 'failed');
  assert.match(w.failed[0], /blocked: Private IP/);
  assert.equal(w.probes.length, 0);
});

test('sitemap pages join the nav pages, same origin only', async () => {
  const w = world({
    pages: { '/pricing': 'pricing', '/from-sitemap': 'sm' },
    sitemap: [`${ORIGIN}/from-sitemap`, 'https://evil.example/x', `${ORIGIN}/pricing`],
  });
  await runDeepJob(job(), w.deps);
  assert.ok(w.extracted.includes(`${ORIGIN}/from-sitemap`));
  assert.ok(!w.probes.some((u) => u.includes('evil.example')));
});

test('the time cap stops the crawl and delivers what was read', async () => {
  const pages = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`/s${i}/x`, `kind${i}`]));
  const w = world({ pages, opts: { msPerPage: 60_000 } });
  const caps = { ...DEEP_CAPS, maxMs: 5 * 60_000 };
  assert.equal(await runDeepJob(job(), w.deps, caps), 'done');
  assert.ok(w.extracted.length >= 5 && w.extracted.length < 12, `read ${w.extracted.length}`);
  assert.equal(w.completed.report.crawl.stopped, 'time');
});

test('the byte cap stops the crawl', async () => {
  const pages = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`/s${i}/x`, `kind${i}`]));
  const w = world({ pages, opts: { probeBytes: 400_000 } });
  const caps = { ...DEEP_CAPS, maxBytes: 3_000_000 };
  const out = await runDeepJob(job(), w.deps, caps);
  assert.ok(['done', 'failed'].includes(out));
  assert.ok(w.probes.length < 15, `probed ${w.probes.length}`);
});

// vercel.com, 20 pages: ~1 MB of HTML per page and a large sitemap. Probing
// used to run until the byte cap and the job then read nothing at all.
test('heavy pages: probing stops at its own budget and the pages still get read', async () => {
  const pages = Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`/p${i}/x`, `kind${i % 25}`]));
  const w = world({ pages, opts: { probeBytes: 1_000_000 } });
  const caps = { ...DEEP_CAPS, maxBytes: 96 * 1024 * 1024 };
  assert.equal(await runDeepJob(job({ max_pages: 20 }), w.deps, caps), 'done');
  assert.ok(w.probes.length <= 80, `probed ${w.probes.length}`);
  assert.ok(w.extracted.length >= 15, `read ${w.extracted.length}`);
  assert.equal(w.completed.report.crawl.stopped, null);
});

test('probe count scales with the pages asked for', async () => {
  const pages = Object.fromEntries(Array.from({ length: 300 }, (_, i) => [`/p${i}/x`, `kind${i % 25}`]));
  const w = world({ pages });
  await runDeepJob(job({ max_pages: 50 }), w.deps);
  assert.ok(w.probes.length <= 200 && w.probes.length > 80, `probed ${w.probes.length}`);
});

test('the request cap stops the crawl', async () => {
  const pages = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`/s${i}/x`, `kind${i}`]));
  const w = world({ pages, opts: { requests: DEEP_CAPS.maxRequests + 1 } });
  const out = await runDeepJob(job(), w.deps);
  assert.equal(out, 'failed');
  assert.match(w.failed[0], /requests/);
});

test('a cancel request stops at the next page and charges for what was read', async () => {
  const pages = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`/s${i}/x`, `kind${i}`]));
  const w = world({ pages, opts: { msPerPage: 2000 } }); // progress saves are throttled to 1.5 s
  w.cancelAt = 4;
  const caps = { ...DEEP_CAPS };
  assert.equal(await runDeepJob(job(), w.deps, caps), 'cancelled');
  assert.ok(w.extracted.length < 12);
  assert.equal(w.cancelled.units, 1);
  assert.equal(w.completed, null);
});

test('failed pages are counted and the rest is delivered; credits follow pages read', async () => {
  const pages = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`/s${i}/x`, `kind${i}`]));
  const w = world({ pages, extractFail: ['/s3/x', '/s4/x'] });
  assert.equal(await runDeepJob(job(), w.deps), 'done');
  assert.equal(w.completed.report.crawl.failed, 2);
  assert.equal(w.completed.report.pages, 23);
  assert.equal(w.completed.units, 3, '23 pages = 3 credits, not the 5 reserved');
});

test('every page failing fails the job (so the credits are handed back)', async () => {
  const w = world({ pages: { '/a': 'a' }, extractFail: ['/', '/a'] });
  assert.equal(await runDeepJob(job(), w.deps), 'failed');
  assert.match(w.failed[0], /No page/);
});

test('the result carries a snapshot, screenshots and a heatmap row per page', async () => {
  const w = world({ pages: { '/pricing': 'pricing', '/about': 'about' } });
  await runDeepJob(job(), w.deps);
  const { report, snapshot, shotBuffers } = w.completed;
  assert.equal(snapshot.kind, 'deep');
  assert.equal(report.inconsistencies.pages.length, report.pages);
  assert.equal(shotBuffers.size, 3);
  assert.equal(report.inventory.button.total, 1);
  assert.ok(w.touches.some((t) => t.phase === 'probing') && w.touches.some((t) => t.phase === 'crawling'));
});

test('a thrown error becomes a recorded failure, never an exception', async () => {
  const w = world({ pages: { '/a': 'a' } });
  w.deps.fetchSitemapUrls = async () => { throw new Error('x'); };
  w.deps.complete = async () => { throw new Error('The snapshot could not be saved (project_full).'); };
  assert.equal(await runDeepJob(job(), w.deps), 'failed');
  assert.match(w.failed[0], /project_full/);
});

test('pool respects its limit and stops early', async () => {
  let live = 0; let peak = 0; let ran = 0;
  await pool(Array.from({ length: 20 }, (_, i) => i), 4, async () => {
    live++; peak = Math.max(peak, live); ran++;
    await new Promise((r) => setTimeout(r, 2));
    live--;
  }, () => ran >= 8);
  assert.equal(peak, 4);
  assert.ok(ran >= 8 && ran <= 12);
});

test('the claim loop runs one job at a time', async () => {
  const state = { running: null };
  let release;
  const gate = new Promise((r) => { release = r; });
  const queue = [{ id: 'a' }, { id: 'b' }];
  const ran = [];
  const claim = async () => queue.shift() || null;
  const run = async (j) => { ran.push(j.id); await gate; };
  assert.equal((await deepTick({ state, claim, run })).id, 'a');
  assert.equal(await deepTick({ state, claim, run }), null, 'busy: does not even claim');
  assert.equal(queue.length, 1);
  release();
  await state.running;
  assert.equal((await deepTick({ state, claim, run })).id, 'b');
  assert.deepEqual(ran, ['a', 'b']);
});

test('a claim error is logged and the loop carries on', async () => {
  const logs = [];
  const r = await deepTick({ state: { running: null }, claim: async () => { throw new Error('db down'); }, run: async () => {}, log: (...a) => logs.push(a.join(' ')) });
  assert.equal(r, null);
  assert.match(logs[0], /db down/);
});
