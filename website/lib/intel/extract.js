// One page as Market Intel sees it: the hero (headline, subhead, calls to
// action, a launch pill), the nav, "new" badges, section headings, the list
// of posts on a changelog or blog index, and every same-origin link. Pure:
// reads a tree from tree.js, never the network.

import { HEADINGS, isEl, lineOf, pageMeta, walk } from './tree.js';
import { isNoiseRegion } from './noise.js';
import { extractPricing } from './pricing.js';

// A short pill such as "New Loops →" or "Beta: Agents" is an announcement, not a call to action.
export const PILL_RE = /^(new|beta|introducing|announcing|launch(ing)?|now live)\b[\s:–—-]*\S.{0,60}$/i;
export const LAUNCH_RE = /\b(introducing|announcing|new:|now available|now in (beta|ga)|just (launched|shipped)|launch(ed|ing)?|meet\s+\w+|is here|public beta|early access|series [a-e]\b|raised|acquires|acquired)/i;
const BADGE_RE = /^(new|beta|preview|alpha|early access|coming soon|soon|updated|new!)$/i;
const CTA_MAX = 32;
const MAX_NAV = 16;
const MAX_LINKS = 400;
const MAX_ENTRIES = 12;

const clean = (s, n = 240) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// Document-order list of [node, parents] with noise regions cut out.
function readable(root) {
  const out = [];
  const rec = (n, parents) => {
    if (!isEl(n)) { out.push([n, parents]); return; }
    if (isNoiseRegion(n)) return;
    if ('hidden' in (n.attrs || {}) || /display\s*:\s*none/.test(n.attrs?.style || '')) return;
    out.push([n, parents]);
    const next = [...parents, n];
    for (const c of n.children || []) rec(c, next);
  };
  rec(root, []);
  return out;
}

const skipNoise = (n) => isNoiseRegion(n);
// Animated headlines are often painted twice (a visible layer and a copy for
// the effect): "Ship faster Ship faster" reads as "Ship faster".
export function undouble(t) {
  const s = String(t || '').trim();
  const w = s.split(' ');
  if (w.length >= 2 && w.length % 2 === 0) {
    const half = w.length / 2;
    if (w.slice(0, half).join(' ').toLowerCase() === w.slice(half).join(' ').toLowerCase()) return w.slice(0, half).join(' ');
  }
  return s;
}
const textLine = (n) => undouble(clean(lineOf(n, { skip: skipNoise }), 400));
const inTag = (parents, tags) => parents.some((p) => tags.includes(p.tag));

function absolute(href, base) {
  try {
    const u = new URL(href, base);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    u.hash = '';
    return u;
  } catch { return null; }
}

function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return null;
  const ch = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

// The headline: the page's h1 (the biggest when the browser measured font
// sizes, the first otherwise), else the first h2 above the fold.
function pickHeadline(nodes, viewportH) {
  const heads = nodes.filter(([n, p]) => isEl(n) && (n.tag === 'h1' || n.tag === 'h2') && !inTag(p, ['nav', 'footer']) && textLine(n).length >= 3);
  const h1 = heads.filter(([n]) => n.tag === 'h1');
  const pool = h1.length ? h1 : heads.filter(([n]) => !n.box || n.box[1] < viewportH * 1.2);
  if (!pool.length) return null;
  if (pool.some(([n]) => n.fs)) return [...pool].sort((a, b) => (b[0].fs || 0) - (a[0].fs || 0) || (a[0].box?.[1] ?? 0) - (b[0].box?.[1] ?? 0))[0];
  return pool[0];
}

// The hero block around the headline: with layout, the largest ancestor that
// is still under 1.6 screens tall; without, the nearest section or header.
function heroOf(head, viewportH) {
  const [, parents] = head;
  const up = [...parents].reverse().filter((p) => p.tag !== 'root' && p.tag !== 'html' && p.tag !== 'body');
  if (up.some((p) => p.box)) {
    let best = null;
    for (const p of up) {
      if (!p.box) continue;
      if (p.box[3] > viewportH * 1.6) break;
      if (p.tag === 'main') break;
      best = p;
    }
    return best || up[0] || null;
  }
  return up.find((p) => ['section', 'header'].includes(p.tag) && !hasDescendant(p, 'nav'))
    || up.find((p) => p.tag !== 'main' && countHeadings(p) <= 3 && lineOf(p).length < 900)
    || up[0] || null;
}

function hasDescendant(n, tag) {
  for (const [d] of walk(n)) if (d !== n && isEl(d) && d.tag === tag) return true;
  return false;
}

