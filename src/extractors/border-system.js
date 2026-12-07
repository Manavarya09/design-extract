// Border and outline system.
//
// extractBorders() reports radii, a flat list of widths and a flat list of
// styles. A design system needs more: which widths pair with which colours,
// what the dividers (one-sided borders) look like, what a "boxed" component
// border is, which radii go with which element kinds, and the focus ring.
//
// Input: computed styles carrying `borderSides` / `outline` (see crawler.js)
// plus, optionally, the state probe summary for the focus ring. Pure.

import { parseColor, rgbToHex } from '../utils.js';

const px = (v) => Math.round(parseFloat(v) * 100) / 100;
const hexOf = (v) => {
  const p = parseColor(v);
  return p && p.a > 0 ? rgbToHex(p) : null;
};

function tally(map, key, extra) {
  const cur = map.get(key) || { count: 0, ...extra };
  cur.count++;
  map.set(key, cur);
}

function topN(map, n) {
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, n);
}

const KIND = (el) => {
  if (el.tag === 'button' || el.role === 'button') return 'button';
  if (['input', 'textarea', 'select'].includes(el.tag)) return 'input';
  if (/card|tile|panel/i.test(el.classList || '')) return 'card';
  if (el.tag === 'img' || el.tag === 'picture') return 'image';
  if (/badge|chip|tag|pill/i.test(el.classList || '')) return 'badge';
  return null;
};

export function extractBorderSystem(computedStyles = [], { states } = {}) {
  const boxed = new Map();    // width|style|color on all four sides
  const dividers = new Map(); // one or two sides only
  const widths = new Map();
  const radiusByKind = {};
  const outlines = new Map();
  let bordered = 0;

  for (const el of computedStyles) {
    const kind = KIND(el);
    if (kind && el.borderRadius && el.borderRadius !== '0px') {
      const r = px(String(el.borderRadius).split('/')[0].trim().split(/\s+/)[0]);
      if (r > 0) {
        radiusByKind[kind] = radiusByKind[kind] || new Map();
        tally(radiusByKind[kind], r, { value: r });
      }
    }

    const sides = el.borderSides;
    if (sides) {
      const parsed = Object.entries(sides).map(([k, [w, st, c]]) => ({ side: k, width: px(w), style: st, color: hexOf(c) }))
        .filter((s) => s.width > 0 && s.style !== 'none');
      if (parsed.length) {
        bordered++;
        for (const s of parsed) tally(widths, s.width, { value: s.width });
        const key = (s) => `${s.width}|${s.style}|${s.color}`;
        if (parsed.length === 4 && new Set(parsed.map(key)).size === 1) {
          const s = parsed[0];
          tally(boxed, key(s), { width: s.width, style: s.style, color: s.color });
        } else if (parsed.length <= 2 && new Set(parsed.map(key)).size === 1) {
          const s = parsed[0];
          const where = parsed.map((p) => p.side).sort().join('');
          tally(dividers, `${key(s)}|${where}`, {
            width: s.width, style: s.style, color: s.color,
            edge: where === 'b' ? 'bottom' : where === 't' ? 'top' : where === 'l' ? 'left' : where === 'r' ? 'right' : where,
          });
        }
      }
    }

    if (el.outline) {
      const [style, width, color, offset] = el.outline;
      tally(outlines, `${style}|${width}|${color}|${offset}`, { style, width: px(width), color: hexOf(color), offset: px(offset) });
    }
  }

  const boxedList = topN(boxed, 6);
  const dividerList = topN(dividers, 6);
  const widthList = [...widths.values()].sort((a, b) => a.value - b.value);
  const radiusKinds = Object.fromEntries(Object.entries(radiusByKind)
    .map(([kind, m]) => [kind, topN(m, 3).map((r) => ({ value: r.value, count: r.count }))]));

  // Default control border: the most common boxed border; hairline when 1px.
  const control = boxedList[0] || null;
  const hairline = widthList.find((w) => w.value > 0 && w.value <= 1) || null;
  const strokeColors = [...new Set([...boxedList, ...dividerList].map((b) => b.color).filter(Boolean))].slice(0, 6);

  return {
    bordered,
    widths: widthList.map((w) => ({ value: w.value, count: w.count })),
    hairline: hairline ? hairline.value : null,
    boxed: boxedList,
    dividers: dividerList,
    strokeColors,
    radiusByKind: radiusKinds,
    staticOutlines: topN(outlines, 4),
    focusRing: states?.focusRing || null,
    // 'ruled' sites separate with lines, 'boxed' sites wrap, 'borderless' use fills and shadows.
    style: bordered === 0 ? 'borderless'
      : dividerList.reduce((s, d) => s + d.count, 0) > boxedList.reduce((s, b) => s + b.count, 0) ? 'ruled' : 'boxed',
    ...(control ? { defaultControlBorder: { width: control.width, style: control.style, color: control.color } } : {}),
  };
}
