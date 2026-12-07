// A small, tolerant SVG reader and writer. No DOM in Node, and the markup comes
// from other people's pages, so this is also the base of the sanitiser: it
// never evaluates anything, caps depth and node count, and rebuilds markup
// from a tree rather than passing strings through.

const MAX_DEPTH = 48;
const MAX_NODES = 6000;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function escapeAttr(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

export function escapeText(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const ATTR = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

function parseAttrs(src) {
  const attrs = {};
  let m;
  ATTR.lastIndex = 0;
  while ((m = ATTR.exec(src))) {
    const value = m[2] ?? m[3] ?? m[4] ?? '';
    if (!(m[1] in attrs)) attrs[m[1]] = decodeEntities(value);
  }
  return attrs;
}

/**
 * Parse markup into { tag, attrs, children } where a child is a node or
 * { text }. Returns the first element, or null if the markup is not usable
 * (no element, too deep, too many nodes).
 */
export function parseXml(markup) {
  const s = String(markup || '');
  let i = 0;
  let count = 0;
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const top = () => stack[stack.length - 1];

  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt === -1) {
      if (stack.length > 1) top().children.push({ text: decodeEntities(s.slice(i)) });
      break;
    }
    if (lt > i && stack.length > 1) top().children.push({ text: decodeEntities(s.slice(i, lt)) });

    if (s.startsWith('<!--', lt)) {
      const end = s.indexOf('-->', lt + 4);
      i = end === -1 ? s.length : end + 3;
    } else if (s.startsWith('<![CDATA[', lt)) {
      const end = s.indexOf(']]>', lt + 9);
      const text = s.slice(lt + 9, end === -1 ? s.length : end);
      if (stack.length > 1) top().children.push({ text });
      i = end === -1 ? s.length : end + 3;
    } else if (s.startsWith('<?', lt)) {
      const end = s.indexOf('?>', lt + 2);
      i = end === -1 ? s.length : end + 2;
    } else if (s.startsWith('<!', lt)) {
      // DOCTYPE, possibly with an internal subset in [...]. Entities are never expanded.
      let depth = 0;
      let j = lt + 2;
      for (; j < s.length; j++) {
        if (s[j] === '[') depth++;
        else if (s[j] === ']') depth--;
        else if (s[j] === '>' && depth <= 0) break;
      }
      i = j + 1;
    } else if (s[lt + 1] === '/') {
      const end = s.indexOf('>', lt + 2);
      const name = s.slice(lt + 2, end === -1 ? s.length : end).trim();
      i = end === -1 ? s.length : end + 1;
      // Close the nearest open element of that name; ignore stray closers.
      for (let k = stack.length - 1; k > 0; k--) {
        if (stack[k].tag === name) { stack.length = k; break; }
      }
    } else {
      // Opening tag: find its end, respecting quotes.
      let j = lt + 1;
      let quote = null;
      for (; j < s.length; j++) {
        const ch = s[j];
        if (quote) { if (ch === quote) quote = null; } else if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '>') break;
      }
      const inner = s.slice(lt + 1, j);
      i = j + 1;
      const selfClose = inner.endsWith('/');
      const body = selfClose ? inner.slice(0, -1) : inner;
      const nm = /^[^\s/>]+/.exec(body);
      if (!nm) continue;
      const tag = nm[0];
      if (++count > MAX_NODES) return null;
      const node = { tag, attrs: parseAttrs(body.slice(tag.length)), children: [] };
      top().children.push(node);
      if (!selfClose) {
        if (stack.length > MAX_DEPTH) return null;
        // Raw-text elements: take everything up to the matching close tag.
        if (/^(style|script)$/i.test(tag)) {
          const re = new RegExp(`</${tag}\\s*>`, 'i');
          const rest = s.slice(i);
          const m = re.exec(rest);
          const text = m ? rest.slice(0, m.index) : rest;
          if (text) node.children.push({ text: text.replace(/^<!\[CDATA\[|\]\]>$/g, '') });
          i += m ? m.index + m[0].length : rest.length;
        } else {
          stack.push(node);
        }
      }
    }
  }
  return root.children.find((c) => c.tag) || null;
}

export function serializeXml(node, { indent = '' } = {}) {
  if (node.text !== undefined) return escapeText(node.text);
  const attrs = Object.entries(node.attrs || {}).map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join('');
  const kids = node.children || [];
  if (!kids.length) return `<${node.tag}${attrs}/>`;
  const onlyText = kids.every((c) => c.text !== undefined);
  // Style text is escaped like any other text: it is XML, and an unescaped
  // '<' in it would be markup to the next parser.
  if (onlyText) return `<${node.tag}${attrs}>${kids.map((c) => escapeText(c.text)).join('')}</${node.tag}>`;
  return `<${node.tag}${attrs}>${kids.map((c) => serializeXml(c, { indent })).join('')}</${node.tag}>`;
}

/** Every element in document order (including the node itself). */
export function* walk(node) {
  if (!node || node.text !== undefined) return;
  yield node;
  for (const c of node.children || []) yield* walk(c);
}
