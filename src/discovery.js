// Page discovery from sitemap.xml (and robots.txt Sitemap: lines).
//
// designlang's nav-link discovery (multipage.js) finds the pages a site
// advertises in its header; a sitemap finds the ones it does not, and works for
// pages behind client-side nav that renders no <a> until hydration. The
// strategy (sitemap + nav, ranked, per-section sampling) follows the idea in
// Dembrandt's --sitemap crawl; the scoring below is our own.
//
// Pure parse/rank functions plus one small fetcher. No browser.

const EXCLUDE = [
  /\/(login|signin|sign-in|signup|sign-up|register|auth|account|cart|checkout)(\/|$)/,
  /\/(cdn-cgi|wp-admin|wp-content|wp-json|api|_next|static|assets)(\/|$)/,
  /\.(pdf|jpg|jpeg|png|gif|svg|webp|zip|gz|mp4|mp3|xml|json|txt)$/,
  /\/(tag|tags|author|authors|page|category|categories)\/[^/]+/,
];

export function parseSitemapXml(xml) {
  const text = String(xml || '');
  const isIndex = /<sitemapindex[\s>]/i.test(text);
  const locs = [...text.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) => m[1].trim());
  return { isIndex, urls: locs };
}

export function sitemapsFromRobots(robotsTxt) {
  return [...String(robotsTxt || '').matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
}

function sectionOf(pathname) {
  const seg = pathname.split('/').filter(Boolean);
  return seg.length ? seg[0] : '';
}

/**
 * Rank sitemap URLs for design sampling: same origin, shallow, key page types
 * first, and spread across top-level sections (so five docs pages do not crowd
 * out pricing and about). Returns absolute URLs, homepage excluded.
 */
export function rankSitemapUrls(urls, homepageUrl, max = 5) {
  let home;
  try { home = new URL(homepageUrl); } catch { return []; }
  const BOOST = [
    [/^\/(pricing|plans?)(\/|$)/, 40], [/^\/(product|products|features?|platform|solutions?)(\/|$)/, 30],
    [/^\/(about|company|story|team)(\/|$)/, 25], [/^\/(enterprise|business)(\/|$)/, 20],
    [/^\/(docs|documentation|developers?)(\/|$)/, 18], [/^\/(contact|demo)(\/|$)/, 15],
    [/^\/(blog|news|resources|customers)(\/|$)/, 10],
  ];
  const scored = [];
  const seen = new Set();
  for (const raw of urls) {
    let u;
    try { u = new URL(raw); } catch { continue; }
    if (u.origin !== home.origin) continue;
    const path = (u.pathname.replace(/\/$/, '') || '/').toLowerCase();
    if (path === '/' || path === (home.pathname.replace(/\/$/, '') || '/')) continue;
    // Locale-prefixed duplicates (/de/pricing) add no design information.
    if (/^\/[a-z]{2}(-[a-z]{2})?(\/|$)/.test(path) && path.split('/').length > 2) continue;
    if (EXCLUDE.some((re) => re.test(path))) continue;
    if (seen.has(path)) continue;
    seen.add(path);
    let score = 100 - (path.split('/').length - 1) * 12;
    for (const [re, boost] of BOOST) if (re.test(path)) { score += boost; break; }
    scored.push({ url: `${u.origin}${u.pathname}`, path, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const chosen = [];
  const sections = new Map();
  // First pass: at most one page per top-level section; then fill.
  for (const s of scored) {
    if (chosen.length >= max) break;
    const sec = sectionOf(s.path);
    if (sections.has(sec)) continue;
    sections.set(sec, true);
    chosen.push(s);
  }
  for (const s of scored) {
    if (chosen.length >= max) break;
    if (!chosen.includes(s)) chosen.push(s);
  }
  return chosen.map((s) => s.url);
}

const MAX_BYTES = 2 * 1024 * 1024; // sitemap / robots response cap
const MAX_REDIRECTS = 3;

/** True for http(s) URLs whose origin (scheme, host, effective port) equals `origin`. */
export function isSameOrigin(url, origin) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return u.origin === new URL(origin).origin;
  } catch { return false; }
}

async function readCapped(res, maxBytes) {
  if (!res.body || typeof res.body.getReader !== 'function') {
    const t = await res.text();
    return t.length > maxBytes ? t.slice(0, maxBytes) : t;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  while (total < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  try { await reader.cancel(); } catch { /* already closed */ }
  return new TextDecoder().decode(Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, maxBytes));
}

/**
 * Fetch + flatten sitemaps (one index level, capped). Never throws.
 *
 * Safety: only same-origin http(s) URLs are requested, redirects are followed
 * manually and every hop is re-checked, bodies and time are capped, and an
 * optional `requestGuard(url)` hook runs before every request so a hosted
 * deployment can enforce its DNS-resolving private-address check. A guard that
 * throws or returns false blocks the request.
 */
export async function fetchSitemapUrls(homepageUrl, { fetchImpl = globalThis.fetch, timeoutMs = 4000, maxUrls = 2000, maxBytes = MAX_BYTES, requestGuard } = {}) {
  let origin;
  try { origin = new URL(homepageUrl).origin; } catch { return []; }
  const deadline = Date.now() + timeoutMs * 3;

  const get = async (start) => {
    let url = start;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!isSameOrigin(url, origin) || Date.now() > deadline) return '';
      try {
        if (requestGuard && (await requestGuard(url)) === false) return '';
        const res = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(timeoutMs), headers: { 'user-agent': 'designlang' } });
        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers?.get?.('location');
          if (!loc) return '';
          url = new URL(loc, url).toString();
          continue;
        }
        return res.ok ? await readCapped(res, maxBytes) : '';
      } catch { return ''; }
    }
    return '';
  };

  const robots = await get(`${origin}/robots.txt`);
  const roots = sitemapsFromRobots(robots).filter((u) => isSameOrigin(u, origin));
  if (!roots.length) roots.push(`${origin}/sitemap.xml`);
  const urls = [];
  for (const root of roots.slice(0, 3)) {
    const { isIndex, urls: locs } = parseSitemapXml(await get(root));
    if (!isIndex) { urls.push(...locs); continue; }
    const children = locs.filter((l) => isSameOrigin(l, origin) && !/image|video|news/i.test(l)).slice(0, 3);
    const fetched = await Promise.all(children.map(get));
    for (const xml of fetched) urls.push(...parseSitemapXml(xml).urls);
    if (urls.length > maxUrls) break;
  }
  return urls.slice(0, maxUrls);
}
