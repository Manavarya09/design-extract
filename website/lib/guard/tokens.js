// Token files rendered from the brand rules: CSS variables, a Tailwind v4
// @theme block, DTCG JSON and a compact JSON map. Templates over validated
// fields only (see rules.js), so the output is safe to hand to an agent.

import { varFor } from './rules.js';

export const TOKEN_FORMATS = ['css', 'tailwind', 'dtcg', 'json'];

const twName = (v) => v.replace(/^--(color-)?/, '');

function entries(rules) {
  const colors = rules.palette.map((c, i) => ({ name: varFor(c, i, 'color'), hex: c.hex, role: c.role }));
  const fonts = rules.typography.families.map((f, i) => ({ name: f.cssVar || `--font-${f.role || i + 1}`, family: f.family }));
  const scale = (arr, prefix, key, unit) => arr.map((e) => ({ name: e.cssVar || `--${prefix}-${e[key]}`, value: `${e[key]}${unit}` }));
  return {
    colors,
    fonts,
    sizes: scale(rules.typography.sizes, 'font-size', 'px', 'px'),
    spacing: scale(rules.spacing, 'space', 'px', 'px'),
    radii: scale(rules.radii, 'radius', 'px', 'px'),
    durations: scale(rules.durations, 'duration', 'ms', 'ms'),
  };
}

const fontStack = (f) => `"${f}", system-ui, sans-serif`;

export function renderTokens(rules, format = 'css') {
  const e = entries(rules);
  const host = rules.source?.host ? ` for ${rules.source.host}` : '';
  if (format === 'json') {
    const map = {};
    for (const c of e.colors) map[c.name] = c.hex;
    for (const f of e.fonts) map[f.name] = f.family;
    for (const k of ['sizes', 'spacing', 'radii', 'durations']) for (const x of e[k]) map[x.name] = x.value;
    return JSON.stringify(map);
  }
  if (format === 'dtcg') {
    const tree = { color: {}, font: {}, fontSize: {}, spacing: {}, radius: {}, duration: {} };
    const key = (n) => n.replace(/^--/, '');
    for (const c of e.colors) tree.color[key(c.name)] = { $value: c.hex, $type: 'color' };
    for (const f of e.fonts) tree.font[key(f.name)] = { $value: [f.family], $type: 'fontFamily' };
    for (const x of e.sizes) tree.fontSize[key(x.name)] = { $value: x.value, $type: 'dimension' };
    for (const x of e.spacing) tree.spacing[key(x.name)] = { $value: x.value, $type: 'dimension' };
    for (const x of e.radii) tree.radius[key(x.name)] = { $value: x.value, $type: 'dimension' };
    for (const x of e.durations) tree.duration[key(x.name)] = { $value: x.value, $type: 'duration' };
    return JSON.stringify({ $description: `Brand tokens${host}, from designlang Brand Guard`, ...tree }, null, 2);
  }
  if (format === 'tailwind') {
    const lines = ['@import "tailwindcss";', '', `/* Brand tokens${host}, from designlang Brand Guard. */`, '@theme {'];
    for (const c of e.colors) lines.push(`  --color-${twName(c.name)}: ${c.hex};`);
    for (const f of e.fonts) lines.push(`  --font-${twName(f.name).replace(/^font-/, '')}: ${fontStack(f.family)};`);
    for (const x of e.sizes) lines.push(`  --text-${twName(x.name).replace(/^font-size-/, '')}: ${x.value};`);
    for (const x of e.spacing) lines.push(`  --spacing-${twName(x.name).replace(/^space-/, '')}: ${x.value};`);
    for (const x of e.radii) lines.push(`  --radius-${twName(x.name).replace(/^radius-/, '')}: ${x.value};`);
    lines.push('}');
    return lines.join('\n');
  }
  const lines = [`/* Brand tokens${host}, from designlang Brand Guard. Use var(--name), never the literal. */`, ':root {'];
  for (const c of e.colors) lines.push(`  ${c.name}: ${c.hex};`);
  for (const f of e.fonts) lines.push(`  ${f.name}: ${fontStack(f.family)};`);
  for (const k of ['sizes', 'spacing', 'radii', 'durations']) for (const x of e[k]) lines.push(`  ${x.name}: ${x.value};`);
  lines.push('}');
  return lines.join('\n');
}

/** The variable an agent should reach for, by role, with sensible fallbacks. */
export function pick(rules, ...roles) {
  for (const r of roles) {
    const i = rules.palette.findIndex((c) => c.role === r);
    if (i >= 0) return { var: varFor(rules.palette[i], i), hex: rules.palette[i].hex };
  }
  return null;
}
