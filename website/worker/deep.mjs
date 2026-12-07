// One Deep Crawl job, start to finish. Every side effect goes through `deps`
// (see deep-deps.mjs), so deep.test.mjs runs the whole flow against fakes.
//
//   1. robots.txt, then discovery: the nav of the home page and the sitemap.
//   2. Probe each candidate as plain HTML (three at a time) and hash its DOM
//      structure; pages sharing a template are sampled, not all crawled.
//   3. Extract the sampled pages three at a time, keeping only a small profile
//      of each, and a screenshot for the first few.
//   4. Merge: inventory, clusters, tokens with confidence, inconsistencies.
//   5. Save the report, a "deep" snapshot in the project, and settle credits.
//
// Hard caps (pages, time, bytes, requests) stop the job cleanly and deliver
// what was read. A cancel request is honoured at the next page.

import { robotsAllows } from '../lib/monitor-logic.js';
import { rankSitemapUrls } from '../../src/discovery.js';
import { DEEP_CAPS, deepCredits } from '../lib/deep/limits.js';
import { extractNavLinks, normalizePageUrl, pickSamples, skeletonOfHtml } from '../lib/deep/structure.js';
import { profilePage } from '../lib/deep/profile.js';
import { buildReport, deepSnapshot } from '../lib/deep/report.js';

// Run `fn` over items, `limit` at a time, skipping the rest once `stop()` is true.
export async function pool(items, limit, fn, stop = () => false) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length && !stop()) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }));
  return out;
}

function pathOf(url) {
  try { const u = new URL(url); return u.pathname + u.search; } catch { return '/'; }
}

function withTimeout(promise, ms, what) {
  let timer;
  promise.catch(() => {}); // a late failure after the timeout must not crash the worker
  return Promise.race([
    promise,
    new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`${what} timed out`)), ms); }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Run a claimed job. Never throws: the outcome is recorded through deps.
 * Returns 'done' | 'failed' | 'cancelled' (for logs and tests).
 */
