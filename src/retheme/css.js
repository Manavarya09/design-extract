// A small CSS reader for theme files: rule blocks with their selectors, and
// the declarations directly inside each block with the exact character range
// of every value. Rewrites replace those ranges and nothing else, so a
// re-theme diff touches only the values that change (comments, order,
// spacing and every other rule stay byte-for-byte the same).
//
// It is not a full CSS parser. It understands comments, strings, nested
// blocks and parentheses, which is what theme files (globals.css, Tailwind v4
// @theme, shadcn :root / .dark) need. Anything it cannot read is left alone.

/**
 * parseBlocks(text) -> [{ prelude, open, close, depth, decls: [{ name, value, start, end }] }]
 * `open`/`close` are the indexes of the braces. `start`/`end` bound the value
 * (trimmed, without the trailing ';').
 */
export function parseBlocks(text) {
  const s = String(text ?? '');
  const blocks = [];
  const stack = [];
  let segStart = 0;          // start of the current statement in the current block
  let i = 0;
  const n = s.length;

  const top = () => stack[stack.length - 1];

  const endDecl = (from, to) => {
    const b = top();
    if (!b) return;
    const raw = s.slice(from, to);
    const colon = indexOutside(raw, ':');
    if (colon < 0) return;
    const name = raw.slice(0, colon).replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (!/^(--[A-Za-z0-9_-]+|-?[a-z][a-z-]*)$/.test(name)) return;
    let vs = from + colon + 1;
    let ve = to;
    while (vs < ve && /\s/.test(s[vs])) vs++;
    while (ve > vs && /\s/.test(s[ve - 1])) ve--;
    // A value that ends in a comment keeps the comment out of the range.
    const value = s.slice(vs, ve);
    b.decls.push({ name, value, start: vs, end: ve });
  };

  let paren = 0;
  while (i < n) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '*') {
      const e = s.indexOf('*/', i + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    if (c === '"' || c === "'") {
      i = skipString(s, i);
      continue;
    }
    if (c === '(') { paren++; i++; continue; }
    if (c === ')') { paren = Math.max(0, paren - 1); i++; continue; }
    if (paren > 0) { i++; continue; }
    if (c === '{') {
      const prelude = s.slice(segStart, i).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      const block = { prelude, open: i, close: -1, depth: stack.length, decls: [] };
      blocks.push(block);
      stack.push(block);
      segStart = i + 1;
      i++;
      continue;
    }
    if (c === '}') {
      if (stack.length) {
        endDecl(segStart, i);
        const b = stack.pop();
        b.close = i;
      }
      segStart = i + 1;
      i++;
      continue;
    }
    if (c === ';') {
      if (stack.length) endDecl(segStart, i);
      segStart = i + 1;
      i++;
      continue;
    }
    i++;
  }
  return blocks.filter((b) => b.close >= 0);
}

function skipString(s, i) {
  const q = s[i];
  let j = i + 1;
  while (j < s.length) {
    if (s[j] === '\\') { j += 2; continue; }
    if (s[j] === q || s[j] === '\n') return j + 1;
    j++;
  }
  return j;
}

function indexOutside(raw, ch) {
  let paren = 0;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '/' && raw[i + 1] === '*') { const e = raw.indexOf('*/', i + 2); i = e < 0 ? raw.length : e + 1; continue; }
    if (c === '"' || c === "'") { i = skipString(raw, i) - 1; continue; }
    if (c === '(') paren++;
    else if (c === ')') paren--;
    else if (c === ch && paren === 0) return i;
  }
  return -1;
}

/** Apply [{ start, end, text }] edits (non-overlapping). */
export function applyEdits(text, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start);
  let out = String(text);
  let last = Infinity;
  for (const e of sorted) {
    if (e.end > last) continue;          // overlapping edit: keep the later-starting one
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
    last = e.start;
  }
  return out;
}

// ---- selectors --------------------------------------------------------------

const norm = (p) => p.replace(/\s+/g, ' ').trim();

/** True when a rule's selector list is the root / light scope. */
export function isRootPrelude(prelude) {
  const parts = norm(prelude).split(',').map((x) => x.trim());
  return parts.some((p) => p === ':root' || p === 'html' || p === ':host' || p === '[data-theme="light"]' || p === "[data-theme='light']" || p === '.light' || p === ':root.light');
}

/** True when a rule's selector list is a dark scope. */
export function isDarkPrelude(prelude) {
  const p = norm(prelude);
  if (/@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)/.test(p)) return true;
  return p.split(',').map((x) => x.trim()).some((x) => x === '.dark' || x === ':root.dark' || x === 'html.dark' || x === '.dark :root'
    || /^\[data-(theme|mode)=["']?dark["']?\]$/.test(x) || /^:root\[data-(theme|mode)=["']?dark["']?\]$/.test(x));
}

export const isThemePrelude = (prelude) => /^@theme\b/.test(norm(prelude));

/**
 * The scope of a block: 'light', 'dark', 'theme' (Tailwind v4 @theme) or null.
 * A :root inside @media (prefers-color-scheme: dark) is dark.
 */
export function scopeOf(block, blocks) {
  if (isThemePrelude(block.prelude)) return 'theme';
  if (isDarkPrelude(block.prelude)) return 'dark';
  if (isRootPrelude(block.prelude)) {
    const parent = blocks.find((b) => b !== block && b.open < block.open && b.close > block.close && /prefers-color-scheme\s*:\s*dark/.test(b.prelude));
    return parent ? 'dark' : 'light';
  }
  return null;
}

/** Every custom property declared in a light / dark / @theme scope. */
export function themeDecls(text) {
  const blocks = parseBlocks(text);
  const out = [];
  for (const b of blocks) {
    const scope = scopeOf(b, blocks);
    if (!scope) continue;
    for (const d of b.decls) out.push({ ...d, scope, prelude: b.prelude });
  }
  return out;
}
