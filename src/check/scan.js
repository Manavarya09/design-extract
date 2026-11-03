// Find design-value literals in source: colours, font sizes, spacing, radii,
// font families and durations. A regex plus a small tolerant tokenizer, no
// AST, so it reads CSS, SCSS, Less, HTML, Vue, Svelte, JSX and TSX alike
// (CSS declarations, style objects, styled-components templates, and Tailwind
// arbitrary values such as `bg-[#7c3aed]`).
//
// It only reports what it can read with confidence. var(), calc(), url(),
// transparent, currentColor, inherit and custom-property definitions are
// skipped, and `designlang-ignore-*` comments are honoured.
//
// Cost is linear in the input and bounded by LIMITS: every pass is a single
// sweep or an indexOf walk, every regex quantifier is bounded, a declaration
// value is read for at most LIMITS.values characters, and the number of
// literals and style attributes per input is capped.

import { parseColor, isNamedColor } from './color.js';

export const CATEGORIES = ['color', 'font-size', 'spacing', 'radius', 'font-family', 'duration'];

// Hard limits, so a hostile or generated file cannot make a scan expensive.
export const LIMITS = { values: 2000, literals: 5000, styleAttrs: 500, attrChars: 4000 };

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

// Blank several [start, end) ranges in one pass, keeping newlines and offsets.
function blankRanges(text, ranges) {
  if (!ranges.length) return text;
  ranges.sort((x, y) => x[0] - y[0]);
  const parts = [];
  let at = 0;
  for (const [from, to] of ranges) {
    if (to <= at) continue;
    const start = Math.max(from, at);
    parts.push(text.slice(at, start), blank(text.slice(start, to)));
    at = to;
  }
  parts.push(text.slice(at));
  return parts.join('');
}

// `open ... close` spans found with indexOf, so an unterminated opener costs
// one pass to the end of the text, not one per opener.
function delimited(text, open, close) {
  const ranges = [];
  let i = text.indexOf(open);
  while (i !== -1) {
    const end = text.indexOf(close, i + open.length);
    if (end === -1) { ranges.push([i, text.length]); break; }
    ranges.push([i, end + close.length]);
    i = text.indexOf(open, end + close.length);
  }
  return ranges;
}

