// Computed styles read from the source page -> validated declarations.
//
// The page is third-party content. Nothing from it reaches the model or the
// kit except through this file: colours become hex, lengths become px within a
// range, fonts become one of the kit's font variables, and anything else is
// dropped by sanitizeDecl. Text content is kept apart (see cleanTexts) and is
// only ever used by the local render, never sent to the model.

import { sanitizeDecl, cssColorToHex } from './decl.js';

/** The computed properties the capture reads, in the order they are used. */
export const RAW_PROPS = [
  'display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'gap', 'padding-top', 'padding-right',
  'padding-bottom', 'padding-left', 'background-color', 'color', 'border-top-width', 'border-top-style', 'border-top-color',
  'border-top-left-radius', 'box-shadow', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing',
  'text-align', 'text-transform', 'text-decoration-line', 'width', 'height', 'margin-bottom', 'opacity', 'grid-template-columns',
  'white-space',
];

const px = (v) => {
  const m = /^(-?[\d.]+)px$/.exec(String(v ?? '').trim());
  return m ? Math.round(parseFloat(m[1]) * 100) / 100 : null;
};
const pxs = (n) => (n == null ? null : `${n}px`);

// 'rgba(0, 0, 0, 0.1) 0px 1px 2px 0px, rgb(...) inset 0px 0px 0px 1px' -> 'x y blur spread color' layers.
export function shadowFromComputed(raw) {
  const s = String(raw ?? '').trim();
  if (!s || s === 'none') return null;
  const layers = s.split(/,(?![^(]*\))/).map((l) => l.trim());
  const out = [];
  for (const layer of layers.slice(0, 4)) {
    const m = /^(rgba?\([^)]*\))\s+(inset\s+)?(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?(?:\s+(-?[\d.]+)px)?(\s+inset)?$/.exec(layer);
    if (!m) return null;
    const c = cssColorToHex(m[1]);
    if (!c || c === 'transparent') continue;
    const dims = [m[3], m[4], m[5] ?? '0', m[6] ?? '0'].map((n) => `${Math.round(parseFloat(n) * 10) / 10}px`);
    out.push(`${m[2] || m[7] ? 'inset ' : ''}${dims.join(' ')} ${c}`);
  }
  return out.length ? out.join(', ') : null;
}

