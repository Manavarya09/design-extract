// Collect a site's assets in one guarded browser session.
//
//   collectAssets(url, options) -> raw collection (see the end of the file)
//
// The browser is opened through the same session the deep captures use
// (src/deep/session.js), so the hosted request guard and egress proxy apply to
// every request. Anything this module fetches is fetched from INSIDE the page
// with fetch(), which goes through that routed network, and falls back to a
// guarded navigation only when CORS blocks fetch(). Every fetch is counted
// against ASSET_LIMITS (count, bytes per file, bytes in total, navigations)
// and a refused or failed one is recorded in `skipped`, never retried.
//
// Nothing is saved or interpreted here beyond sniffing what a file is; the
// pack builder (website/lib/assets) turns the collection into files.

import { loadAndSettle, openSession, withDeadline } from '../deep/session.js';
import { extractBrandAssets } from '../extractors/brand-assets.js';
import { ASSET_LIMITS } from './limits.js';
import { scanDom } from './page-scan.js';
import { imageInfo } from './image-info.js';
import { extractSymbol } from './svg-sprite.js';
import { sanitizeSvg } from './svg-sanitize.js';
import { svgTone } from './svg-tone.js';
import { observedClearSpace } from './clear-space.js';
import { classifyLogos } from './logo-variants.js';

// ---------- budget ----------

export function createBudget(limits = ASSET_LIMITS) {
  const b = {
    fetches: 0, bytes: 0, navs: 0, svgFetches: 0, skipped: [], limits, aborted: false,
    can(kind) {
      if (b.aborted) return 'timed_out';
      if (b.fetches >= limits.fetches) return 'fetch_cap';
      if (b.bytes >= limits.totalBytes) return 'byte_cap';
      if (kind === 'svg' && b.svgFetches >= limits.svgFetches) return 'svg_cap';
      return null;
    },
    skip(url, reason) { if (b.skipped.length < 60) b.skipped.push({ url: String(url).slice(0, 200), reason }); },
  };
  return b;
}

// ---------- fetching through the page ----------

/**
 * Fetch from inside the page (credentials omitted, size and time capped).
 * Resolves { ok, status, type, buffer } or { ok: false, reason, cors? }.
 */
export async function fetchInPage(page, url, { maxBytes, timeoutMs }) {
  let r;
  try {
    r = await page.evaluate(async ({ url, maxBytes, timeoutMs }) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(url, { credentials: 'omit', signal: ctrl.signal });
        if (!res.ok) return { ok: false, status: res.status, reason: 'http_error' };
        const len = Number(res.headers.get('content-length') || 0);
        if (len > maxBytes) return { ok: false, status: res.status, reason: 'too_big' };
        const reader = res.body.getReader();
        const chunks = [];
        let total = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.length;
          if (total > maxBytes) { ctrl.abort(); return { ok: false, status: res.status, reason: 'too_big' }; }
          chunks.push(value);
        }
        const all = new Uint8Array(total);
        let o = 0;
        for (const c of chunks) { all.set(c, o); o += c.length; }
        let bin = '';
        for (let i = 0; i < all.length; i += 0x8000) bin += String.fromCharCode.apply(null, all.subarray(i, i + 0x8000));
        return { ok: true, status: res.status, type: res.headers.get('content-type') || '', b64: btoa(bin) };
      } catch (e) {
        return { ok: false, reason: 'fetch_failed', cors: true };
      } finally {
        clearTimeout(timer);
      }
    }, { url, maxBytes, timeoutMs });
  } catch {
    return { ok: false, reason: 'page_error' };
  }
  if (!r.ok) return r;
  return { ok: true, status: r.status, type: r.type, buffer: Buffer.from(r.b64, 'base64') };
}

/**
 * The fallback for what CORS blocks: open the file in a new page of the same
 * (guarded) context and read the response. Used sparingly, see navFallbacks.
 */
export async function fetchViaNavigation(context, url, { maxBytes, timeoutMs }) {
  let p;
  try {
    p = await context.newPage();
    const res = await p.goto(url, { timeout: timeoutMs, waitUntil: 'commit' });
    if (!res || !res.ok()) return { ok: false, reason: 'http_error', status: res?.status() };
    const len = Number(res.headers()['content-length'] || 0);
    if (len > maxBytes) return { ok: false, reason: 'too_big' };
    const buffer = await res.body();
    if (buffer.length > maxBytes) return { ok: false, reason: 'too_big' };
    return { ok: true, status: res.status(), type: res.headers()['content-type'] || '', buffer };
  } catch {
    return { ok: false, reason: 'nav_failed' };
  } finally {
    try { await p?.close(); } catch { /* already closed */ }
  }
}

