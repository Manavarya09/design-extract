// Reading values for the debt score: which declarations carry a colour, a
// spacing, a radius or a type choice, and whether each value is a token
// (var(), a Sass or Less variable) or a hardcoded literal.

import { parseColor } from '../check/color.js';

export const CATEGORIES = ['color', 'spacing', 'radius', 'type'];

const COLOR_PROP = /^(color|background(-color|-image)?|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|fill|stroke|caret-color|accent-color|text-decoration(-color)?|box-shadow|text-shadow|column-rule(-color)?|stop-color|flood-color|scrollbar-color|-webkit-text-fill-color)$/;
const SPACING_PROP = /^((padding|margin)(-(top|right|bottom|left|block|inline)(-(start|end))?)?|(row-|column-|grid-)?gap)$/;
const RADIUS_PROP = /^border(-(top|bottom|start|end)-(left|right|start|end))?-radius$/;
const FONT_SIZE_PROP = /^font-size$/;
const FONT_FAMILY_PROP = /^font-family$/;

const NAMED_SKIP = new Set(['transparent', 'currentcolor', 'inherit', 'initial', 'unset', 'revert', 'none']);

export const isTokenRef = (v) => /var\(\s*--[\w-]+/.test(v) || /(^|[\s,(])[$][\w-]+/.test(v) || /(^|[\s,(])@[a-zA-Z][\w-]*/.test(v);

const NAMED_COLOR_WORDS = ['white', 'black', 'red', 'green', 'blue', 'yellow', 'orange', 'purple', 'pink', 'gray', 'grey', 'silver', 'maroon', 'navy', 'teal', 'aqua', 'cyan', 'lime', 'fuchsia', 'magenta', 'olive', 'brown', 'gold', 'indigo', 'violet', 'crimson', 'coral', 'salmon', 'tomato', 'turquoise', 'lightgray', 'lightgrey', 'darkgray', 'darkgrey', 'whitesmoke', 'ivory', 'beige'];
const NAMED_RE = new RegExp(`(?<![\\w-])(${NAMED_COLOR_WORDS.join('|')})(?![\\w-])`, 'gi');

// Remove spans we must not read literals from: var()/calc()/url()/env() etc.
function maskFunctions(value) {
  let out = '';
  let i = 0;
  const re = /(var|calc|clamp|min|max|env|url|attr|theme|color-mix|image-set|linear-gradient|radial-gradient|conic-gradient|repeating-linear-gradient)\(/gi;
  while (i < value.length) {
    re.lastIndex = i;
    const m = re.exec(value);
    if (!m) { out += value.slice(i); break; }
    out += value.slice(i, m.index);
    let depth = 0;
    let j = m.index + m[0].length - 1;
    for (; j < value.length; j++) {
      if (value[j] === '(') depth++;
      else if (value[j] === ')') { depth--; if (depth === 0) break; }
    }
    const name = m[1].toLowerCase();
    // Gradients carry colours worth counting; keep their insides readable.
    if (/gradient$/.test(name)) out += ` ${value.slice(m.index + m[0].length, j)} `;
    else out += ' ';
    i = j + 1;
  }
  return out;
}

export function colorKey(parsed) {
  if (!parsed) return null;
  return parsed.alpha < 1 ? `${parsed.hex}/${Math.round(parsed.alpha * 100) / 100}` : parsed.hex;
}

/** Colour literals in a value: [{ raw, hex, alpha, key }] */
export function colorLiterals(value) {
  const out = [];
  const masked = maskFunctions(value);
  const seen = [];
  for (const m of masked.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\)/gi)) {
    const p = parseColor(m[0]);
    if (p) seen.push([m.index, m.index + m[0].length]);
    // rgba(255,255,255,0) is "transparent" spelled out: not a colour choice.
    if (p && p.alpha > 0) out.push({ raw: m[0], hex: p.hex, alpha: p.alpha, key: colorKey(p) });
  }
  for (const m of masked.matchAll(NAMED_RE)) {
    if (NAMED_SKIP.has(m[0].toLowerCase())) continue;
    if (seen.some(([a, b]) => m.index >= a && m.index < b)) continue;
    const p = parseColor(m[0]);
    if (p) out.push({ raw: m[0], hex: p.hex, alpha: p.alpha, key: colorKey(p) });
  }
  return out;
}

const UNIT_PX = { px: 1, rem: 16, em: 16, pt: 4 / 3 };

/** Length literals in px: [{ raw, px }]. Zero, percentages, auto and calc() are left out. */
export function lengthLiterals(value, { max = Infinity } = {}) {
  const out = [];
  const masked = maskFunctions(value);
  for (const m of masked.matchAll(/(?<![\w.#-])(-?\d*\.?\d+)(px|rem|em|pt)\b/gi)) {
    const px = Math.abs(parseFloat(m[1])) * UNIT_PX[m[2].toLowerCase()];
    if (!(px > 0) || px >= max) continue;
    out.push({ raw: m[0], px: Math.round(px * 100) / 100 });
  }
  return out;
}

export function primaryFamily(value) {
  const first = String(value).split(',')[0].trim().replace(/^["']|["']$/g, '').trim();
  return first;
}

const GENERIC_FAMILY = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', '-apple-system', 'blinkmacsystemfont', 'inherit', 'initial', 'unset', 'revert']);

/**
 * What one declaration contributes. Returns [{ category, token: bool, key, value, px? }]
 * (empty when the property is not a design value).
 */
export function readDeclaration(prop, value) {
  const v = String(value).slice(0, 2000).trim(); // bounded: the regexes below are not run on more
  const out = [];
  const tokenOnly = isTokenRef(v);
  const varOnly = /var\(/i.test(v) || tokenOnly;

  if (COLOR_PROP.test(prop)) {
    const lits = colorLiterals(v);
    for (const l of lits) out.push({ category: 'color', token: false, key: l.key, value: l.key, hex: l.hex, alpha: l.alpha });
    // var() in a colour property: count it once per var, unless the property is a
    // shorthand whose var() could be a width (border: var(--w) solid red).
    const vars = [...v.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
    const sass = [...v.matchAll(/(?<![\w-])[$@][a-zA-Z][\w-]*/g)].map((m) => m[0]);
    for (const name of [...vars, ...sass]) out.push({ category: 'color', token: true, key: name, value: name });
    return out;
  }
  if (SPACING_PROP.test(prop)) {
    const lits = lengthLiterals(v);
    for (const l of lits) out.push({ category: 'spacing', token: false, key: String(l.px), value: l.raw, px: l.px });
    if (varOnly) out.push({ category: 'spacing', token: true, key: v, value: v });
    return out;
  }
  if (RADIUS_PROP.test(prop)) {
    const lits = lengthLiterals(v, { max: 999 });
    for (const l of lits) out.push({ category: 'radius', token: false, key: String(l.px), value: l.raw, px: l.px });
    if (varOnly) out.push({ category: 'radius', token: true, key: v, value: v });
    return out;
  }
  if (FONT_SIZE_PROP.test(prop)) {
    if (varOnly) { out.push({ category: 'type', sub: 'size', token: true, key: v, value: v }); return out; }
    for (const l of lengthLiterals(v)) out.push({ category: 'type', sub: 'size', token: false, key: String(l.px), value: l.raw, px: l.px });
    return out;
  }
  if (FONT_FAMILY_PROP.test(prop)) {
    if (varOnly) { out.push({ category: 'type', sub: 'family', token: true, key: v, value: v }); return out; }
    const fam = primaryFamily(v);
    if (fam && !GENERIC_FAMILY.has(fam.toLowerCase())) out.push({ category: 'type', sub: 'family', token: false, key: fam.toLowerCase(), value: fam });
    return out;
  }
  return out;
}

/** var(--x) names referenced in a value. */
export function varRefs(value) {
  return [...String(value).matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
}