// Replace comments and the insides of functions we must not read with spaces,
// keeping every offset and newline where it was.
function maskText(text) {
  let out = blankRanges(text, delimited(text, '/*', '*/'));
  out = out.replace(/(^|[\s;{},])\/\/[^\n]*/g, (m, lead) => lead + blank(m.slice(lead.length)));
  out = blankRanges(out, delimited(out, '<!--', '-->'));
  out = out.replace(/data:[a-z/+.-]{1,60};[^"')\s]*/gi, blank);

  const ranges = [];
  const fnRe = new RegExp(`(?<![\\w-])(${MASK_FNS.join('|')})\\(`, 'gi');
  let m;
  while ((m = fnRe.exec(out))) {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < out.length && depth > 0; i++) {
      if (out[i] === '(') depth++;
      else if (out[i] === ')') depth--;
    }
    ranges.push([m.index, i]);
    fnRe.lastIndex = i;
  }
  return blankRanges(out, ranges);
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
  const re = /designlang-ignore-(next-line|line|file)((?:[ \t,]{1,8}(?:color|font-size|spacing|radius|font-family|duration|contrast)){0,7})/g;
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

// Innermost `{ ... }` block id for every offset, in one stack sweep. -1 outside.
function blockTable(masked) {
  const table = new Int32Array(masked.length).fill(-1);
  const stack = [];
  let next = 0;
  for (let i = 0; i < masked.length; i++) {
    const ch = masked.charCodeAt(i);
    if (ch === 123) stack.push(next++); // {
    else if (ch === 125 && stack.length) { stack.pop(); continue; } // }
    if (stack.length) table[i] = stack[stack.length - 1];
  }
  return table;
}

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

// Read one declaration value starting at `from`, never past `limit` or
// LIMITS.values characters. Returns { start, end, quoted }.
function readValue(masked, from, limit) {
  const stop = Math.min(limit, from + LIMITS.values);
  let i = from;
  while (i < stop && (masked[i] === ' ' || masked[i] === '\t')) i++;
  const first = masked[i];
  if (first === '"' || first === "'" || first === '`') {
    let j = i + 1;
    while (j < stop && masked[j] !== first && masked[j] !== '\n') j++;
    // `'Inter', sans-serif` is a CSS list, not a JS string: a comma that is
    // not followed by another `key:` means the value goes on.
    const listContinues = /^\s{0,8},(?!\s{0,8}[A-Za-z_$][\w$-]{0,40}\s{0,8}:)\s{0,8}[^\s,;}]/.test(masked.slice(j + 1, j + 80));
    if (!listContinues) return { start: i + 1, end: j, quoted: true };
  }
  const start = i;
  let depth = 0;
  let lastSolid = ''; // last non-space character, for multi-line lists
  for (; i < stop; i++) {
    const ch = masked[i];
    if (ch === '"' || ch === "'") {
      // A quoted family name inside the value: jump to its closing quote on
      // this line. With no closing quote it is the end of an attribute.
      let close = -1;
      for (let k = i + 1; k < stop && masked[k] !== '\n'; k++) if (masked[k] === ch) { close = k; break; }
      if (close === -1) break;
      i = close;
      lastSolid = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0) {
      if (ch === ';' || ch === '}' || ch === '{') break;
      if (ch === '\n' && lastSolid !== ',') break;
      if (ch === ',' && /^,\s{0,8}[A-Za-z_$][\w$-]{0,40}\s{0,8}:/.test(masked.slice(i, i + 80))) break;
    }
    if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') lastSolid = ch;
  }
  let end = i;
  while (end > start && /\s/.test(masked[end - 1])) end--;
  return { start, end, quoted: false };
}

const HEX_RE = /(?<![\w&#])#[0-9a-fA-F]{3,8}(?![\w])/g;
const FN_COLOR_RE = /(?<![\w-])(?:rgba?|hsla?)\([^)]{0,64}\)/gi;
const WORD_RE = /(?<![\w#.-])[a-zA-Z]{1,24}(?![\w(-])/g;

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

const LEN_RE = /(?<![\w.#-])(-?\d{0,6}\.?\d{1,6})(px|rem)(?![\w%])/g;
const TIME_RE = /(?<![\w.#-])(\d{0,6}\.?\d{1,6})(ms|s)(?![\w%])/g;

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

// Scan declarations in masked[from, to). `blockOf(offset)` gives the block id.
function scanDeclarations(masked, { js, from, to, blockOf }, out) {
  const declRe = /(?<![\w$-])(-?[A-Za-z][A-Za-z-]{0,60})\s{0,40}:(?!:)\s{0,40}/g;
  declRe.lastIndex = from;
  let m;
  while ((m = declRe.exec(masked)) && m.index < to && out.length < LIMITS.literals) {
    const prop = kebab(m[1]);
    const isColor = COLOR_PROP.test(prop);
    const isSpacing = SPACING_PROP.test(prop);
    const isRadius = RADIUS_PROP.test(prop);
    const isSize = prop === 'font-size';
    const isFamily = prop === 'font-family';
    const isDuration = DURATION_PROP.test(prop);
    if (!(isColor || isSpacing || isRadius || isSize || isFamily || isDuration)) continue;

    const val = readValue(masked, m.index + m[0].length, to);
    declRe.lastIndex = Math.max(declRe.lastIndex, val.end);
    if (val.end <= val.start) continue;
    const value = masked.slice(val.start, val.end);
    const base = { prop, via: 'css', block: blockOf(val.start) };

    if (isColor) {
      const named = prop !== 'background-image';
      for (const c of colorLiterals(value, val.start, { named })) {
        out.push({ ...base, kind: 'color', category: 'color', ...c });
      }
    } else if (isSpacing || isRadius || isSize) {
      const category = isSize ? 'font-size' : isRadius ? 'radius' : 'spacing';
      const lits = lengthLiterals(value, val.start);
      for (const l of lits) out.push({ ...base, kind: 'length', category, ...l });
      if (js && !lits.length && /^-?\d{1,6}(\.\d{1,6})?$/.test(value.trim()) && parseFloat(value) !== 0 && !val.quoted) {
        const px = parseFloat(value);
        out.push({ ...base, kind: 'length', category, raw: value.trim(), start: val.start, end: val.end, px, unit: 'px', negative: px < 0, unitless: true });
      }
    } else if (isFamily) {
      const [a, b] = splitTopLevel(value)[0];
      const trimmed = value.slice(a, b).trim();
      if (!trimmed) continue; // was var(...) and got masked
      const family = trimmed.replace(/^["'`]|["'`]$/g, '').trim();
      if (!family || family.length > 80 || GENERIC_FAMILY.has(family.toLowerCase()) || /[(){}$]/.test(family)) continue;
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
  }
}

const TW_COLOR_UTIL = '(?:bg|text|border(?:-[trblxyse])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|accent|caret|shadow|divide|placeholder)';
const TW_RE = new RegExp(
  `(?<![\\w\\[-])((?:[a-z0-9_-]{1,32}:){0,8})(!?)(-?)(${TW_COLOR_UTIL}|p[trblxyse]?|m[trblxyse]?|gap(?:-[xy])?|space-[xy]|rounded(?:-(?:t|r|b|l|s|e|tl|tr|br|bl|ss|se|ee|es))?|duration)-\\[([^\\]\\s]{1,64})\\]`,
  'g',
);

function scanTailwind(masked, blockOf, out) {
  for (const m of masked.matchAll(TW_RE)) {
    if (out.length >= LIMITS.literals) return;
    const [whole, variants, important, neg, util, arb] = m;
    const classStart = m.index;
    const valueStart = m.index + whole.length - 1 - arb.length;
    const tw = { classStart, classEnd: m.index + whole.length, variants, important, util };
    const base = { via: 'tailwind', prop: util, tw, block: blockOf(classStart) };
    const value = arb.replace(/_/g, ' ');

    if (/^(p|m|gap|space)/.test(util)) {
      const l = lengthLiterals(value, valueStart).filter((x) => x.raw === value);
      if (l.length === 1) out.push({ ...base, kind: 'length', category: 'spacing', ...l[0], negative: !!neg || l[0].negative });
    } else if (util.startsWith('rounded')) {
      const l = lengthLiterals(value, valueStart).filter((x) => x.raw === value);
      if (l.length === 1) out.push({ ...base, kind: 'length', category: 'radius', ...l[0] });
    } else if (util === 'duration') {
      const t = /^(\d{0,6}\.?\d{1,6})(ms|s)$/.exec(value);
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

// style="..." attribute value ranges: [start, end) of the text between the
// quotes. Found with a bounded opener regex and a bounded indexOf. Only the
// first LIMITS.styleAttrs are scanned, but all are blanked from the main pass
// so their quotes cannot confuse it.
function styleAttrRanges(masked) {
  const ranges = [];
  const open = /(?<![\w-])style\s{0,8}=\s{0,8}(["'])/g;
  let m;
  while ((m = open.exec(masked)) && ranges.length < LIMITS.styleAttrs * 40) {
    const start = m.index + m[0].length;
    const close = masked.indexOf(m[1], start);
    if (close === -1 || close - start > LIMITS.attrChars) continue;
    ranges.push([start, close]);
    open.lastIndex = close + 1;
  }
  return ranges;
}

export function scan(text, { lang = 'js' } = {}) {
  const src = String(text);
  const masked = maskText(src);
  const starts = lineIndex(src);
  const ign = ignoreMap(src, starts);
  const table = blockTable(masked);
  const blockOf = (offset) => table[offset] ?? -1;
  const literals = [];

  // style="..." attributes are scanned in place as plain CSS, with a block id
  // of their own so a colour and a background in one attribute pair up. The
  // main pass then skips them.
  let rest = masked;
  let styleAttrsSkipped = false;
  if (lang !== 'css') {
    const attrs = styleAttrRanges(masked);
    styleAttrsSkipped = attrs.length > LIMITS.styleAttrs;
    attrs.forEach(([from, to], i) => {
      if (i >= LIMITS.styleAttrs || literals.length >= LIMITS.literals) return;
      // Scan the attribute's own text (so a search cannot run on past it),
      // then move the offsets back into the file.
      const found = [];
      scanDeclarations(masked.slice(from, to), { js: false, from: 0, to: to - from, blockOf: () => 1_000_000 + i }, found);
      for (const l of found) { l.start += from; l.end += from; literals.push(l); }
    });
    rest = blankRanges(masked, attrs.map((r) => [...r]));
  }
  scanDeclarations(rest, { js: lang === 'js' || lang === 'markup', from: 0, to: rest.length, blockOf }, literals);
  scanTailwind(rest, blockOf, literals);

  const seen = new Set();
  const unique = literals.filter((l) => {
    const k = `${l.category}:${l.start}:${l.end}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).sort((a, b) => a.start - b.start).slice(0, LIMITS.literals);
  for (const l of unique) Object.assign(l, lineCol(starts, l.start));
  return { literals: unique, ignore: ign, lineStarts: starts, capped: literals.length >= LIMITS.literals || styleAttrsSkipped };
}