/** Decode a data: URL without any network. */
export function decodeDataUrl(url, maxBytes) {
  const m = /^data:([^,;]*)((?:;[^,;]+)*),(.*)$/s.exec(url);
  if (!m) return null;
  const isB64 = /;base64/i.test(m[2]);
  let buffer;
  try {
    buffer = isB64 ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]), 'utf8');
  } catch { return null; }
  if (buffer.length > maxBytes) return null;
  return { ok: true, status: 200, type: m[1] || 'text/plain', buffer };
}

/**
 * One asset through the budget: data URLs locally, everything else in the
 * page. Caches by URL, so asking twice costs once. Returns the fetch result or null.
 */
export function createFetcher(page, context, budget, limits = ASSET_LIMITS) {
  const cache = new Map();
  return async function fetchAsset(url, { kind = 'any', maxBytes = limits.fetchBytes } = {}) {
    if (!url) return null;
    if (cache.has(url)) return cache.get(url);
    const run = async () => {
      if (url.startsWith('data:')) return decodeDataUrl(url, maxBytes);
      if (!/^https?:/i.test(url)) { budget.skip(url, 'scheme'); return null; }
      const refused = budget.can(kind);
      if (refused) { budget.skip(url, refused); return null; }
      budget.fetches++;
      if (kind === 'svg') budget.svgFetches++;
      let res = await fetchInPage(page, url, { maxBytes, timeoutMs: limits.fetchMs });
      // Under request interception Chromium aborts a second request for a URL it
      // fetched itself for the tab (stripe.com/favicon.ico, github.com/favicon.ico),
      // so a failed fetch is tried once more under a distinct URL.
      if (!res.ok && res.cors && !url.includes('dl-asset=')) {
        res = await fetchInPage(page, `${url}${url.includes('?') ? '&' : '?'}dl-asset=1`, { maxBytes, timeoutMs: limits.fetchMs });
      }
      if (!res.ok && res.cors && budget.navs < limits.navFallbacks && budget.bytes < limits.totalBytes) {
        budget.navs++;
        res = await fetchViaNavigation(context, url, { maxBytes, timeoutMs: limits.fetchMs });
      }
      if (!res.ok) { budget.skip(url, res.reason || 'failed'); return null; }
      budget.bytes += res.buffer.length;
      return res;
    };
    const p = run();
    cache.set(url, p);
    return p;
  };
}

// ---------- helpers ----------

const SVG_TYPE = /svg|xml|text\//i;

async function fetchSvgText(fetchAsset, url, limits) {
  const res = await fetchAsset(url, { kind: 'svg', maxBytes: 400 * 1024 });
  if (!res) return null;
  const text = res.buffer.toString('utf8');
  if (!SVG_TYPE.test(res.type || '') && !/^\s*(<\?xml|<svg|<!--|<!doctype)/i.test(text)) return null;
  return text;
}

function logoColorsOf(logos) {
  const first = logos.find((l) => l.svg);
  if (!first) return [];
  const r = sanitizeSvg(first.svg, { maxBytes: 200 * 1024 });
  if (!r.ok) return [];
  return svgTone(r.root).colors.slice(0, 4).map((c) => ({ color: c.hex }));
}

async function autoScroll(page, ms = 2600) {
  await withDeadline((async () => {
    const h = await page.evaluate(() => document.documentElement.scrollHeight).catch(() => 0);
    const step = 700;
    for (let y = step; y < Math.min(h, 5000); y += step) {
      await page.evaluate((top) => window.scrollTo(0, top), y).catch(() => {});
      await page.waitForTimeout(220);
    }
    await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  })(), ms, null);
}

// ---------- the collection ----------

/**
 * Open `url` in a guarded browser and collect its assets.
 *
 * options: the deep-capture session options (requestGuard, egressProxy,
 * executablePath, browserArgs, channel, headers, cookies) plus `limits`.
 *
 * Returns {
 *   url, finalUrl, page: {title, host, siteName, bodyBg, textColor},
 *   icons: [raw icon...]           inline and sprite icons, plus fetched svg files,
 *   logos: { primary, dark, alternates, notes, candidates },
 *   brand: extractBrandAssets(...) output,
 *   files: [{ role, url, type, ext, width, height, size, buffer }],  favicons, app icons, OG
 *   images: [...]                  image measurements for the treatment summary,
 *   counts, caps: { fetches, bytes, navFallbacks, limits }, skipped, errors,
 * }
 */
