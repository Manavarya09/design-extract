// Find design-value literals in source: colours, font sizes, spacing, radii,
// font families and durations. A regex plus a small tolerant tokenizer, no
// AST, so it reads CSS, SCSS, Less, HTML, Vue, Svelte, JSX and TSX alike
// (CSS declarations, style objects, styled-components templates, and Tailwind
// arbitrary values such as `bg-[#7c3aed]`).
//
// It only reports what it can read with confidence. var(), calc(), url(),
// transparent, currentColor, inherit and custom-property definitions are
// skipped, and `designlang-ignore-*` comments are honoured.

import { parseColor, isNamedColor } from './color.js';

export const CATEGORIES = ['color', 'font-size', 'spacing', 'radius', 'font-family', 'duration'];

const COLOR_PROP = /^(color|background(-color|-image)?|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|fill|stroke|caret-color|accent-color|text-decoration(-color)?|box-shadow|text-shadow|column-rule(-color)?|stop-color|flood-color|scrollbar-color|-webkit-text-fill-color|-webkit-tap-highlight-color)$/;
const SPACING_PROP = /^((padding|margin)(-(top|right|bottom|left|block|inline)(-(start|end))?)?|(row-|column-|grid-)?gap|grid-(row|column)-gap)$/;
const RADIUS_PROP = /^border(-(top|bottom|start|end)-(left|right|start|end))?-radius$/;
const DURATION_PROP = /^(transition|transition-duration|animation|animation-duration)$/;

const GENERIC_FAMILY = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif',
  'ui-monospace', 'ui-rounded', '-apple-system', 'blinkmacsystemfont', 'inherit', 'initial', 'unset', 'revert', 'math', 'emoji',
]);

const MASK_FNS = ['url', 'var', 'calc', 'clamp', 'min', 'max', 'env', 'attr', 'theme', 'color-mix', 'image-set'];

const blank = (s) => s.replace(/[^\n]/g, ' ');

// Replace comments and the insides of functions we must not read with spaces,
// keeping every offset and newline where it was.
function maskText(text) {
  let out = text.replace(/\/\*[\s\S]*?\*\//g, blank);
  out = out.replace(/(^|[\s;{},])\/\/[^\n]*/g, (m, lead) => lead + blank(m.slice(lead.length)));
  out = out.replace(/<!--[\s\S]*?-->/g, blank);
  out = out.replace(/data:[a-z/+.-]+;[^"')\s]*/gi, blank);
  const fnRe = new RegExp(`(?<![\\w-])(${MASK_FNS.join('|')})\\(`, 'gi');
  let m;
  while ((m = fnRe.exec(out))) {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < out.length && depth > 0; i++) {
      if (out[i] === '(') depth++;
      else if (out[i] === ')') depth--;
    }
    out = out.slice(0, m.index) + blank(out.slice(m.index, i)) + out.slice(i);
    fnRe.lastIndex = i;
  }
  return out;
}

export function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}

export function lineCol(starts, offset) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return { line: lo + 1, column: offset - starts[lo] + 1 };
}

// `designlang-ignore-next-line [categories]`, `-line`, and `-file` (first 10 lines).
function ignoreMap(text, starts) {
  const lines = new Map();
  let file = null;
  const re = /designlang-ignore-(next-line|line|file)((?:[ \t,]+(?:color|font-size|spacing|radius|font-family|duration|contrast))*)/g;
  let m;
  while ((m = re.exec(text))) {
    const cats = m[2].trim() ? new Set(m[2].split(/[ \t,]+/).filter(Boolean)) : 'all';
    const { line } = lineCol(starts, m.index);
    if (m[1] === 'file') { if (line <= 10) file = cats; continue; }
    lines.set(m[1] === 'line' ? line : line + 1, cats);
  }
  return { lines, file };
}

export function isIgnored(ign, line, category) {
  const hit = (set) => set === 'all' || (set && set.has(category));
  return hit(ign.file) || hit(ign.lines.get(line));
}

