// Page discovery helpers and template sampling for Deep Crawl. Pure.
//
// Pages that share a template (every blog post, every product page) add little
// design information, so before the expensive extraction each candidate page is
// fetched once as plain HTML and reduced to a DOM-structure hash. Pages with the
// same hash are one template; only a few of each are extracted.

import { createHash } from 'node:crypto';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
// Tags that define the shape of a page. Inline text tags are left out so two
// articles with different prose hash the same.
const STRUCTURAL = new Set([
  'header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'form', 'table', 'ul', 'ol', 'dl',
  'h1', 'h2', 'h3', 'figure', 'button', 'input', 'select', 'textarea', 'img', 'video', 'iframe', 'details', 'dialog',
]);
const COUNTED = ['a', 'li', 'img', 'button', 'input', 'p', 'section', 'article', 'h2', 'h3'];
const MAX_DEPTH = 6;
// Below this many elements the HTML is an empty shell (client-rendered), so
// the hash says nothing about the page.
export const MIN_ELEMENTS = 25;

const bucket = (n) => (n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1);

/**
 * DOM-structure signature of an HTML string.
 * Returns { hash, elements, ok }. ok is false for an empty shell, which must
 * not be deduped by hash.
 */
export function skeletonOfHtml(html) {
  let src = String(html || '').slice(0, 2_000_000);
  src = src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<svg\b[\s\S]*?<\/svg\s*>/gi, '<svg></svg>');
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g;
  const stack = [];
  const shape = new Set();
  const counts = Object.fromEntries(COUNTED.map((t) => [t, 0]));
  let elements = 0;
  let m;
  while ((m = re.exec(src))) {
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (closing) {
      const at = stack.lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      continue;
    }
    elements++;
    if (tag in counts) counts[tag]++;
    const depth = stack.length;
    if (STRUCTURAL.has(tag) && depth <= MAX_DEPTH) shape.add(`${Math.min(depth, MAX_DEPTH)}:${tag}`);
    if (!VOID.has(tag) && m[3] !== '/') stack.push(tag);
  }
  const sig = [...shape].sort().join('|') + '#' + COUNTED.map((t) => `${t}${bucket(counts[t])}`).join(',');
  return {
    hash: createHash('sha1').update(sig).digest('hex').slice(0, 12),
    elements,
    ok: elements >= MIN_ELEMENTS,
  };
}

const SKIP_EXT = /\.(pdf|jpe?g|png|gif|svg|webp|avif|ico|zip|gz|mp4|webm|mp3|xml|json|txt|css|js|woff2?|csv)$/i;
const SKIP_PATH = /\/(login|signin|sign-in|signup|sign-up|register|logout|auth|cart|checkout|wp-admin|wp-json|cdn-cgi|_next|api)(\/|$)/i;

/** Same-origin page URLs found in the nav-like parts of a page, in order. */
export function extractNavLinks(html, baseUrl, { max = 200 } = {}) {
  let base;
  try { base = new URL(baseUrl); } catch { return []; }
  const src = String(html || '').slice(0, 2_000_000).replace(/<!--[\s\S]*?-->/g, '');
  const zones = [...src.matchAll(/<(nav|header|footer)\b[\s\S]*?<\/\1\s*>/gi)].map((z) => z[0]);
  const text = zones.length ? zones.join('\n') : src;
  const out = [];
  const seen = new Set();
  for (const a of text.matchAll(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const url = normalizePageUrl(a[1] ?? a[2], base);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
    if (out.length >= max) break;
  }
  return out;
}

/** An absolute, fragment-free, same-origin page URL, or null. */
export function normalizePageUrl(href, base) {
  if (!href || /^(mailto:|tel:|javascript:|data:|#)/i.test(href.trim())) return null;
  let u;
  try { u = new URL(href.trim(), base); } catch { return null; }
  if (u.origin !== new URL(base).origin) return null;
  if (SKIP_EXT.test(u.pathname) || SKIP_PATH.test(u.pathname)) return null;
  u.hash = '';
  u.search = '';
  const path = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : '/';
  return `${u.origin}${path}`;
}

/** /blog/my-first-post -> /blog/:slug, /p/123 -> /p/:id. Used when HTML has no usable hash. */
export function pathTemplate(url) {
  let u;
  try { u = new URL(url); } catch { return '/'; }
  const segs = u.pathname.split('/').filter(Boolean);
  const out = segs.map((s, i) => {
    if (/^\d+$/.test(s)) return ':id';
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s)) return ':id';
    // The leaf of a section (/blog/some-post) is content, not structure.
    if (i === segs.length - 1 && segs.length >= 2 && (s.split('-').length >= 3 || s.length > 24)) return ':slug';
    return s.toLowerCase();
  });
  return '/' + out.join('/');
}

/**
 * Choose which pages to extract.
 *   pages  [{ url, hash?, ok? }] in priority order (home and nav first)
 *   limit  most pages to return
 * Pages share a template when they share a structure hash (when `ok`), else the
 * same path template. Round 1 takes the first page of every template, round 2
 * the second, and so on up to `perTemplate`, so each template is represented
 * before any is repeated. Returns { selected: string[], templates }.
 */
export function pickSamples(pages, { limit = 50, perTemplate = 3 } = {}) {
  const groups = new Map();
  const seen = new Set();
  for (const p of pages) {
    if (!p?.url || seen.has(p.url)) continue;
    seen.add(p.url);
    const id = p.ok && p.hash ? `h:${p.hash}` : `p:${pathTemplate(p.url)}`;
    if (!groups.has(id)) groups.set(id, { id, hash: p.ok ? p.hash : null, pathTemplate: pathTemplate(p.url), urls: [] });
    groups.get(id).urls.push(p.url);
  }
  const list = [...groups.values()];
  const selected = [];
  for (let round = 0; round < perTemplate && selected.length < limit; round++) {
    for (const g of list) {
      if (selected.length >= limit) break;
      if (g.urls[round]) { selected.push(g.urls[round]); (g.sampled ||= []).push(g.urls[round]); }
    }
  }
  const templates = list.map((g) => ({
    id: g.id, hash: g.hash, pathTemplate: g.pathTemplate, pages: g.urls.length, sampled: g.sampled || [],
  }));
  return { selected, templates };
}