export async function collectAssets(url, options = {}) {
  const limits = { ...ASSET_LIMITS, ...(options.limits || {}) };
  const budget = createBudget(limits);
  const errors = [];

  const run = async () => {
    const session = await openSession({ ...options, url });
    try {
      const context = await session.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await loadAndSettle(page, url, { gotoTimeoutMs: 25_000, idleMs: 4_000 });
      await autoScroll(page);
      const fetchAsset = createFetcher(page, context, budget, limits);

      const scanOpts = {
        maxIcons: limits.rawIcons, maxSvgBytes: limits.iconBytes, iconMaxPx: limits.iconMaxPx,
        maxLogos: limits.logoCandidates, maxImages: limits.images,
      };
      const light = await page.evaluate(scanDom, scanOpts);

      // Dark mode pass for logos only: which candidates change, appear or disappear.
      let dark = null;
      try {
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.waitForTimeout(700);
        dark = await page.evaluate(scanDom, { ...scanOpts, logosOnly: true });
      } catch (err) {
        errors.push({ part: 'dark', error: String(err?.message || err).slice(0, 160) });
      }

      // ----- icons -----
      const icons = [...light.icons];
      const sheets = new Map();
      for (const u of light.uses) {
        const [file, id] = u.ref.split('#');
        if (!id) continue;
        if (!sheets.has(file)) sheets.set(file, fetchSvgText(fetchAsset, file, limits));
        const text = await sheets.get(file);
        const svg = text && extractSymbol(text, id, { fill: u.fill, stroke: u.stroke, strokeWidth: u.strokeWidth, viewBox: u.viewBox });
        if (svg) icons.push({ source: 'sprite', svg, name: id, aria: u.aria, label: u.label, href: u.href, classes: u.classes, rect: u.rect, ctx: 'sprite' });
      }
      for (const ref of light.svgImgs) {
        if (icons.length >= limits.rawIcons) break;
        const text = ref.url.startsWith('data:') ? decodeDataUrl(ref.url, limits.iconBytes * 4)?.buffer.toString('utf8') : await fetchSvgText(fetchAsset, ref.url, limits);
        if (text) icons.push({ source: 'img', svg: text, name: '', aria: ref.alt, classes: ref.classes, rect: ref.rect, ctx: 'img' });
      }
      for (const ref of light.cssRefs) {
        if (icons.length >= limits.rawIcons) break;
        const text = ref.url.startsWith('data:') ? decodeDataUrl(ref.url, limits.iconBytes * 4)?.buffer.toString('utf8') : await fetchSvgText(fetchAsset, ref.url, limits);
        if (text) {
          // A mask icon takes the element's text colour; give it one so the file shows.
          const painted = ref.mask && !/fill=/.test(text.slice(0, 400)) ? text.replace(/<svg\b/i, '<svg fill="currentColor"') : text;
          icons.push({ source: 'css', svg: painted, name: '', aria: '', classes: ref.classes, rect: ref.rect, ctx: 'css' });
        }
      }

      // ----- logos -----
      const darkByPath = new Map((dark?.logos || []).map((l) => [l.domPath, l]));
      const candidates = [];
      const lightPaths = new Set();
      light.logos.forEach((l, i) => {
        lightPaths.add(l.domPath);
        const d = darkByPath.get(l.domPath);
        const c = { id: `logo${i + 1}`, ...l, visible: { light: !!l.visible, dark: d ? !!d.visible : !!l.visible } };
        if (d && l.kind === 'svg' && d.svg && d.svg !== l.svg) c.darkSvg = d.svg;
        candidates.push(c);
      });
      // Logos that only exist in dark mode (rendered by a theme switch).
      (dark?.logos || []).forEach((d, i) => {
        if (lightPaths.has(d.domPath) || !d.visible) return;
        candidates.push({ id: `logo-d${i + 1}`, ...d, visible: { light: false, dark: true } });
      });
      // <picture> sources for dark mode become candidates of their own.
      for (const c of [...candidates]) {
        for (const s of c.sources || []) {
          if (/prefers-color-scheme:\s*dark/i.test(s.media)) {
            candidates.push({ ...c, id: `${c.id}-pic`, src: s.url, sources: [], viaPicture: 'dark', kind: 'img', visible: { light: false, dark: true }, score: c.score - 0.5 });
          }
        }
      }
      for (const c of candidates) {
        if (c.kind === 'svg') {
          const r = c.svg ? sanitizeSvg(c.svg, { maxBytes: 200 * 1024 }) : { ok: false };
          if (r.ok) { c.svg = r.svg; c.tone = svgTone(r.root).tone; } else { c.svg = null; }
          if (c.darkSvg) { const dr = sanitizeSvg(c.darkSvg, { maxBytes: 200 * 1024 }); c.darkSvg = dr.ok ? dr.svg : undefined; c.darkTone = dr.ok ? svgTone(dr.root).tone : undefined; }
        } else if (c.src) {
          const res = await fetchAsset(c.src, { kind: /\.svg(\?|#|$)/i.test(c.src) ? 'svg' : 'image' });
          if (res) {
            const info = imageInfo(res.buffer);
            if (info?.ext === 'svg') {
              const r = sanitizeSvg(res.buffer.toString('utf8'), { maxBytes: 400 * 1024 });
              if (r.ok) { c.kind = 'svg'; c.svg = r.svg; c.tone = svgTone(r.root).tone; c.fileType = 'image/svg+xml'; }
            } else if (info) {
              c.bytes = res.buffer;
              c.fileType = info.type;
              c.ext = info.ext;
              c.pixels = { w: info.width, h: info.height };
            }
          }
        }
        c.observed = Array.isArray(c.neighbours) ? observedClearSpace(c.rect, c.neighbours) : null;
        delete c.neighbours;
      }
      const logos = classifyLogos(candidates, { site: light.page?.host || new URL(url).hostname });

      // ----- favicons, app icons, manifest, social images -----
      const faviconLinks = light.links.filter((l) => /icon|mask-icon/.test(l.rel) && !/manifest/.test(l.rel)).map((l) => ({ rel: l.rel, href: l.href, sizes: l.sizes, type: l.type, color: l.color }));
      const manifestHref = light.links.find((l) => /manifest/.test(l.rel))?.href || null;
      let manifestJson = null;
      if (manifestHref) {
        const res = await fetchAsset(manifestHref, { kind: 'any', maxBytes: 100 * 1024 });
        if (res) { try { manifestJson = JSON.parse(res.buffer.toString('utf8')); } catch { /* not json */ } }
      }
      if (!faviconLinks.length) {
        try { faviconLinks.push({ rel: 'icon', href: new URL('/favicon.ico', light.page.url).toString(), sizes: '', type: '' }); } catch { /* bad base */ }
      }
      const brand = extractBrandAssets({
        favicons: faviconLinks, metas: light.metas, manifestJson, manifest: manifestHref,
        themeColorMedia: light.themeColors.filter((t) => t.media).map((t) => ({ media: t.media, content: t.content })),
        logoColors: logoColorsOf([logos.primary, ...logos.alternates].filter(Boolean)),
      }, { baseUrl: light.page.url });

      const wanted = [];
      const want = (role, ref) => { if (ref?.href && !wanted.some((w) => w.url === ref.href)) wanted.push({ role, url: ref.href, size: ref.size || 0 }); };
      want('favicon', brand.favicon);
      want('favicon-svg', brand.svgFavicon);
      want('apple-touch-icon', brand.appleTouchIcon);
      want('mask-icon', brand.maskIcon);
      const manifestIcons = brand.icons.filter((i) => i.rel === 'manifest').sort((a, b) => b.size - a.size);
      for (const i of manifestIcons.slice(0, 4)) want(i.kind === 'maskable' ? 'maskable-icon' : 'app-icon', i);
      if (brand.ogImage) wanted.push({ role: 'og-image', url: brand.ogImage, size: 0 });
      if (brand.twitterImage && brand.twitterImage !== brand.ogImage) wanted.push({ role: 'twitter-image', url: brand.twitterImage, size: 0 });

      const files = [];
      for (const w of wanted) {
        const res = await fetchAsset(w.url, { kind: /\.svg(\?|#|$)/i.test(w.url) ? 'svg' : 'image' });
        if (!res) continue;
        const info = imageInfo(res.buffer);
        if (!info) { budget.skip(w.url, 'not_an_image'); continue; }
        let buffer = res.buffer;
        if (info.ext === 'svg') {
          const r = sanitizeSvg(buffer.toString('utf8'), { maxBytes: 400 * 1024 });
          if (!r.ok) { budget.skip(w.url, 'unsafe_svg'); continue; }
          buffer = Buffer.from(r.svg);
        }
        files.push({ role: w.role, url: w.url, type: info.type, ext: info.ext, width: info.width, height: info.height, size: buffer.length, buffer });
      }

      return {
        url,
        finalUrl: page.url(),
        page: light.page,
        icons,
        logos: { ...logos, candidates },
        brand,
        files,
        images: light.images,
        accents: light.accents || [],
        counts: { ...light.counts, rawIcons: icons.length, logoCandidates: candidates.length },
      };
    } finally {
      await session.close();
    }
  };

  const running = run();
  running.catch(() => {}); // a failure after the deadline has nowhere to go
  const result = await withDeadline(running, limits.collectMs, null);
  if (!result) {
    budget.aborted = true; // stop any fetch still queued while the session closes
    throw new Error('Collecting the assets took too long.');
  }
  return {
    ...result,
    caps: { fetches: budget.fetches, bytes: budget.bytes, navFallbacks: budget.navs, limits },
    skipped: budget.skipped,
    errors,
  };
}
