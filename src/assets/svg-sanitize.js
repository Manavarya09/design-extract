// Make an SVG from someone else's page safe to store, preview and put in a zip.
//
// It is an allow-list rebuild, not a filter over the original string: parse,
// keep only known drawing elements, drop every event handler, script, external
// reference and metadata, and write the markup out again. Nothing in the result
// can run code or fetch another file, so it is safe in an <img>, a download and
// a sprite.

import { parseXml, serializeXml } from './svg-parse.js';

const ALLOWED = new Set([
  'svg', 'g', 'defs', 'symbol', 'use', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'title', 'desc', 'clippath', 'mask', 'marker', 'pattern', 'lineargradient', 'radialgradient',
  'stop', 'style', 'filter', 'fegaussianblur', 'feoffset', 'feblend', 'fecolormatrix', 'fecomponenttransfer',
  'fefuncr', 'fefuncg', 'fefuncb', 'fefunca', 'fecomposite', 'feflood', 'femerge', 'femergenode',
  'femorphology', 'feturbulence', 'fedisplacementmap', 'fedropshadow', 'feconvolvematrix',
]);

// Elements that are dropped with everything inside them.
const DROP_WITH_CHILDREN = new Set(['script', 'foreignobject', 'metadata', 'image', 'animate', 'set', 'animatetransform', 'animatemotion', 'iframe', 'object', 'embed', 'audio', 'video', 'canvas']);

const KEEP_ARIA = new Set(['aria-label', 'aria-hidden', 'aria-labelledby', 'role']);

