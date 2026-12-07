// Icons come from someone else's website, and the docs page is served from our
// origin, so every SVG is rebuilt from an allow-list: only drawing elements and
// plain presentation attributes survive. Anything else (script, style, use,
// foreignObject, images, event handlers, links, url() references, unbalanced
// tags) rejects the whole icon.

const TAGS = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']);
const ATTRS = new Set([
  'viewbox', 'd', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'fill-rule', 'clip-rule', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'width', 'height',
  'points', 'transform', 'opacity', 'fill-opacity', 'stroke-opacity',
]);
const VALUE_OK = /^[A-Za-z0-9\s.,#%()+\-:]*$/;
export const MAX_SVG_CHARS = 2400;

const CANON = { viewbox: 'viewBox' };

export function sanitizeSvg(input) {
  const src = String(input || '').trim();
  if (!src || src.length > MAX_SVG_CHARS) return null;
  if (!/^<svg[\s>]/i.test(src) || !/<\/svg>\s*$/i.test(src)) return null;
  // Comments, doctype, CDATA and processing instructions have no place here.
  if (/<!|<\?/.test(src)) return null;

  const tagRe = /<(\/?)([A-Za-z][\w:.-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
  const stack = [];
  let roots = 0;
  let out = '';
  let last = 0;
  let m;
  while ((m = tagRe.exec(src))) {
    // Text between tags is dropped, but it must not hide a stray "<".
    if (src.slice(last, m.index).includes('<')) return null;
    last = tagRe.lastIndex;
    const [, close, rawName, rawAttrs, selfClose] = m;
    const name = rawName.toLowerCase();
    if (!TAGS.has(name)) return null;
    if (close) {
      if (stack.pop() !== name) return null;
      out += `</${name}>`;
      continue;
    }
    let attrs = '';
    const attrRe = /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let a;
    let seen = 0;
    while ((a = attrRe.exec(rawAttrs))) {
      seen += 1;
      const key = a[1].toLowerCase();
      const val = (a[2] ?? a[3] ?? '').trim();
      if (key === 'xmlns') continue;
      if (/^on/.test(key) || key === 'style' || key === 'class' || key === 'id' || key.includes('href')) continue;
      if (!ATTRS.has(key)) continue;
      if (!VALUE_OK.test(val) || /url\s*\(|javascript|expression/i.test(val)) return null;
      attrs += ` ${CANON[key] || key}="${val}"`;
    }
    if (seen > 24) return null;
    if (name === 'svg') {
      if (stack.length || roots++) return null;
      attrs += ' xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"';
    }
    if (selfClose) {
      out += `<${name}${attrs}/>`;
    } else {
      stack.push(name);
      out += `<${name}${attrs}>`;
    }
  }
  if (src.slice(last).includes('<') || stack.length) return null;
  return out.startsWith('<svg') ? out : null;
}
