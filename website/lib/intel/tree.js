// The page tree every Market Intel extractor reads.
//
// A node is either { text } or { tag, attrs, children, box?, bg?, fs? }.
// Two producers make the same shape:
//   parseHtml(html)        a small, tolerant HTML parser (fixtures, plain HTTP
//                          fetches for the cheap confirm re-runs)
//   SERIALIZE_PAGE (capture.js)  runs in the browser and adds layout: box
//                          [x, y, w, h] in page pixels, bg (the computed
//                          background colour) and fs (font size) on headings
// so headline, nav, badge and pricing extraction is one set of pure functions
// with one set of tests. Nothing here runs a script or fetches anything.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'title', 'noscript', 'template', 'xmp', 'iframe']);
const DROP = new Set(['script', 'style', 'noscript', 'template', 'iframe', 'svg', 'canvas', 'video', 'audio', 'picture', 'object']);
// Opening one of these closes an open one of the same group.
const AUTO_CLOSE = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], option: ['option'], p: ['p'] };
const BLOCKS_CLOSE_P = new Set(['div', 'section', 'article', 'header', 'footer', 'nav', 'ul', 'ol', 'table', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'form', 'aside', 'main', 'blockquote', 'figure', 'pre', 'dl', 'p']);
const KEEP_ATTRS = new Set(['id', 'class', 'href', 'role', 'aria-label', 'aria-hidden', 'hidden', 'style', 'name', 'content', 'property', 'type', 'alt', 'data-testid', 'datetime', 'lang', 'rel', 'aria-modal']);

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', euro: '€', pound: '£', yen: '¥',
  cent: '¢', copy: '©', reg: '®', trade: '™', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', middot: '·',
  times: '×', rarr: '→', larr: '←', bull: '•', thinsp: ' ', ensp: ' ', emsp: ' ', zwj: '', zwnj: '', shy: '',
};

export function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    const v = NAMED[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}

function parseAttrs(src) {
  const attrs = {};
  const re = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(src))) {
    const name = m[1].toLowerCase();
    if (!KEEP_ATTRS.has(name)) continue;
    attrs[name] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

/**
 * Parse an HTML string into the node shape above. Tolerant: unknown closing
 * tags are ignored, unclosed ones close at the end. Scripts, styles, SVG and
 * media are dropped. Capped at `maxNodes` so a hostile page stays small.
 */
export function parseHtml(html, { maxNodes = 20000 } = {}) {
  const src = String(html || '');
  const root = { tag: 'root', attrs: {}, children: [] };
  const stack = [root];
  let count = 0;
  let i = 0;
  const top = () => stack[stack.length - 1];
  const dropping = () => stack.some((n) => n.drop);
  const push = (node) => { if (count++ < maxNodes && !dropping()) top().children.push(node); };
  const closeTo = (tag) => {
    for (let k = stack.length - 1; k > 0; k--) {
      if (stack[k].tag === tag) { stack.length = k; return true; }
    }
    return false;
  };

  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt === -1) { pushText(src.slice(i)); break; }
    if (lt > i) pushText(src.slice(i, lt));
    if (src.startsWith('<!--', lt)) { const end = src.indexOf('-->', lt + 4); i = end === -1 ? src.length : end + 3; continue; }
    if (src[lt + 1] === '!' || src[lt + 1] === '?') { const end = src.indexOf('>', lt); i = end === -1 ? src.length : end + 1; continue; }
    const m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/.exec(src.slice(lt, lt + 4000));
    if (!m) { pushText('<'); i = lt + 1; continue; }
    i = lt + m[0].length;
    const tag = m[2].toLowerCase();
    if (m[1]) {          // closing tag
      closeTo(tag);
      continue;
    }
    const selfClose = /\/\s*$/.test(m[3]);
    const auto = AUTO_CLOSE[tag];
    if (auto && auto.includes(top().tag)) stack.pop();
    if (BLOCKS_CLOSE_P.has(tag) && top().tag === 'p') stack.pop();
    if (RAW.has(tag)) {
      const close = src.toLowerCase().indexOf(`</${tag}`, i);
      const body = src.slice(i, close === -1 ? src.length : close);
      i = close === -1 ? src.length : src.indexOf('>', close) + 1 || src.length;
      if (tag === 'title') push({ tag, attrs: {}, children: [{ text: decodeEntities(body) }] });
      continue;
    }
    const node = { tag, attrs: parseAttrs(m[3]), children: [] };
    if (DROP.has(tag)) node.drop = true;
    if (!node.drop) push(node);
    if (!VOID.has(tag) && !selfClose) stack.push(node);
  }
  return root;

  function pushText(t) {
    if (!t || dropping()) return;
    const text = decodeEntities(t);
    if (!text.trim()) { if (/\s/.test(text)) push({ text: ' ' }); return; }
    push({ text });
  }
}