function countHeadings(n) {
  let c = 0;
  for (const [d] of walk(n)) if (isEl(d) && HEADINGS.includes(d.tag)) c++;
  return c;
}

function bgOf(node, parents) {
  if (node?.bg) return node.bg;
  for (const p of [...(parents || [])].reverse()) if (p.bg) return p.bg;
  return null;
}

/** Smallest elements whose whole own text is a short label. */
function leafLabels(container, filter) {
  const out = [];
  for (const [n, parents] of walk(container)) {
    if (!isEl(n) || isNoiseRegion(n) || parents.some(isNoiseRegion)) continue;
    if (!filter(n, parents)) continue;
    out.push({ node: n, parents, text: textLine(n) });
  }
  return out;
}

function navRoot(nodes) {
  const nav = nodes.find(([n, p]) => isEl(n) && (n.tag === 'nav' || n.attrs?.role === 'navigation') && !inTag(p, ['footer']));
  return nav ? nav[0] : null;
}

function navOf(nodes, base) {
  const navs = nodes.filter(([n, p]) => isEl(n) && (n.tag === 'nav' || n.attrs?.role === 'navigation') && !inTag(p, ['footer']) && !p.some((x) => x.tag === 'nav'));
  const header = nodes.find(([n, p]) => isEl(n) && n.tag === 'header' && !inTag(p, ['main', 'article', 'section', 'footer']));
  const roots = navs.length ? [navs[0][0], ...(navs[1] && navs[1][0].box && navs[1][0].box[1] < 150 ? [navs[1][0]] : [])] : header ? [header[0]] : [];
  const seen = new Set();
  const items = [];
  for (const r of roots) {
    for (const { node } of leafLabels(r, (n) => n.tag === 'a' || n.tag === 'button')) {
      // "Connect New": the label is "Connect", the badge is kept apart.
      const isBadge = (d) => d !== node && isEl(d) && BADGE_RE.test(lineOf(d));
      const text = clean(lineOf(node, { skip: (d) => isNoiseRegion(d) || isBadge(d) }), 60);
      const badge = [...walk(node)].find(([d]) => isBadge(d));
      if (text.length < 2 || text.length > 30) continue;
      const key = text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const u = node.attrs?.href ? absolute(node.attrs.href, base) : null;
      items.push({ label: text, href: u && u.origin === new URL(base).origin ? u.pathname : null, ...(badge && { badge: lineOf(badge[0]) }) });
      if (items.length >= MAX_NAV) return items;
    }
  }
  return items;
}

function badgesOf(nodes) {
  const out = [];
  const seen = new Set();
  for (const [n, parents] of nodes) {
    if (!isEl(n) || ['body', 'html', 'root', 'main'].includes(n.tag)) continue;
    const t = textLine(n);
    if (!BADGE_RE.test(t)) continue;
    // Only the innermost element carrying the badge text.
    if ((n.children || []).some((c) => isEl(c) && BADGE_RE.test(textLine(c)))) continue;
    const parent = parents[parents.length - 1];
    let context = parent ? textLine(parent).replace(t, '').trim() : '';
    if (context.length > 60) context = context.slice(0, 60);
    const key = `${t.toLowerCase()}|${context.toLowerCase()}`;
    if (seen.has(key) || !context) continue;
    seen.add(key);
    out.push({ text: t, context });
    if (out.length >= 10) break;
  }
  return out;
}

