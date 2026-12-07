// Reduce one page's computed styles to a small profile. A Deep Crawl keeps up
// to 200 of these in memory instead of 200 full extractions. Pure.

import { parseCssColor } from '../../../src/snapshot/normalize.js';

export const KINDS = ['button', 'input', 'card', 'nav', 'badge'];
const MAX_VARIANTS_PER_KIND = 30;
const MAX_ENTRIES = 60;

const px = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? Math.round(n * 2) / 2 : 0;
};

// Opaque-enough colour as #rrggbb, else null.
function hexOf(v) {
  const c = parseCssColor(typeof v === 'string' ? v : '');
  return c && c.a >= 0.1 ? c.hex : null;
}

function firstColor(v) {
  // borderColor can hold four values; take the first colour in it.
  const m = String(v || '').match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/i);
  return m ? hexOf(m[0]) : null;
}

export function kindOf(el) {
  const cls = String(el.classList || '');
  const tag = el.tag;
  if (tag === 'button' || el.role === 'button' || (tag === 'a' && /\bbtn\b|button/i.test(cls))) return 'button';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return 'input';
  }
  if (tag === 'nav' || el.role === 'navigation') return 'nav';
  if (/badge|chip|\bpill\b|\btag\b/i.test(cls) && px(el.height) <= 48) return 'badge';
  if (/card/i.test(cls)) return 'card';
  const shadow = el.boxShadow && el.boxShadow !== 'none';
  if (tag === 'div' && shadow && px(el.borderRadius) > 0 && hexOf(el.backgroundColor)) return 'card';
  return null;
}

/** The style of one element, as comparable primitives. */
export function styleOf(el) {
  return {
    bg: hexOf(el.backgroundColor),
    color: hexOf(el.color),
    border: px(el.borderWidth) > 0 ? { w: px(el.borderWidth), color: firstColor(el.borderColor) } : null,
    radius: px(el.borderRadius),
    pad: [px(el.paddingTop), px(el.paddingRight), px(el.paddingBottom), px(el.paddingLeft)],
    fontSize: px(el.fontSize),
    fontWeight: Math.round((parseFloat(el.fontWeight) || 400) / 100) * 100,
    shadow: !!(el.boxShadow && el.boxShadow !== 'none'),
  };
}

export function styleKey(s) {
  return [
    s.bg || '-', s.color || '-', s.border ? `${s.border.w}${s.border.color || ''}` : '0',
    s.radius, s.pad.join(','), s.fontSize, s.fontWeight, s.shadow ? 's' : '',
  ].join('|');
}

function bump(map, key, by = 1) {
  map.set(key, (map.get(key) || 0) + by);
}

function top(map, n = MAX_ENTRIES) {
  return Object.fromEntries([...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n));
}

/**
 * @param computedStyles design._raw.light.computedStyles
 * @returns {{ url, elements, colors, sizes, spacing, radii, variants }}
 *   colors   { '#rrggbb': count } over text, background and border paints
 *   sizes    { px: count } font sizes of elements that carry text
 *   spacing  { px: count } paddings, margins and gaps
 *   radii    { px: count }
 *   variants [{ kind, key, style, count }]
 */
export function profilePage(computedStyles, { url } = {}) {
  const colors = new Map();
  const sizes = new Map();
  const spacing = new Map();
  const radii = new Map();
  const variants = new Map();
  const fonts = new Map();
  const list = Array.isArray(computedStyles) ? computedStyles : [];

  for (const el of list) {
    if (!el) continue;
    const visible = px(el.width) > 0 && px(el.height) > 0;
    if (!visible) continue;
    const fg = hexOf(el.color);
    if (el.hasText && fg) bump(colors, fg);
    const bg = hexOf(el.backgroundColor);
    if (bg) bump(colors, bg);
    if (el.borderSides || px(el.borderWidth) > 0) {
      const bc = firstColor(el.borderColor);
      if (bc) bump(colors, bc);
    }
    if (el.hasText) {
      const s = px(el.fontSize);
      if (s > 0) bump(sizes, s);
      const fam = String(el.fontFamily || '').split(',')[0].replace(/["']/g, '').trim();
      if (fam) bump(fonts, fam.slice(0, 60));
    }
    for (const prop of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'gap']) {
      const v = px(el[prop]);
      if (v > 0 && v <= 160) bump(spacing, v);
    }
    const r = px(el.borderRadius);
    if (r > 0 && r < 500) bump(radii, r);

    const kind = kindOf(el);
    if (kind) {
      const style = styleOf(el);
      const key = styleKey(style);
      const id = `${kind}:${key}`;
      const cur = variants.get(id);
      if (cur) cur.count++;
      else variants.set(id, { kind, key, style, count: 1 });
    }
  }

  const perKind = new Map();
  const kept = [...variants.values()].sort((a, b) => b.count - a.count).filter((v) => {
    const n = perKind.get(v.kind) || 0;
    if (n >= MAX_VARIANTS_PER_KIND) return false;
    perKind.set(v.kind, n + 1);
    return true;
  });

  return {
    url: url || null,
    elements: list.length,
    colors: top(colors),
    sizes: top(sizes, 30),
    spacing: top(spacing, 40),
    radii: top(radii, 20),
    fonts: top(fonts, 8),
    variants: kept,
  };
}