// ---- walking -------------------------------------------------------------

export const isEl = (n) => !!n && typeof n.tag === 'string';

export function* walk(node, parents = []) {
  if (!node) return;
  yield [node, parents];
  if (!isEl(node)) return;
  const next = [...parents, node];
  for (const c of node.children || []) yield* walk(c, next);
}

export function findAll(node, pred) {
  const out = [];
  for (const [n, parents] of walk(node)) if (isEl(n) && pred(n, parents)) out.push({ node: n, parents });
  return out;
}

const BLOCK = new Set(['div', 'p', 'section', 'article', 'header', 'footer', 'nav', 'li', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'tr', 'td', 'th', 'table', 'br', 'main', 'aside', 'form', 'blockquote', 'figure', 'figcaption', 'dt', 'dd', 'label', 'button']);

const SOFT_GAP = new Set(['span', 'a', 'small', 'sup', 'sub', 'strong', 'b', 'abbr', 'time', 'cite', 'summary']);

/** Visible text of a node, with a line break between block elements. */
export function textOf(node, { skip = null } = {}) {
  const parts = [];
  const rec = (n) => {
    if (!n) return;
    if (!isEl(n)) { parts.push(n.text); return; }
    if (isHidden(n) || (skip && skip(n))) return;
    if (n.tag === 'img') { if (n.attrs?.alt) parts.push(` ${n.attrs.alt} `); return; }
    // Adjacent spans usually paint apart ("$10" + "per user"), so they get a
    // soft space; whitespace is collapsed afterwards.
    const gap = BLOCK.has(n.tag) ? '\n' : SOFT_GAP.has(n.tag) ? ' ' : '';
    if (gap) parts.push(gap);
    for (const c of n.children || []) rec(c);
    if (gap) parts.push(gap);
  };
  rec(node);
  return parts.join('').replace(/[ \t ]+/g, ' ').replace(/ *\n[ \n]*/g, '\n').trim();
}

/** Text on one line. */
export const lineOf = (node, opts) => textOf(node, opts).replace(/\s*\n\s*/g, ' ').trim();

export function isHidden(n) {
  if (!isEl(n)) return false;
  const a = n.attrs || {};
  if ('hidden' in a) return true;
  if (a['aria-hidden'] === 'true' && !n.box) return true;   // the browser serializer already removed what is not painted
  const style = String(a.style || '').toLowerCase();
  return /display\s*:\s*none|visibility\s*:\s*hidden/.test(style);
}

export function attrText(n) {
  const a = n?.attrs || {};
  return `${a.id || ''} ${a.class || ''} ${a.role || ''} ${a['aria-label'] || ''} ${a['data-testid'] || ''}`.toLowerCase();
}

export const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

/** The <head> metadata a tree carries: title, description, og:title. */
export function pageMeta(root) {
  const out = { title: null, description: null, ogTitle: null, lang: null };
  for (const [n] of walk(root)) {
    if (!isEl(n)) continue;
    if (n.tag === 'html' && n.attrs.lang) out.lang = n.attrs.lang;
    if (n.tag === 'title' && !out.title) out.title = lineOf(n) || null;
    if (n.tag === 'meta') {
      const key = (n.attrs.name || n.attrs.property || '').toLowerCase();
      if (key === 'description' && !out.description) out.description = (n.attrs.content || '').trim() || null;
      if (key === 'og:title' && !out.ogTitle) out.ogTitle = (n.attrs.content || '').trim() || null;
    }
  }
  return out;
}
