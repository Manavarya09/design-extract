// Edits to a sanitised svg tree: one-colour versions, a tight viewBox, and the
// logo placed on a coloured background. All of them return new markup and leave
// the input tree alone.

import { serializeXml, walk } from './svg-parse.js';
import { bboxOf, collectShapes, flattenShapes } from './svg-path.js';

const clone = (node) => (node.text !== undefined ? { ...node } : {
  tag: node.tag, attrs: { ...node.attrs }, children: (node.children || []).map(clone),
});

const PAINT_ATTRS = ['fill', 'stroke', 'stop-color', 'flood-color'];

function recolorDecls(style, color) {
  return String(style || '').split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
    const i = d.indexOf(':');
    const prop = d.slice(0, i).trim().toLowerCase();
    if (PAINT_ATTRS.includes(prop)) {
      const v = d.slice(i + 1).trim();
      return `${prop}:${/^none$/i.test(v) ? 'none' : color}`;
    }
    return d;
  }).join(';');
}

function recolorCss(css, color) {
  return String(css).replace(/\b(fill|stroke|stop-color|flood-color)\s*:\s*([^;}]+)/gi, (m, prop, v) => (/^\s*none\s*$/i.test(v) ? m : `${prop}:${color}`));
}

/**
 * Every painted fill and stroke becomes `color`; `none` stays `none`. Gradients
 * collapse to the colour (their stops are recoloured), masks and clips are kept.
 * Elements that inherit their paint (no fill attribute at all) get the colour
 * from a `fill` on the root, which is also how a one-colour logo is expected to behave.
 */
export function monoSvg(root, color) {
  const tree = clone(root);
  for (const el of walk(tree)) {
    const tag = String(el.tag).toLowerCase();
    for (const a of PAINT_ATTRS) {
      if (a in el.attrs) {
        const v = el.attrs[a];
        el.attrs[a] = /^none$/i.test(v) ? 'none' : color;
      }
    }
    if (el.attrs.style) el.attrs.style = recolorDecls(el.attrs.style, color);
    if (tag === 'style') for (const c of el.children) if (c.text !== undefined) c.text = recolorCss(c.text, color);
    // Opacity layers would turn a flat mark into tints; keep shape, drop translucency.
    if (tag === 'stop') delete el.attrs['stop-opacity'];
  }
  // Paint inherited from the root: anything unspecified falls back to the colour.
  if (!('fill' in tree.attrs)) tree.attrs.fill = color;
  else if (!/^none$/i.test(tree.attrs.fill)) tree.attrs.fill = color;
  if ('stroke' in tree.attrs && !/^none$/i.test(tree.attrs.stroke)) tree.attrs.stroke = color;
  return serializeXml(tree);
}

/** The viewBox [x, y, w, h] declared (or implied by width/height), or null. */
export function viewBoxOf(root) {
  const parts = String(root.attrs?.viewBox || '').trim().split(/[\s,]+/).map(Number);
  if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) return parts;
  const w = parseFloat(root.attrs?.width);
  const h = parseFloat(root.attrs?.height);
  return w > 0 && h > 0 ? [0, 0, w, h] : null;
}

/** Box of the painted geometry in the svg's own units, strokes included. */
export function contentBox(root) {
  const shapes = collectShapes(root);
  if (!shapes.length) return null;
  const box = bboxOf(flattenShapes(shapes));
  if (!box) return null;
  let pad = 0;
  for (const s of shapes) {
    if (s.stroke && s.stroke !== 'none') {
      const scale = Math.sqrt(Math.abs(s.matrix[0] * s.matrix[3] - s.matrix[1] * s.matrix[2])) || 1;
      pad = Math.max(pad, ((s.strokeWidth || 1) * scale) / 2 * (s.linejoin === 'miter' ? 1.4 : 1));
    }
  }
  return { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 };
}

/**
 * The same svg with a viewBox that fits its drawing (plus `margin` as a share
 * of the longer side), and width and height removed so it scales. Returns
 * { svg, box, viewBox } or null when there is nothing to measure.
 */
export function fitViewBox(root, { margin = 0 } = {}) {
  const box = contentBox(root);
  if (!box || box.w <= 0 || box.h <= 0) return null;
  const m = Math.max(box.w, box.h) * margin;
  const vb = [box.x - m, box.y - m, box.w + 2 * m, box.h + 2 * m].map((v) => Number(v.toFixed(3)));
  const tree = clone(root);
  tree.attrs.viewBox = vb.join(' ');
  delete tree.attrs.width;
  delete tree.attrs.height;
  delete tree.attrs.x;
  delete tree.attrs.y;
  return { svg: serializeXml(tree), box, viewBox: vb };
}

/**
 * Logo on a coloured plate. The plate is `padding` units larger than the logo
 * on every side (the clear space) and the logo keeps its own viewBox as a nested svg.
 */
export function onBackgroundSvg(logoSvgMarkup, logoViewBox, { color, padding, radius = 0 }) {
  const [x, y, w, h] = logoViewBox;
  const W = w + padding * 2;
  const H = h + padding * 2;
  const inner = logoSvgMarkup
    .replace(/<svg\b([^>]*)>/, (m, attrs) => {
      const clean = attrs.replace(/\s(width|height|x|y|viewBox)="[^"]*"/g, '');
      return `<svg${clean} x="${padding}" y="${padding}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">`;
    });
  const r = radius ? ` rx="${radius}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Number(W.toFixed(3))} ${Number(H.toFixed(3))}"><rect width="100%" height="100%"${r} fill="${color}"/>${inner.replace(/^<\?xml[^>]*>/, '')}</svg>`;
}