// The first family in a font-family list, to one of the kit's font variables.
export function fontVar(family, tokens = {}) {
  const first = String(family ?? '').split(',')[0].replace(/["']/g, '').trim().toLowerCase();
  if (!first) return null;
  if (tokens.fontHeading && first === String(tokens.fontHeading).toLowerCase()) return 'var(--font-heading)';
  if (/mono|courier|consolas|menlo/.test(first)) return 'var(--font-mono)';
  return 'var(--font-body)';
}

/**
 * Declarations for one element's computed style.
 * kind drives a few shape decisions: controls (button, input, badge) get a
 * fixed height and horizontal padding, blocks keep their four paddings.
 */
export function styleToDecl(raw, { kind = 'block', tokens = {}, keepWidth = false } = {}) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const d = {};
  const set = (k, v) => { if (v != null && v !== '') d[k] = v; };

  const display = r.display;
  if (display === 'flex' || display === 'inline-flex' || display === 'grid') set('display', display);
  else if (display === 'inline-block' || display === 'inline') set('display', 'inline-block');
  if (display === 'flex' || display === 'inline-flex') {
    if (r['flex-direction'] === 'column') set('flex-direction', 'column');
    if (r['flex-wrap'] === 'wrap') set('flex-wrap', 'wrap');
    if (r['align-items'] && r['align-items'] !== 'normal') set('align-items', r['align-items']);
    if (r['justify-content'] && r['justify-content'] !== 'normal') set('justify-content', r['justify-content']);
  }
  const gap = px(String(r.gap ?? '').split(' ')[0]);
  if (gap) set('gap', pxs(gap));
  if (display === 'grid' && r['grid-template-columns']) {
    const cols = String(r['grid-template-columns']).trim().split(/\s+/).filter((c) => /px$/.test(c)).length;
    if (cols >= 1 && cols <= 6) set('grid-template-columns', `repeat(${cols}, minmax(0, 1fr))`);
  }

  const pad = ['top', 'right', 'bottom', 'left'].map((s) => px(r[`padding-${s}`]) ?? 0);
  if (kind === 'control') {
    set('padding', `0 ${pad[3]}px`);
    set('display', display === 'block' ? 'inline-flex' : (d.display || 'inline-flex'));
    set('align-items', 'center');
    set('justify-content', 'center');
    const h = px(r.height);
    if (h) set('height', pxs(Math.round(h)));
  } else if (kind === 'field') {
    set('padding', pad.every((p) => p === pad[0]) ? `${pad[0]}px` : `${pad[0]}px ${pad[1]}px ${pad[2]}px ${pad[3]}px`);
    const h = px(r.height);
    if (h) set('height', pxs(Math.round(h)));
    const w = px(r.width);
    if (w) set('width', pxs(Math.round(w)));
  } else if (pad.some((p) => p > 0)) {
    set('padding', `${pad[0]}px ${pad[1]}px ${pad[2]}px ${pad[3]}px`);
  }
  if (keepWidth) {
    const w = px(r.width);
    if (w) set('width', pxs(Math.round(w)));
  }

  const bg = cssColorToHex(r['background-color']);
  if (bg) set('background-color', bg);
  const color = cssColorToHex(r.color);
  if (color && color !== 'transparent') set('color', color);

  const bw = px(r['border-top-width']);
  if (bw && r['border-top-style'] && r['border-top-style'] !== 'none') {
    set('border-width', pxs(bw));
    set('border-style', r['border-top-style']);
    const bc = cssColorToHex(r['border-top-color']);
    if (bc) set('border-color', bc);
  }
  const radius = px(r['border-top-left-radius']);
  if (radius) set('border-radius', pxs(Math.min(radius, 999)));
  set('box-shadow', shadowFromComputed(r['box-shadow']));

  set('font-family', fontVar(r['font-family'], tokens));
  const fs = px(r['font-size']);
  if (fs) set('font-size', pxs(fs));
  if (/^[1-9]00$/.test(String(r['font-weight']))) set('font-weight', String(r['font-weight']));
  const lh = px(r['line-height']);
  if (lh) set('line-height', pxs(lh));
  else if (r['line-height'] === 'normal') set('line-height', 'normal');
  const ls = px(r['letter-spacing']);
  if (ls) set('letter-spacing', pxs(ls));
  if (kind === 'block' && (r['text-align'] === 'center' || r['text-align'] === 'right')) set('text-align', r['text-align']);
  if (r['text-transform'] && r['text-transform'] !== 'none') set('text-transform', r['text-transform']);
  if (r['text-decoration-line'] === 'underline') set('text-decoration-line', 'underline');
  const mb = px(r['margin-bottom']);
  if (mb) set('margin-bottom', pxs(mb));
  if (r['white-space'] === 'nowrap') set('white-space', 'nowrap');
  if (kind === 'control') set('cursor', 'pointer');

  return sanitizeDecl(d).decl;
}

// getComputedStyle readings of a state (see src/deep/component-states.js) as
// the declarations that differ from the default.
const STATE_PROPS = {
  color: 'color', backgroundColor: 'background-color', borderColor: 'border-color', boxShadow: 'box-shadow',
  outlineStyle: 'outline-style', outlineWidth: 'outline-width', outlineColor: 'outline-color', outlineOffset: 'outline-offset',
  textDecorationLine: 'text-decoration-line', opacity: 'opacity', transform: 'transform',
};

export function stateToDecl(changes) {
  const d = {};
  for (const [k, ch] of Object.entries(changes || {})) {
    const prop = STATE_PROPS[k];
    if (!prop || !ch) continue;
    const to = ch.to;
    if (prop.endsWith('color')) { const c = cssColorToHex(to); if (c) d[prop] = c; }
    else if (prop === 'box-shadow') { const s = shadowFromComputed(to); d[prop] = s || 'none'; }
    else if (prop === 'opacity') d[prop] = String(to);
    else if (/outline-(width|offset)/.test(prop)) { const n = px(to); if (n != null) d[prop] = pxs(n); }
    else if (prop === 'transform') { if (to === 'none') d[prop] = 'none'; }
    else d[prop] = String(to);
  }
  return sanitizeDecl(d).decl;
}

/** Text from the page, as short plain strings. Used by the local render only. */
export function cleanTexts(input) {
  const clip = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const out = {};
  if (!input || typeof input !== 'object') return out;
  for (const [k, v] of Object.entries(input).slice(0, 12)) {
    if (typeof v === 'string') { const s = clip(v, 90); if (s) out[k] = s; }
    else if (Array.isArray(v)) {
      const list = v.map((x) => (typeof x === 'string' ? clip(x, 30) : { title: clip(x?.title, 40), text: clip(x?.text, 90) })).slice(0, 5);
      if (list.length) out[k] = list;
    }
  }
  return out;
}
