// Capturing a competitor: up to eight pages in one browser context, plus the
// home page's design snapshot and the sitemap. Used by the worker
// (worker/intel.mjs) and by scripts that build sample briefs.
//
// Cost control, because Agency watches 100 competitors a day on the same VM:
//   - one browser context per competitor, pages loaded one after another
//   - images, media and fonts are not downloaded on pages that are not
//     screenshotted, and nothing waits for long-polling scripts
//   - only home and pricing are screenshotted (the regions most changes crop to)
//   - the full design extraction (src/index.js, the Vault engine) runs on the
//     home page only, and a confirm re-check skips it unless a design or
//     stack change is waiting
//   - consent banners are never clicked; they are hidden for the screenshot
//     and skipped by the extractor (noise.js)

import { extractPage } from './extract.js';
import { discoverPages, sitemapPaths, diffSitemap } from './discover.js';
import { sameSite } from './safety.js';

export const VIEWPORT = { width: 1440, height: 900 };
export const SHOT_KINDS = new Set(['home', 'pricing']);
export const SHOT_MAX_HEIGHT = 3200;
const NAV_TIMEOUT_MS = 30_000;
const SETTLE_MS = 2500;

// Hides consent and chat overlays for the screenshot. Nothing is clicked.
export const HIDE_OVERLAYS_CSS = `
#onetrust-consent-sdk, #onetrust-banner-sdk, #CybotCookiebotDialog, .cky-consent-container, #usercentrics-root,
.osano-cm-window, #truste-consent-track, .qc-cmp2-container, [id*="cookie-banner" i], [class*="cookie-banner" i],
[id*="consent-banner" i], [class*="CookieConsent" i], #intercom-container, .intercom-lightweight-app, #hubspot-messages-iframe-container,
#crisp-chatbox, [id^="drift-"] { display: none !important; visibility: hidden !important; }
html { scroll-behavior: auto !important; }
*, *::before, *::after { animation-play-state: paused !important; transition: none !important; caret-color: transparent !important; }
`;

/**
 * Runs in the page. Returns the tree.js node shape with layout: box
 * [x, y, w, h] in page pixels, bg (computed background as #rrggbb when it is
 * painted), fs (font size) on headings. Only what is painted is kept.
 */
export function serializePage(maxNodes = 15000) {
  /* eslint-disable no-undef */
  const KEEP = ['id', 'class', 'href', 'role', 'aria-label', 'aria-hidden', 'aria-modal', 'name', 'content', 'property', 'type', 'alt', 'data-testid', 'datetime', 'lang', 'rel'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO', 'IFRAME', 'OBJECT', 'PICTURE', 'LINK']);
  const sx = window.scrollX, sy = window.scrollY;
  let count = 0;
  const hex = (c) => {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c || '');
    if (!m || (m[4] !== undefined && Number(m[4]) < 0.5)) return null;
    return '#' + [m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, '0')).join('');
  };
  const el = (n, depth) => {
    if (count++ > maxNodes || depth > 60) return null;
    if (n.nodeType === 3) { const t = n.nodeValue; return t && t.trim() ? { text: t.length > 600 ? t.slice(0, 600) : t } : (t ? { text: ' ' } : null); }
    if (n.nodeType !== 1 || SKIP.has(n.tagName.toUpperCase())) return null;
    const cs = getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return null;
    const r = n.getBoundingClientRect();
    const node = { tag: n.tagName.toLowerCase(), attrs: {}, children: [] };
    for (const a of KEEP) { const v = n.getAttribute(a); if (v != null) node.attrs[a] = v.length > 300 ? v.slice(0, 300) : v; }
    if (r.width > 0 && r.height > 0) node.box = [Math.round(r.left + sx), Math.round(r.top + sy), Math.round(r.width), Math.round(r.height)];
    else if (cs.overflow === 'hidden' && cs.display !== 'contents') return null;
    const bg = hex(cs.backgroundColor);
    if (bg) node.bg = bg;
    if (/^H[1-3]$/.test(n.tagName)) node.fs = parseFloat(cs.fontSize) || null;
    if (node.tag === 'img') return node;
    const kids = n.shadowRoot ? [...n.shadowRoot.childNodes, ...n.childNodes] : n.childNodes;
    for (const c of kids) { const k = el(c, depth + 1); if (k) node.children.push(k); }
    return node;
  };
  const head = { tag: 'head', attrs: {}, children: [] };
  head.children.push({ tag: 'title', attrs: {}, children: [{ text: document.title || '' }] });
  for (const m of document.querySelectorAll('meta[name="description"], meta[property="og:title"]')) {
    head.children.push({ tag: 'meta', attrs: { name: m.getAttribute('name') || undefined, property: m.getAttribute('property') || undefined, content: m.getAttribute('content') || '' }, children: [] });
  }
  const body = el(document.body, 0) || { tag: 'body', attrs: {}, children: [] };
  if (!body.bg) body.bg = hex(getComputedStyle(document.documentElement).backgroundColor) || '#ffffff';
  return { tag: 'root', attrs: {}, children: [{ tag: 'html', attrs: { lang: document.documentElement.lang || '' }, children: [head, body] }], height: document.documentElement.scrollHeight };
}

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: SETTLE_MS }).catch(() => {});
  // Lazy sections mount on scroll; a quick pass down and back up loads them.
  await page.evaluate(async () => {
    const h = Math.min(document.documentElement.scrollHeight, 6000);
    for (let y = 0; y < h; y += 900) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  }).catch(() => {});
  await page.waitForTimeout(250);
}

