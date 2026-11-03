// Deep Crawl limits and pricing. Safe to import from the browser (no Node APIs),
// so the page shows the same number the server charges.

export const DEEP_MIN_PAGES = 50;
export const DEEP_MAX_PAGES = 200;
export const DEEP_DEFAULT_PAGES = 50;
export const PAGES_PER_CREDIT = 10;

// Hard caps. A job stops cleanly at the first one it reaches and delivers what
// it has. Chromium's own sub-resource bytes are not metered; they are bounded
// by the request count and the clock.
export const DEEP_CAPS = {
  concurrency: 3,            // pages extracted at once
  maxMs: 40 * 60_000,        // whole job
  perPageMs: 75_000,         // one page extraction
  maxBytes: 96 * 1024 * 1024, // HTML probes + robots/sitemaps + screenshots + stored profiles
  maxRequests: 60_000,       // browser requests across the job
  probeBytes: 1_500_000,     // one HTML probe
  probeMs: 10_000,
  maxProbes: 400,            // pages probed for a template hash
  probesPerPage: 4,          // probe at most this many candidates per page to read (at least 40)
  probeBytesShare: 0.5,      // probing may use at most this share of maxBytes; the rest is for reading pages
  maxShots: 40,              // screenshots kept
  maxReportBytes: 1_500_000,
  perTemplate: 3,            // pages sampled per shared template
};

export function clampPages(n) {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v)) return DEEP_DEFAULT_PAGES;
  return Math.min(DEEP_MAX_PAGES, Math.max(DEEP_MIN_PAGES, v));
}

// 1 credit per 10 pages, rounded up.
export function deepCredits(pages) {
  return Math.max(1, Math.ceil(Math.max(0, Number(pages) || 0) / PAGES_PER_CREDIT));
}

export const DEEP_STATUSES = ['queued', 'running', 'done', 'failed', 'cancelled'];
