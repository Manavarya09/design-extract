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

const SAFE_VALUE_BAD = /javascript:|vbscript:|data:text|expression\s*\(|<\s*script|\\/i;

function urlsAreLocal(value) {
  const re = /url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;
  let m;
  while ((m = re.exec(value))) {
    if (!m[2].trim().startsWith('#')) return false;
  }
  return true;
}

// A '<' in a style sheet can open markup (an <img onerror> breaks out of an
// inline <svg> in HTML; a <script> is an element in XML), and a backslash is a
// CSS escape that hides url( and @import from the patterns below. Neither has
// a use in an icon's styles, so both are removed before anything else.
function cleanStyleText(css) {
  return String(css)
    .replace(/[<\\]/g, '')
    .replace(/@import[^;]*;?/gi, '')
    .replace(/@font-face\s*\{[^}]*\}/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/behavior\s*:[^;}]*/gi, '')
    .replace(/-moz-binding\s*:[^;}]*/gi, '')
    .replace(/url\(\s*(['"]?)(?!#)[^)]*\1\s*\)/gi, 'none')
    .replace(/javascript:/gi, '');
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
        if (String(value).trim().startsWith('#')) out['xlink:href'] = String(value).trim();
      }
      continue;
    }
    if (lower === 'style') {
      const kept = String(value).split(';').map((d) => d.trim()).filter((d) => d && !SAFE_VALUE_BAD.test(d) && urlsAreLocal(d) && !/behavior|-moz-binding/i.test(d));
      if (kept.length) out.style = kept.join(';');
      continue;
    }
    if (lower.includes(':')) continue; // xml:, inkscape:, sodipodi:, i:, ...
    if (SAFE_VALUE_BAD.test(value)) continue;
    if (/url\(/i.test(value) && !urlsAreLocal(value)) continue;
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
      if (lower === 'style') kids.push({ text: cleanStyleText(c.text) });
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
  const drawable = /<(path|circle|ellipse|rect|line|polyline|polygon|text|use)\b/.test(serializeXml(cleaned));
  if (!drawable) return { ok: false, reason: 'nothing_drawn' };
  return { ok: true, svg: serializeXml(cleaned), root: cleaned, removed: stats.removed };
}