/**
 * Capture one page in an open context. Never throws: a page that fails is
 * returned as { kind, url, error }.
 * -> { kind, url, model, shot: Buffer | null, height }
 */
export async function capturePage(context, { kind, url }, { screenshot = SHOT_KINDS.has(kind), site = null } = {}) {
  const page = await context.newPage();
  try {
    if (!screenshot) {
      await page.route('**/*', (route) => {
        const t = route.request().resourceType();
        return ['image', 'media', 'font'].includes(t) ? route.abort('blockedbyclient') : route.fallback();
      });
    }
    if (site && !sameSite(url, site)) return { kind, url, error: 'off_site' };
    const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT_MS });
    if (res && res.status() >= 400) return { kind, url, error: `HTTP ${res.status()}` };
    // A redirect off the competitor's site is not read (the request guard
    // already refused anything private; this keeps us on the one site).
    if (site && !sameSite(page.url(), site)) return { kind, url, error: 'redirected_off_site' };
    await settle(page);
    await page.addStyleTag({ content: HIDE_OVERLAYS_CSS }).catch(() => {});
    const tree = await page.evaluate(serializePage);
    const finalUrl = page.url();
    const model = extractPage(tree, { url: finalUrl, kind, viewportH: VIEWPORT.height });
    let shot = null;
    if (screenshot) {
      const height = Math.min(tree.height || VIEWPORT.height, SHOT_MAX_HEIGHT);
      shot = await page.screenshot({ type: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: VIEWPORT.width, height }, animations: 'disabled' }).catch(() => null);
    }
    return { kind, url: finalUrl, model, shot, height: tree.height || null };
  } catch (err) {
    return { kind, url, error: String(err?.message || err).slice(0, 200) };
  } finally {
    await page.close().catch(() => {});
  }
}

/** A design snapshot without the token list (it is large and never shown in intel). */
export function slimDesign(snapshot) {
  if (!snapshot) return null;
  const { tokens, stackEvidence, engine, capturedAt, ...rest } = snapshot;
  return { ...rest, colors: (rest.colors || []).slice(0, 16) };
}

/**
 * Capture a competitor.
 *   browser      a Playwright browser
 *   origin       "https://linear.app"
 *   pages        [{ kind, url }] or null to discover them (home is captured first)
 *   only         page kinds to capture (a confirm re-check), or null for all
 *   design       async (url) => design snapshot, or null to skip
 *   sitemap      async (origin) => [url], or null to skip
 *   prevSitemap  the paths stored from the last read
 *   requestGuard (url) => Promise<boolean>, for every request the pages make
 *   allowPages   async (pages) => pages: drops anything off the site or not public (safety.js)
 * -> { capture, shots: { kind: Buffer }, pages, sitemapPaths, errors }
 */
export async function captureCompetitor({ browser, origin, pages = null, only = null, design = null, sitemap = null, prevSitemap = null, requestGuard = null, userAgent, installGuard = null, allowPages = null, now = new Date() }) {
  const context = await browser.newContext({ viewport: VIEWPORT, userAgent, locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block', reducedMotion: 'reduce' });
  const errors = [];
  try {
    if (requestGuard && installGuard) await installGuard(context, requestGuard);
    const site = new URL(origin).origin;
    const home = await capturePage(context, { kind: 'home', url: `${site}/` }, { site });
    if (home.error) throw new Error(`home page: ${home.error}`);
    let sitemapUrls = [];
    if (sitemap) sitemapUrls = await sitemap(origin).catch(() => []);
    let list = pages?.length ? pages : discoverPages({ origin, nav: home.model.nav, links: home.model.links, sitemapUrls });
    if (allowPages) list = await allowPages(list);
    else list = list.filter((p) => sameSite(p.url, site));
    const out = { home: home.model };
    const shots = home.shot ? { home: home.shot } : {};
    for (const p of list) {
      if (p.kind === 'home' || (only && !only.includes(p.kind))) continue;
      const r = await capturePage(context, p, { site });
      if (r.error) { errors.push({ kind: p.kind, error: r.error }); continue; }
      out[p.kind] = r.model;
      if (r.shot) shots[p.kind] = r.shot;
    }
    for (const m of Object.values(out)) delete m.links;   // only needed for discovery
    const paths = sitemapUrls.length ? sitemapPaths(sitemapUrls, origin) : null;
    const sm = paths ? diffSitemap(prevSitemap || [], paths) : { added: [], removed: [] };
    let designSnap = null;
    if (design) {
      try { designSnap = slimDesign(await design(`${new URL(origin).origin}/`)); } catch (err) { errors.push({ kind: 'design', error: String(err?.message || err).slice(0, 200) }); }
    }
    return {
      capture: {
        v: 1, at: now.toISOString(), origin: new URL(origin).origin,
        pages: out, design: designSnap,
        sitemap: paths ? { count: paths.length, added: prevSitemap?.length ? sm.added.map((x) => x.path).slice(0, 50) : [], removed: prevSitemap?.length ? sm.removed.map((x) => x.path).slice(0, 50) : [] } : null,
      },
      shots,
      pages: list,
      sitemapPaths: paths,
      errors,
    };
  } finally {
    await context.close().catch(() => {});
  }
}
