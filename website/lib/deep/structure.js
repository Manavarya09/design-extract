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

// Hostile pages are the input here, so HTML is read by a single linear scan:
// no backtracking regular expressions, closing tags found with indexOf, input
// capped. Cost is O(n) in the capped size whatever the page contains.
export const MAX_HTML_CHARS = 200_000;
const MAX_TAG_CHARS = 4096;
const RAW_TEXT = new Set(['script', 'style', 'noscript', 'template', 'svg', 'textarea', 'title']);
const isNameChar = (c) => (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 45 || c === 58;

/**
 * Calls onTag({ closing, tag, attrs, selfClose }) for every tag, in order.
 * Comments are skipped; the body of script/style/svg/etc. is skipped to its
 * closing tag (an unterminated one skips the rest of the page).
 */
export function scanTags(html, onTag) {
  const src = String(html || '').slice(0, MAX_HTML_CHARS);
  const lower = src.toLowerCase();
  const n = src.length;
  let i = 0;
  let gt = -1; // cached position of the next '>' at or after i
  while (i < n) {
    const lt = src.indexOf('<', i);
    if (lt < 0) break;
    if (src.startsWith('<!--', lt)) {
      const end = src.indexOf('-->', lt + 4);
      if (end < 0) break;
      i = end + 3;
      continue;
    }
    let p = lt + 1;
    const closing = src.charCodeAt(p) === 47;
    if (closing) p++;
    const nameStart = p;
    while (p < n && isNameChar(src.charCodeAt(p))) p++;
    const first = src.charCodeAt(nameStart);
    const letter = (first >= 97 && first <= 122) || (first >= 65 && first <= 90);
    if (p === nameStart || !letter) { i = lt + 1; continue; }
    if (gt < p) {
      gt = src.indexOf('>', p);
      if (gt < 0) break; // no tag can close after this point
    }
    if (gt - lt > MAX_TAG_CHARS) { i = lt + 1; continue; } // not a real tag
    const tag = lower.slice(nameStart, p);
    const attrs = src.slice(p, gt);
    onTag({ closing, tag, attrs, selfClose: attrs.endsWith('/') });
    i = gt + 1;
    if (!closing && RAW_TEXT.has(tag) && !attrs.endsWith('/')) {
      const end = lower.indexOf('</' + tag, i);
      if (end < 0) break;
      i = end; // the closing tag is then scanned normally
    }
  }
}

const bucket = (n) => (n <= 0 ? 0 : Math.floor(Math.log2(n)) + 1);

/**
 * DOM-structure signature of an HTML string.
 * Returns { hash, elements, ok }. ok is false for an empty shell, which must
 * not be deduped by hash.
 */
export function skeletonOfHtml(html) {
  const stack = [];
  const shape = new Set();
  const counts = Object.fromEntries(COUNTED.map((t) => [t, 0]));
  let elements = 0;
  scanTags(html, ({ closing, tag, selfClose }) => {
    if (closing) {
      const at = stack.lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      return;
    }
    elements++;
    if (tag in counts) counts[tag]++;
    const depth = stack.length;
    if (STRUCTURAL.has(tag) && depth <= MAX_DEPTH) shape.add(`${Math.min(depth, MAX_DEPTH)}:${tag}`);
    if (!VOID.has(tag) && !selfClose) {
      stack.push(tag);
      if (stack.length > 512) stack.shift(); // pathological nesting stays bounded
    }
  });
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
  const zoneTags = new Set(['nav', 'header', 'footer']);
  const inZone = [];
  const anywhere = [];
  let depth = 0; // how many open nav/header/footer we are inside
  scanTags(html, ({ closing, tag, attrs }) => {
    if (zoneTags.has(tag)) { depth = closing ? Math.max(0, depth - 1) : depth + 1; return; }
    if (closing || tag !== 'a') return;
    const href = hrefOf(attrs);
    if (href == null) return;
    (depth > 0 ? inZone : anywhere).push(href);
  });
  const out = [];
  const seen = new Set();
  for (const href of inZone.length ? inZone : anywhere) {
    const url = normalizePageUrl(href, base);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
    if (out.length >= max) break;
  }
  return out;
}

// The href value of a tag's attribute text, found by a linear scan.
function hrefOf(attrs) {
  const lower = attrs.toLowerCase();
  let from = 0;
  while (from < lower.length) {
    const at = lower.indexOf('href', from);
    if (at < 0) return null;
    from = at + 4;
    if (at > 0 && !/\s/.test(lower[at - 1])) continue;
    let p = from;
    while (p < attrs.length && /\s/.test(attrs[p])) p++;
    if (attrs[p] !== '=') continue;
    p++;
    while (p < attrs.length && /\s/.test(attrs[p])) p++;
    const q = attrs[p];
    if (q === '"' || q === "'") {
      const end = attrs.indexOf(q, p + 1);
      return end < 0 ? null : attrs.slice(p + 1, end);
    }
    let e = p;
    while (e < attrs.length && !/\s/.test(attrs[e])) e++;
    return attrs.slice(p, e);
  }
  return null;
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