// Innermost `{ ... }` blocks, to pair a foreground and a background colour.
function blocks(masked) {
  const out = [];
  const stack = [];
  for (let i = 0; i < masked.length; i++) {
    if (masked[i] === '{') stack.push(i);
    else if (masked[i] === '}' && stack.length) out.push({ start: stack.pop(), end: i });
  }
  return out;
}

function blockIdAt(list, offset) {
  let best = -1;
  let bestSize = Infinity;
  list.forEach((b, i) => {
    if (offset > b.start && offset < b.end && b.end - b.start < bestSize) { best = i; bestSize = b.end - b.start; }
  });
  return best;
}

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// Read one declaration value starting at `from`. Returns { start, end, quoted }.
function readValue(masked, from) {
  let i = from;
  while (i < masked.length && /[ \t]/.test(masked[i])) i++;
  const first = masked[i];
  if (first === '"' || first === "'" || first === '`') {
    let j = i + 1;
    while (j < masked.length && masked[j] !== first && masked[j] !== '\n') j++;
    // `'Inter', sans-serif` is a CSS list, not a JS string: a comma that is
    // not followed by another `key:` means the value goes on.
    const listContinues = /^\s*,(?!\s*[A-Za-z_$][\w$-]*\s*:)\s*[^\s,;}]/.test(masked.slice(j + 1, j + 80));
    if (!listContinues) return { start: i + 1, end: j, quoted: true };
  }
  const start = i;
  let depth = 0;
  for (; i < masked.length; i++) {
    const ch = masked[i];
    if (ch === '"' || ch === "'") {
      // A quoted family name inside the value: jump to its closing quote on
      // this line. With no closing quote it is the end of an attribute.
      const close = masked.indexOf(ch, i + 1);
      const eol = masked.indexOf('\n', i);
      if (close === -1 || (eol !== -1 && close > eol)) break;
      i = close;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      if (ch === ';' || ch === '}' || ch === '{') break;
      if (ch === '\n') {
        const prev = masked.slice(start, i).trimEnd().slice(-1);
        if (prev !== ',') break;
      }
      if (ch === ',' && /^,\s*[A-Za-z_$][\w$-]*\s*:/.test(masked.slice(i, i + 80))) break;
    }
  }
  let end = i;
  while (end > start && /\s/.test(masked[end - 1])) end--;
  return { start, end, quoted: false };
}