function entriesOf(nodes, base, kind) {
  if (!['changelog', 'blog'].includes(kind)) return [];
  const basePath = new URL(base).pathname.replace(/\/$/, '');
  const out = [];
  const seen = new Set();
  for (const [n, parents] of nodes) {
    if (!isEl(n) || n.tag !== 'a' || !n.attrs?.href || inTag(parents, ['nav', 'header', 'footer'])) continue;
    const u = absolute(n.attrs.href, base);
    if (!u || u.origin !== new URL(base).origin) continue;
    const path = u.pathname.replace(/\/$/, '');
    if (!path.startsWith(`${basePath}/`) || path === basePath) continue;
    if (/\/(page|tag|tags|category|author)\//.test(path) || /\/\d+$/.test(path.slice(basePath.length))) continue;
    if (seen.has(path)) continue;
    const head = [...walk(n)].find(([d]) => isEl(d) && HEADINGS.includes(d.tag));
    const title = clean(head ? textLine(head[0]) : textLine(n), 140);
    if (title.length < 4) continue;
    seen.add(path);
    out.push({ path, title });
    if (out.length >= MAX_ENTRIES) break;
  }
  return out;
}

/**
 * The page model.
 *   root       a tree (tree.js)
 *   url        the page address (to resolve links)
 *   kind       home | pricing | product | changelog | blog | careers | docs | signup | other
 */
export function extractPage(root, { url, kind = 'other', viewportH = 900 } = {}) {
  const nodes = readable(root);
  const meta = pageMeta(root);
  const head = pickHeadline(nodes, viewportH);
  const hero = head ? heroOf(head, viewportH) : null;
  const headline = head ? textLine(head[0]) : null;

  let subhead = null;
  let ctas = [];
  let announcement = null;
  if (hero) {
    let past = false;
    for (const [n, parents] of walk(hero)) {
      if (n === head[0]) { past = true; continue; }
      if (!isEl(n) || isNoiseRegion(n) || parents.some(isNoiseRegion) || parents.includes(head[0])) continue;
      const leafish = !(n.children || []).some((c) => isEl(c) && !['a', 'span', 'strong', 'em', 'b', 'i', 'br', 'code', 'sup', 'mark'].includes(c.tag));
      if (!leafish) continue;
      const t = textLine(n);
      if (!past && !announcement && t.length >= 6 && t.length <= 90 && (LAUNCH_RE.test(t) || PILL_RE.test(t))) announcement = t;
      if (past && !subhead && ['p', 'div', 'span', 'h2', 'h3'].includes(n.tag) && t.length >= 25 && t.length <= 320 && t !== headline) subhead = t;
    }
    ctas = leafLabels(hero, (n, parents) => (n.tag === 'a' || n.tag === 'button') && n.attrs?.role !== 'tab' && !inTag(parents, ['nav']) && !parents.some((p) => p.attrs?.role === 'tablist'))
      .map((x) => x.text).filter((t) => t.length >= 2 && t.length <= CTA_MAX && t !== announcement);
    const pill = ctas.find((t) => PILL_RE.test(t));
    if (pill && !announcement) announcement = pill;
    ctas = ctas.filter((t) => !PILL_RE.test(t));
    ctas = [...new Set(ctas)].slice(0, 3);
  }
  // An announcement bar across the top of the page counts too.
  // With layout: a short strip in the top 140px. Without: anything above the
  // headline, outside the nav.
  if (!announcement) {
    for (const [n, parents] of nodes) {
      if (head && n === head[0]) break;
      if (!isEl(n) || inTag(parents, ['nav']) || n.tag === 'nav') continue;
      if (n.box ? n.box[1] > 140 || n.box[3] > 90 : false) continue;
      const t = textLine(n);
      if (t.length >= 6 && t.length <= 110 && (LAUNCH_RE.test(t) || PILL_RE.test(t)) && !(n.children || []).some((c) => isEl(c) && textLine(c) === t)) { announcement = t; break; }
    }
  }

  const base = url || 'https://example.invalid/';
  const origin = new URL(base).origin;
  const links = [];
  const seenLinks = new Set();
  for (const [n] of nodes) {
    if (!isEl(n) || n.tag !== 'a' || !n.attrs?.href) continue;
    const u = absolute(n.attrs.href, base);
    if (!u || u.origin !== origin) continue;
    const p = u.pathname.replace(/\/$/, '') || '/';
    if (seenLinks.has(p)) continue;
    seenLinks.add(p);
    links.push(p);
    if (links.length >= MAX_LINKS) break;
  }

  const sections = nodes
    .filter(([n, p]) => isEl(n) && n.tag === 'h2' && !inTag(p, ['nav', 'footer', 'header']))
    .map(([n]) => clean(textLine(n), 120)).filter(Boolean).slice(0, 24);

  const heroBg = hero ? bgOf(hero, head[1]) : null;
  const lum = luminance(heroBg);
  return {
    url: url || null,
    kind,
    title: meta.title ? clean(meta.title, 160) : null,
    description: meta.description ? clean(meta.description, 300) : null,
    headline: headline ? clean(headline, 240) : null,
    subhead: subhead ? clean(subhead, 320) : null,
    ctas,
    announcement,
    nav: navOf(nodes, base),
    navBox: navRoot(nodes)?.box || null,
    badges: badgesOf(nodes),
    sections,
    entries: entriesOf(nodes, base, kind),
    hero: {
      box: hero?.box || head?.[0]?.box || null,
      headlineBox: head?.[0]?.box || null,
      bg: heroBg,
      dark: lum == null ? null : lum < 0.18,
    },
    pricing: kind === 'pricing' ? extractPricing(root) : null,
    links,
  };
}
