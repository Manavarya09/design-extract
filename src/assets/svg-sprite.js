// SVG sprites: build one from a list of icons, and pull a symbol out of a
// sprite file the page referenced with <use href="sprite.svg#id">.

import { escapeAttr, parseXml, serializeXml, walk } from './svg-parse.js';
import { sanitizeSvg } from './svg-sanitize.js';

/** A safe, readable file or symbol name: lower case, dashes, never empty. */
export function slugify(text, fallback = 'icon') {
  const s = String(text || '')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return s || fallback;
}

/** Unique names: the second "search" becomes "search-2". */
export function uniqueName(name, taken) {
  let n = name;
  let i = 2;
  while (taken.has(n)) n = `${name}-${i++}`;
  taken.add(n);
  return n;
}

// Rewrite ids (and what points at them) so icons in one sprite cannot collide.
function prefixIds(node, prefix) {
  const ids = new Set();
  for (const el of walk(node)) if (el.attrs?.id) ids.add(el.attrs.id);
  if (!ids.size) return node;
  const fix = (v) => String(v).replace(/url\(\s*#([^)\s]+)\s*\)/g, (m, id) => (ids.has(id) ? `url(#${prefix}${id})` : m));
  const walkFix = (n) => {
    if (n.text !== undefined) return n;
    const attrs = {};
    for (const [k, v] of Object.entries(n.attrs || {})) {
      if (k === 'id' && ids.has(v)) attrs[k] = prefix + v;
      else if ((k === 'xlink:href' || k === 'href') && String(v).startsWith('#') && ids.has(String(v).slice(1))) attrs[k] = `#${prefix}${String(v).slice(1)}`;
      else attrs[k] = fix(v);
    }
    const kids = (n.children || []).map((c) => (c.text !== undefined && /^style$/i.test(n.tag)
      ? { text: c.text.replace(/#([\w-]+)/g, (m, id) => (ids.has(id) ? `#${prefix}${id}` : m)) }
      : walkFix(c)));
    return { tag: n.tag, attrs, children: kids };
  };
  return walkFix(node);
}

/**
 * One sprite for many icons: `<symbol id="name" viewBox="...">` each, hidden,
 * ready to inline in a page and use with `<use href="#name"/>`.
 * icons: [{ name, svg }] (svg already sanitised). Returns { sprite, names }.
 */
export function buildSprite(icons) {
  const taken = new Set();
  const names = [];
  const symbols = [];
  icons.forEach((icon, i) => {
    const parsed = parseXml(icon.svg);
    if (!parsed) return;
    const name = uniqueName(slugify(icon.name, `icon-${i + 1}`), taken);
    names.push(name);
    const body = prefixIds(parsed, `${name}--`);
    const attrs = [`id="${escapeAttr(name)}"`];
    if (body.attrs.viewBox) attrs.push(`viewBox="${escapeAttr(body.attrs.viewBox)}"`);
    for (const a of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) {
      if (body.attrs[a] !== undefined) attrs.push(`${a}="${escapeAttr(body.attrs[a])}"`);
    }
    symbols.push(`<symbol ${attrs.join(' ')}>${(body.children || []).map((c) => serializeXml(c)).join('')}</symbol>`);
  });
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" style="display:none">${symbols.join('')}</svg>`;
  return { sprite, names };
}

/**
 * The icon for `id` in an svg sprite file, as a standalone sanitised svg, or
 * null. `host` carries the paint of the <svg> that used it (fill, stroke, ...).
 */
export function extractSymbol(spriteMarkup, id, host = {}) {
  const sprite = parseXml(spriteMarkup);
  if (!sprite) return null;
  let target = null;
  for (const el of walk(sprite)) if (el.attrs?.id === id) { target = el; break; }
  if (!target) return null;
  const isSymbol = String(target.tag).toLowerCase() === 'symbol';
  const attrs = { xmlns: 'http://www.w3.org/2000/svg' };
  const vb = target.attrs.viewBox || host.viewBox || sprite.attrs.viewBox;
  if (vb) attrs.viewBox = vb;
  for (const [k, v] of [['fill', host.fill], ['stroke', host.stroke], ['stroke-width', host.strokeWidth]]) {
    if (v !== undefined && v !== null && attrs[k] === undefined) attrs[k] = String(v);
  }
  // Definitions the symbol refers to (gradients, clips) live elsewhere in the sprite.
  const defs = [];
  for (const el of walk(sprite)) {
    if (el !== target && el.attrs?.id && /gradient|clippath|mask|pattern|filter/i.test(el.tag)) defs.push(el);
  }
  const children = isSymbol ? target.children : [target];
  const markup = serializeXml({ tag: 'svg', attrs, children: [...(defs.length ? [{ tag: 'defs', attrs: {}, children: defs }] : []), ...children] });
  const r = sanitizeSvg(markup);
  return r.ok ? r.svg : null;
}