const HEX_RE = /(?<![\w&#])#[0-9a-fA-F]{3,8}(?![\w])/g;
const FN_COLOR_RE = /(?<![\w-])(?:rgba?|hsla?)\([^)]*\)/gi;
const WORD_RE = /(?<![\w#.-])[a-zA-Z]+(?![\w(-])/g;

function colorLiterals(value, offset, { named }) {
  const found = [];
  const push = (raw, index) => {
    const c = parseColor(raw);
    if (c) found.push({ raw, start: offset + index, end: offset + index + raw.length, hex: c.hex, alpha: c.alpha });
  };
  for (const m of value.matchAll(HEX_RE)) push(m[0], m.index);
  for (const m of value.matchAll(FN_COLOR_RE)) push(m[0], m.index);
  if (named) for (const m of value.matchAll(WORD_RE)) if (isNamedColor(m[0])) push(m[0], m.index);
  return found.sort((a, b) => a.start - b.start);
}

const LEN_RE = /(?<![\w.#-])(-?\d*\.?\d+)(px|rem)(?![\w%])/g;
const TIME_RE = /(?<![\w.#-])(\d*\.?\d+)(ms|s)(?![\w%])/g;

function lengthLiterals(value, offset) {
  const out = [];
  for (const m of value.matchAll(LEN_RE)) {
    const n = parseFloat(m[1]);
    if (!Number.isFinite(n)) continue;
    out.push({ raw: m[0], start: offset + m.index, end: offset + m.index + m[0].length, px: m[2] === 'rem' ? n * 16 : n, unit: m[2], negative: n < 0 });
  }
  return out;
}

function splitTopLevel(value) {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    else if (value[i] === ')') depth--;
    else if (value[i] === ',' && depth === 0) { parts.push([from, i]); from = i + 1; }
  }
  parts.push([from, value.length]);
  return parts;
}

function scanDeclarations(text, masked, { js }, out, blockList) {
  const declRe = /(?<![\w$-])(-?[A-Za-z][A-Za-z-]*)\s*:(?!:)\s*/g;
  let m;
  while ((m = declRe.exec(masked))) {
    const prop = kebab(m[1]);
    const isColor = COLOR_PROP.test(prop);
    const isSpacing = SPACING_PROP.test(prop);
    const isRadius = RADIUS_PROP.test(prop);
    const isSize = prop === 'font-size';
    const isFamily = prop === 'font-family';
    const isDuration = DURATION_PROP.test(prop);
    if (!(isColor || isSpacing || isRadius || isSize || isFamily || isDuration)) continue;

    const from = m.index + m[0].length;
    const val = readValue(masked, from);
    if (val.end <= val.start) continue;
    const value = masked.slice(val.start, val.end);
    const block = blockIdAt(blockList, val.start);
    const base = { prop, via: 'css', block };

    if (isColor) {
      const named = !/^(background-image)$/.test(prop);
      for (const c of colorLiterals(value, val.start, { named })) {
        out.push({ ...base, kind: 'color', category: 'color', ...c });
      }
    } else if (isSpacing || isRadius || isSize) {
      const category = isSize ? 'font-size' : isRadius ? 'radius' : 'spacing';
      const lits = lengthLiterals(value, val.start);
      for (const l of lits) out.push({ ...base, kind: 'length', category, ...l });
      if (js && !lits.length && /^-?\d+(\.\d+)?$/.test(value.trim()) && parseFloat(value) !== 0 && !val.quoted) {
        const px = parseFloat(value);
        out.push({ ...base, kind: 'length', category, raw: value.trim(), start: val.start, end: val.end, px, unit: 'px', negative: px < 0, unitless: true });
      }
    } else if (isFamily) {
      const [a, b] = splitTopLevel(value)[0];
      const rawFirst = value.slice(a, b);
      const trimmed = rawFirst.trim();
      if (!trimmed) continue; // was var(...) and got masked
      const family = trimmed.replace(/^["'`]|["'`]$/g, '').trim();
      if (!family || GENERIC_FAMILY.has(family.toLowerCase()) || /[(){}$]/.test(family)) continue;
      // Replace the whole list: the first family decides what renders.
      out.push({ ...base, kind: 'font-family', category: 'font-family', raw: value, family, start: val.start, end: val.end, quoted: val.quoted });
    } else if (isDuration) {
      for (const [a, b] of splitTopLevel(value)) {
        const seg = value.slice(a, b);
        for (const t of seg.matchAll(TIME_RE)) {
          const n = parseFloat(t[1]);
          if (!(n > 0)) continue;
          const at = val.start + a + t.index;
          out.push({ ...base, kind: 'duration', category: 'duration', raw: t[0], start: at, end: at + t[0].length, ms: t[2] === 's' ? n * 1000 : n });
          if (!/duration$/.test(prop)) break; // shorthand: the first time is the duration
        }
      }
    }
    declRe.lastIndex = Math.max(declRe.lastIndex, val.start);
  }
}

const TW_COLOR_UTIL = '(?:bg|text|border(?:-[trblxyse])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|accent|caret|shadow|divide|placeholder)';
const TW_RE = new RegExp(
  `(?<![\\w\\[-])((?:[a-z0-9_-]+:)*)(!?)(-?)(${TW_COLOR_UTIL}|p[trblxyse]?|m[trblxyse]?|gap(?:-[xy])?|space-[xy]|rounded(?:-(?:t|r|b|l|s|e|tl|tr|br|bl|ss|se|ee|es))?|duration)-\\[([^\\]\\s]+)\\]`,
  'g',
);

function scanTailwind(masked, out, blockList) {
  for (const m of masked.matchAll(TW_RE)) {
    const [whole, variants, important, neg, util, arb] = m;
    const classStart = m.index;
    const valueStart = m.index + whole.length - 1 - arb.length;
    const tw = { classStart, classEnd: m.index + whole.length, variants, important, util };
    const base = { via: 'tailwind', prop: util, tw, block: blockIdAt(blockList, classStart) };
    const value = arb.replace(/_/g, ' ');

    if (/^(p|m|gap|space)/.test(util)) {
      const l = lengthLiterals(value, valueStart).filter((x) => x.raw === value);
      if (l.length === 1) out.push({ ...base, kind: 'length', category: 'spacing', ...l[0], negative: !!neg || l[0].negative });
    } else if (util.startsWith('rounded')) {
      const l = lengthLiterals(value, valueStart).filter((x) => x.raw === value);
      if (l.length === 1) out.push({ ...base, kind: 'length', category: 'radius', ...l[0] });
    } else if (util === 'duration') {
      const t = /^(\d*\.?\d+)(ms|s)$/.exec(value);
      if (t && parseFloat(t[1]) > 0) {
        out.push({ ...base, kind: 'duration', category: 'duration', raw: value, start: valueStart, end: valueStart + arb.length, ms: t[2] === 's' ? parseFloat(t[1]) * 1000 : parseFloat(t[1]) });
      }
    } else {
      const size = util === 'text' ? lengthLiterals(value, valueStart).filter((x) => x.raw === value) : [];
      if (size.length === 1) {
        out.push({ ...base, kind: 'length', category: 'font-size', ...size[0] });
      } else {
        for (const c of colorLiterals(value, valueStart, { named: false })) {
          out.push({ ...base, kind: 'color', category: 'color', ...c });
        }
      }
    }
  }
}

// Languages: css (css, scss, sass, less), markup (html, vue, svelte, astro) and
// js (js, jsx, ts, tsx, mjs...). All three go through the same scanner; `js`
// only turns on unitless style numbers (React's `padding: 12`).
export function detectLang(path = '') {
  const ext = String(path).toLowerCase().split('.').pop();
  if (['css', 'scss', 'sass', 'less', 'styl', 'pcss'].includes(ext)) return 'css';
  if (['html', 'htm', 'vue', 'svelte', 'astro', 'mdx'].includes(ext)) return 'markup';
  return 'js';
}

export function scan(text, { lang = 'js' } = {}) {
  const src = String(text);
  const masked = maskText(src);
  const starts = lineIndex(src);
  const ign = ignoreMap(src, starts);
  const blockList = blocks(masked);
  const literals = [];

  // style="..." attributes: scan the attribute text as plain CSS, then blank it.
  let rest = masked;
  if (lang !== 'css') {
    for (const m of masked.matchAll(/(?<![\w-])style\s*=\s*(["'])(.*?)\1/gs)) {
      const attrStart = m.index + m[0].indexOf(m[2], m[0].indexOf(m[1]) + 1);
      const inner = ' '.repeat(attrStart) + m[2];
      scanDeclarations(src, inner, { js: false }, literals, [{ start: attrStart - 1, end: attrStart + m[2].length }]);
      rest = rest.slice(0, attrStart) + blank(m[2]) + rest.slice(attrStart + m[2].length);
    }
  }
  scanDeclarations(src, rest, { js: lang === 'js' || lang === 'markup' }, literals, blockList);
  scanTailwind(rest, literals, blockList);

  const seen = new Set();
  const unique = literals.filter((l) => {
    const k = `${l.category}:${l.start}:${l.end}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).sort((a, b) => a.start - b.start);
  for (const l of unique) Object.assign(l, lineCol(starts, l.start));
  return { literals: unique, ignore: ign, lineStarts: starts };
}
