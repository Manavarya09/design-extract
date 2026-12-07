// site — crawl a whole site and synthesize ONE canonical design system.
//
// Thin orchestrator (same rule as multipage.js): it reuses the existing
// canonical-page discovery and the full single-page extractor, then hands the
// per-page designs to `synthesizeSite`. The homepage is extracted by the
// caller and passed in, so we never re-extract it. Per-page failures are
// recorded, never thrown — one dead route can't kill the run.

import { launchChromium } from './browser.js';
import { discoverCanonicalPages, collectLinks } from './multipage.js';
import { synthesizeSite } from './site-synthesis.js';
import { computeComponentConsistency } from './component-consistency.js';
import { fetchSitemapUrls, rankSitemapUrls } from './discovery.js';

const CRAWL_CONCURRENCY = 3;

// Run `worker` over `items` with a small pool, keeping result order.
export async function mapPool(items, limit, worker) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await worker(items[i], i);
    }
  }));
  return out;
}

export async function crawlSite({ homepageUrl, homepageDesign, maxPages = 6, extract, crawlerOptions = {}, onProgress }) {
  const browser = await launchChromium({ headless: true });
  const context = await browser.newContext({
    viewport: { width: crawlerOptions.width || 1280, height: crawlerOptions.height || 800 },
    colorScheme: 'light',
  });
  const page = await context.newPage();
  const pages = [];
  if (homepageDesign) pages.push({ url: homepageUrl, type: 'home', design: homepageDesign });

  let targets = [];
  try {
    await page.goto(homepageUrl, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    await page.waitForLoadState('networkidle').catch(() => {});
    const links = await collectLinks(page).catch(() => []);
    // homepage occupies one slot, so discover up to maxPages-1 more.
    const want = Math.max(0, maxPages - 1);
    targets = await discoverCanonicalPages(links, homepageUrl, want);
    // Nav links alone often miss pages (client-rendered menus, footer-only
    // sections). Top up from sitemap.xml, spread across site sections.
    if (targets.length < want) {
      const have = new Set(targets.map((t) => t.url.replace(/\/$/, '')));
      const fromMap = rankSitemapUrls(await fetchSitemapUrls(homepageUrl, { requestGuard: crawlerOptions.requestGuard }), homepageUrl, want + have.size)
        .filter((u) => !have.has(u.replace(/\/$/, '')))
        .slice(0, want - targets.length);
      targets.push(...fromMap.map((url) => ({ type: 'sitemap', url, anchor: '' })));
    }
  } finally {
    await browser.close();
  }

  // Pages are independent, so extract a few at a time (order is preserved).
  const results = await mapPool(targets, CRAWL_CONCURRENCY, async (t) => {
    onProgress?.(t.url);
    try {
      const design = await extract(t.url, {
        ...crawlerOptions,
        depth: 0,
        dark: false,
        screenshots: false,
        responsive: false,
        interactions: false,
        deepInteract: false,
        _skipMultipage: true,
      });
      return { url: t.url, type: t.type, design };
    } catch (e) {
      return { url: t.url, type: t.type, error: e.message };
    }
  });
  pages.push(...results);

  const synthesis = synthesizeSite(pages);
  return {
    ...synthesis,
    componentConsistency: computeComponentConsistency(pages),
    crawled: pages.map((p) => ({ url: p.url, type: p.type, ok: !!p.design, error: p.error || null })),
  };
}