export async function runDeepJob(job, deps, caps = DEEP_CAPS) {
  const started = deps.now();
  const state = {
    phase: 'discovering', discovered: 0, probed: 0, sampled: 0, done: 0, failed: 0, skipped: 0,
    templates: 0, bytes: 0, current: null, stopped: null, robots: false,
  };
  let cancelled = false;
  let lastTouch = 0;

  const elapsed = () => deps.now() - started;
  const overCap = () => {
    if (cancelled) return 'cancel';
    if (elapsed() > caps.maxMs) return 'time';
    if (state.bytes > caps.maxBytes) return 'bytes';
    if ((deps.requestCount?.() || 0) > caps.maxRequests) return 'requests';
    return null;
  };
  const stopNow = () => {
    const why = overCap();
    if (why && !state.stopped) state.stopped = why;
    return !!why;
  };
  const touch = async (force = false) => {
    if (!force && deps.now() - lastTouch < 1500) return;
    lastTouch = deps.now();
    try {
      cancelled = (await deps.touch(job, { ...state, elapsedMs: elapsed() })) === true || cancelled;
    } catch (err) {
      deps.log('progress not saved', err.message);
    }
  };
  const fail = async (message) => {
    await deps.fail(job, String(message).slice(0, 300)).catch((e) => deps.log('fail not recorded', e.message));
    return 'failed';
  };

  try {
    // 1. The address, then robots.txt.
    const safe = await deps.assertPublicUrl(job.url);
    if (!safe.ok) return fail(`blocked: ${safe.reason || 'address is not public'}`);
    const home = normalizePageUrl(job.url, job.url) || job.url;
    const origin = new URL(home).origin;
    const robots = await deps.fetchRobots(home).catch(() => null);
    state.robots = !!robots;
    const allowed = (url) => robotsAllows(robots, pathOf(url));
    if (!allowed(home)) return fail('robots.txt does not allow the designlang bot to read this site.');
    await touch(true);

    // 2. Discovery.
    const homeFetch = await deps.fetchHtml(home).catch(() => null);
    if (homeFetch) state.bytes += homeFetch.bytes || 0;
    const nav = homeFetch ? extractNavLinks(homeFetch.html, home) : [];
    const sitemap = await deps.fetchSitemapUrls(home).catch(() => []);
    // Probe a few candidates per page we will read, not the whole sitemap:
    // vercel.com's ~1 MB pages spent the entire byte cap on probes and the
    // job then read nothing.
    const limit = Math.min(job.max_pages, caps.maxPages ?? job.max_pages);
    const maxProbes = Math.min(caps.maxProbes, Math.max(40, limit * (caps.probesPerPage ?? 4)));
    const probeBudget = caps.maxBytes * (caps.probeBytesShare ?? 0.5);
    const ranked = rankSitemapUrls(sitemap, home, maxProbes);
    const seen = new Set();
    const candidates = [];
    for (const raw of [home, ...nav, ...ranked]) {
      const url = normalizePageUrl(raw, home);
      if (!url || seen.has(url) || !url.startsWith(origin)) continue;
      seen.add(url);
      if (!allowed(url)) { state.skipped++; continue; }
      if (candidates.length < maxProbes) candidates.push(url);
    }
    state.discovered = candidates.length;
    state.phase = 'probing';
    await touch(true);

    // 3. Probe: DOM-structure hash per page. The home page is already fetched.
    // Out of probe budget is not out of job budget: stop probing and read
    // what was found.
    const probesDone = () => stopNow() || state.bytes > probeBudget;
    const probed = await pool(candidates, caps.concurrency, async (url) => {
      if (probesDone()) return null;
      const res = url === home && homeFetch ? homeFetch : await withTimeout(deps.fetchHtml(url), caps.probeMs + 2000, 'probe').catch(() => null);
      state.probed++;
      if (!res) return { url, hash: null, ok: false };
      if (url !== home) state.bytes += res.bytes || 0;
      const sk = skeletonOfHtml(res.html);
      await touch();
      return { url, hash: sk.hash, ok: sk.ok };
    }, probesDone);
    const pages = probed.filter(Boolean);
    const { selected, templates } = pickSamples(pages.length ? pages : [{ url: home }], { limit, perTemplate: caps.perTemplate });
    state.sampled = selected.length;
    state.templates = templates.length;
    state.phase = 'crawling';
    await touch(true);

    // 4. Extract the sampled pages.
    const profiles = [];
    const shots = new Map(); // url -> Buffer
    const shotIndex = {};
    const fonts = new Map();
    await pool(selected, caps.concurrency, async (url) => {
      if (stopNow()) return;
      state.current = pathOf(url);
      try {
        const res = await withTimeout(deps.extract(url), caps.perPageMs, 'page');
        const profile = profilePage(res.design?._raw?.light?.computedStyles, { url });
        if (!profile.elements) throw new Error('no elements read');
        profiles.push(profile);
        for (const [family, n] of Object.entries(profile.fonts || {})) fonts.set(family, (fonts.get(family) || 0) + n);
        state.bytes += JSON.stringify(profile).length;
        if (res.shot?.length && shots.size < caps.maxShots) {
          shotIndex[url] = shots.size;
          shots.set(url, res.shot);
          state.bytes += res.shot.length;
        }
        state.done++;
      } catch (err) {
        state.failed++;
        deps.log('page failed', pathOf(url), err.message);
      }
      await touch();
    }, stopNow);
    await touch(true);

    if (cancelled) {
      await deps.cancel(job, { units: deepCredits(profiles.length) });
      return 'cancelled';
    }
    if (!profiles.length) return fail(state.stopped ? `Stopped (${state.stopped}) before any page was read.` : 'No page on this site could be read.');

    // 5. Merge and save.
    state.phase = 'finishing';
    state.current = null;
    await touch(true);
    // Keep the page order stable: the order selected, not the order finished.
    const order = new Map(selected.map((u, i) => [u, i]));
    profiles.sort((a, b) => order.get(a.url) - order.get(b.url));
    const generatedAt = new Date(deps.now()).toISOString();
    const report = buildReport(profiles, {
      url: home, generatedAt, templates, shots: shotIndex,
      crawl: {
        discovered: state.discovered, probed: state.probed, sampled: state.sampled, ok: state.done, failed: state.failed,
        skippedByRobots: state.skipped, robots: state.robots, stopped: state.stopped, bytes: state.bytes, ms: elapsed(),
        limitPages: job.max_pages,
      },
    });
    if (JSON.stringify(report).length > caps.maxReportBytes) return fail('The report was too large to save.');
    const fontList = [...fonts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([family, count]) => ({ family, count }));
    const snapshot = deepSnapshot(report, { capturedAt: generatedAt, fonts: fontList, engine: deps.engine });
    // Pay for the pages read, not the pages reserved.
    const units = deepCredits(profiles.length);
    await deps.complete(job, { report, snapshot, shots: shotIndex, shotBuffers: shots, units });
    return 'done';
  } catch (err) {
    return fail(err?.message || err);
  }
}
