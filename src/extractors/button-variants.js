// Button anatomy: variants by role, a size ladder, and hover behaviour.
//
// components.js groups buttons by background colour and calls the biggest
// group "primary". Here each button gets a role from how it is painted
// (solid brand fill, outline, ghost, destructive, neutral solid), variants are
// merged across identical fingerprints, sizes are laddered from measured
// height, and hover patterns from the state probe are attached by matching the
// probed control's background. Pure.

import { parseColor, rgbToHex, rgbToHsl, colorDistance } from '../utils.js';

const px = (v) => Math.round(parseFloat(v) || 0);
const isButton = (el) => el.tag === 'button' || el.role === 'button' || (el.tag === 'a' && /\b(btn|button|cta)\b/i.test(el.classList || '')) || (el.tag === 'input' && /submit|button/.test(el.classList || ''));

function paint(el) {
  const bg = parseColor(el.backgroundColor);
  const solid = !!bg && bg.a > 0.05;
  const bw = px(el.borderWidth);
  const bc = parseColor(el.borderColor);
  const border = bw > 0 && !!bc && bc.a > 0.05;
  return { bg: solid ? bg : null, border: border ? bc : null, text: parseColor(el.color) };
}

function roleOf(p, primary) {
  if (p.bg) {
    const { s, l } = rgbToHsl(p.bg);
    const hue = rgbToHsl(p.bg).h;
    if (primary && colorDistance(p.bg, primary) < 15) return 'primary';
    if (s > 55 && l > 25 && l < 60 && (hue < 15 || hue > 345)) return 'destructive';
    if (s < 12) return l < 20 || l > 90 ? 'neutral-solid' : 'secondary';
    return 'accent-solid';
  }
  return p.border ? 'outline' : 'ghost';
}

export function extractButtonVariants(computedStyles = [], { primaryHex, states } = {}) {
  const primary = primaryHex ? parseColor(primaryHex) : null;
  const groups = new Map();
  for (const el of computedStyles) {
    if (!isButton(el) || el.width < 24 || el.height < 16 || el.width > 700 || el.height > 120) continue;
    const p = paint(el);
    const key = [p.bg ? rgbToHex(p.bg) : '-', p.border ? rgbToHex(p.border) : '-', p.text ? rgbToHex(p.text) : '-', px(el.borderRadius)].join('|');
    const g = groups.get(key) || { els: [], p };
    g.els.push(el);
    groups.set(key, g);
  }

  const probed = (states?.controls || []).filter((c) => c.kind === 'button');
  const variants = [...groups.values()].sort((a, b) => b.els.length - a.els.length).slice(0, 8).map(({ els, p }) => {
    const heights = els.map((e) => e.height).sort((a, b) => a - b);
    const bgHex = p.bg ? rgbToHex(p.bg) : null;
    const probe = probed.find((c) => (c.base.background || null) === bgHex && (!p.text || c.base.color === rgbToHex(p.text)));
    return {
      role: roleOf(p, primary),
      count: els.length,
      background: bgHex,
      color: p.text ? rgbToHex(p.text) : null,
      border: p.border ? { color: rgbToHex(p.border), width: px(els[0].borderWidth) } : null,
      radius: px(els[0].borderRadius),
      height: heights[Math.floor(heights.length / 2)],
      paddingX: px(els[0].paddingLeft),
      fontSize: px(els[0].fontSize),
      fontWeight: String(els[0].fontWeight),
      ...(probe ? { hover: probe.hover ? { patterns: probe.hover.patterns, background: probe.hover.background, color: probe.hover.color } : null, focus: probe.focus || null } : {}),
    };
  });

  // Size ladder from measured heights (merge heights within 4px).
  const hs = [...new Set(variants.length ? computedStyles.filter(isButton).map((e) => Math.round(e.height)).filter((h) => h >= 16 && h <= 120) : [])].sort((a, b) => a - b);
  const ladder = [];
  for (const h of hs) {
    if (!ladder.length || h - ladder[ladder.length - 1] > 4) ladder.push(h);
  }
  const names = ladder.length <= 2 ? ['sm', 'lg'] : ladder.length === 3 ? ['sm', 'md', 'lg'] : ['xs', 'sm', 'md', 'lg', 'xl'];
  const sizes = ladder.slice(0, 5).map((h, i) => ({ name: names[i] || `s${i + 1}`, height: h }));

  const roles = variants.reduce((m, v) => { m[v.role] = (m[v.role] || 0) + v.count; return m; }, {});
  // Pill, rounded or square: the radius of the most common variant against its height.
  const lead = variants[0];
  const shape = !lead ? null : lead.radius >= lead.height / 2 ? 'pill' : lead.radius === 0 ? 'square' : lead.radius <= 4 ? 'slightly-rounded' : 'rounded';

  return { count: variants.reduce((s, v) => s + v.count, 0), variants, roles, sizes, shape };
}