// Anything here in a value or a style sheet rejects it whole. Nothing is
// deleted out of a string and the rest kept: deleting a token in one pass
// lets a payload rebuild itself around the hole ("@im@import;port",
// "javajavascript:script:"). A '<' can open markup (an <img onerror> breaks out
// of an inline <svg> in HTML; a <script> is an element once parsed as XML) and
// a backslash is a CSS escape that hides every other pattern.
const BAD = /[<\\]|javascript:|vbscript:|data:|expression|behavior|-moz-binding|@import|@font-face|@namespace|image-set|\bimage\(|\bsrc\(/i;

// The only url() an icon needs: a reference to a gradient, clip or mask in
// the same file.
const LOCAL_URL = /^url\(#[\w-]{1,120}\)/i;

/** True when every url( in the value is a strict same-file reference. */
function urlsAreLocal(value) {
  const v = String(value);
  const re = /url\(/gi;
  let m;
  while ((m = re.exec(v))) {
    if (!LOCAL_URL.test(v.slice(m.index))) return false;
  }
  return true;
}

/** The value if it is safe as it stands, else null. Never edited. */
function safeValue(value) {
  const v = String(value);
  return BAD.test(v) || !urlsAreLocal(v) ? null : v;
}

/** A style sheet kept as it stands, or null to drop the whole <style>. */
function cleanStyleText(css) {
  return safeValue(css);
}

function cleanAttrs(attrs, tag) {
  const out = {};
  for (const [rawName, value] of Object.entries(attrs)) {
    const name = rawName;
    const lower = name.toLowerCase();
    if (lower.startsWith('on')) continue;
    if (lower === 'xmlns' || lower === 'xmlns:xlink') continue; // re-added on the root
    if (lower.startsWith('xmlns:')) continue;
    if (lower.startsWith('data-')) continue;
    if (lower.startsWith('aria-') || lower === 'role') { if (KEEP_ARIA.has(lower)) out[name] = value; continue; }
    if (lower === 'href' || lower === 'xlink:href') {
      if (tag === 'use' || tag === 'textpath' || tag === 'lineargradient' || tag === 'radialgradient' || tag === 'pattern') {
        if (/^#[\w-]{1,120}$/.test(String(value).trim())) out['xlink:href'] = String(value).trim();
      }
      continue;
    }
    if (lower === 'style') {
      // One bad declaration drops the whole attribute.
      const v = safeValue(value);
      if (v != null && v.trim()) out.style = v;
      continue;
    }
    if (lower.includes(':')) continue; // xml:, inkscape:, sodipodi:, i:, ...
    if (safeValue(value) == null) continue;
    if (lower === 'focusable' || lower === 'tabindex' || lower === 'version' || lower === 'baseprofile' || lower === 'enable-background') continue;
    out[name] = value;
  }
  return out;
}

function cleanNode(node, depth, stats) {
  if (node.text !== undefined) return node;
  const lower = node.tag.toLowerCase().replace(/^svg:/, '');
  if (DROP_WITH_CHILDREN.has(lower)) { stats.removed++; return null; }
  if (!ALLOWED.has(lower)) {
    // Unknown wrappers (a, switch, sodipodi:namedview) are dropped but their drawable children are kept.
    stats.removed++;
    return { unwrap: (node.children || []).map((c) => cleanNode(c, depth + 1, stats)).filter(Boolean) };
  }
  const tag = lower === node.tag ? node.tag : (['clippath', 'lineargradient', 'radialgradient'].includes(lower)
    ? { clippath: 'clipPath', lineargradient: 'linearGradient', radialgradient: 'radialGradient' }[lower]
    : node.tag.replace(/^svg:/, ''));
  const attrs = cleanAttrs(node.attrs || {}, lower);
  if (lower === 'use' && !attrs['xlink:href']) { stats.removed++; return null; }
  const kids = [];
  for (const c of node.children || []) {
    if (c.text !== undefined) {
      if (lower === 'style') {
        const css = cleanStyleText(c.text);
        if (css == null) { stats.removed++; return null; }
        kids.push({ text: css });
      }
      else if (['text', 'tspan', 'title', 'desc'].includes(lower)) kids.push({ text: c.text });
      continue;
    }
    const r = cleanNode(c, depth + 1, stats);
    if (!r) continue;
    if (r.unwrap) kids.push(...r.unwrap.flatMap((u) => (u.unwrap ? u.unwrap : [u])));
    else kids.push(r);
  }
  if (lower === 'style' && !kids.some((k) => k.text && k.text.trim())) return null;
  return { tag, attrs, children: kids };
}

// A last look at the written markup, whatever the steps above did. Text is
// escaped on the way out, so a '<' here is always a tag we wrote.
const OUTPUT_BAD = /<\/?(script|foreignobject|iframe|object|embed|image|img|animate|set|a)\b|\son[a-z]+\s*=|javascript:|vbscript:|@import|expression\s*\(|behavior\s*:|-moz-binding|\\/i;
function outputIsInert(markup) {
  return !OUTPUT_BAD.test(markup) && urlsAreLocal(markup);
}

/**
 * { ok, svg, root, removed } for an SVG string. `ok: false` with a `reason`
 * when it is not an SVG, is too big, or has nothing drawable.
 */
export function sanitizeSvg(markup, { maxBytes = 200 * 1024 } = {}) {
  const src = String(markup || '');
  if (!src.trim()) return { ok: false, reason: 'empty' };
  if (Buffer.byteLength(src) > maxBytes) return { ok: false, reason: 'too_big' };
  const parsed = parseXml(src);
  if (!parsed) return { ok: false, reason: 'unparsable' };
  if (parsed.tag.toLowerCase().replace(/^svg:/, '') !== 'svg') return { ok: false, reason: 'not_svg' };
  const stats = { removed: 0 };
  const cleaned = cleanNode(parsed, 0, stats);
  if (!cleaned || cleaned.unwrap) return { ok: false, reason: 'not_svg' };
  cleaned.tag = 'svg';
  cleaned.attrs = { xmlns: 'http://www.w3.org/2000/svg', ...cleaned.attrs };
  const hasHref = JSON.stringify(cleaned).includes('xlink:href');
  if (hasHref) cleaned.attrs['xmlns:xlink'] = 'http://www.w3.org/1999/xlink';
  const out = serializeXml(cleaned);
  const drawable = /<(path|circle|ellipse|rect|line|polyline|polygon|text|use)\b/.test(out);
  if (!drawable) return { ok: false, reason: 'nothing_drawn' };
  if (!outputIsInert(out)) return { ok: false, reason: 'unsafe' };
  return { ok: true, svg: out, root: cleaned, removed: stats.removed };
}
