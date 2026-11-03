// A small, tolerant CSS reader for the Design Debt score.
//
// It is not a full parser. It walks the text once, keeps track of strings,
// parentheses and braces, and reports rules (selector, declarations, at-rule
// context) for CSS, SCSS, Less and the CSS nesting syntax. Anything it cannot
// read is skipped rather than guessed. Cost is linear in the input.

export const MAX_CSS_BYTES = 4 * 1024 * 1024;
// Bounds for untrusted input: nesting depth, a resolved selector, selectors per
// rule, '&' substitutions per sheet, a declaration, and a selector we will rate.
export const LIMITS = { depth: 16, selector: 4096, perRule: 50, ampersands: 5000, decl: 4096, specSelector: 2048, specDepth: 8 };

export function stripComments(text, { lineComments = false } = {}) {
  let out = '';
  let i = 0;
  const n = text.length;
  let quote = null;
  while (i < n) {
    const c = text[i];
    if (quote) {
      out += c;
      if (c === '\\') { out += text[i + 1] ?? ''; i += 2; continue; }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; out += c; i++; continue; }
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      out += ' ';
      continue;
    }
    if (lineComments && c === '/' && text[i + 1] === '/' && text[i - 1] !== ':') {
      const end = text.indexOf('\n', i);
      i = end === -1 ? n : end;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

// At-rules whose body is a list of rules; their name goes into the context.
const CONTAINERS = new Set(['media', 'supports', 'layer', 'container', 'scope', 'document', 'starting-style']);
// At-rules whose declarations are not styling choices of the page.
const OPAQUE = new Set(['font-face', 'keyframes', '-webkit-keyframes', 'page', 'property', 'counter-style', 'font-feature-values', 'viewport']);

export function splitTopLevel(text, sep) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === sep && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  parts.push(text.slice(start));
  return parts.map((s) => s.trim()).filter(Boolean);
}

function parseDecl(raw) {
  const colon = raw.indexOf(':');
  if (colon <= 0) return null;
  const prop = raw.slice(0, colon).trim();
  if (!/^(--[\w-]+|\$[\w-]+|@[\w-]+|-?[a-zA-Z][\w-]*)$/.test(prop)) return null;
  let value = raw.slice(colon + 1, colon + 1 + LIMITS.decl).trim();
  let important = false;
  const m = /\s*!\s*important\s*$/i.exec(value);
  if (m) { important = true; value = value.slice(0, m.index).trim(); }
  if (!value) return null;
  const keep = prop.startsWith('--') || prop[0] === '$' || prop[0] === '@';
  return { prop: keep ? prop : prop.toLowerCase(), value, important };
}

// Length checks come before the string is built, so a nest of `& &` can never
// allocate more than LIMITS.selector characters. Returns null past a limit.
function joinSelector(parent, sel, budget) {
  if (!parent) return sel.length <= LIMITS.selector ? sel : null;
  let amps = 0;
  for (let i = 0; i < sel.length; i++) if (sel.charCodeAt(i) === 38) amps++;
  const length = amps ? sel.length - amps + amps * parent.length : parent.length + 1 + sel.length;
  if (length > LIMITS.selector || budget.ampersands + amps > LIMITS.ampersands) return null;
  budget.ampersands += amps;
  return amps ? sel.replaceAll('&', parent) : `${parent} ${sel}`;
}

/**
 * parseCss(text, { lang, sheet }) -> { rules[], decls[] }
 *   rule: { selectors[], context, sheet, important, declCount }
 *   decl: { prop, value, important, selector, context, sheet, opaque }
 */
export function parseCss(text, { lang = 'css', sheet = '' } = {}) {
  const src = stripComments(String(text ?? '').slice(0, MAX_CSS_BYTES), { lineComments: lang === 'scss' || lang === 'less' || lang === 'sass' });
  const rules = [];
  const decls = [];
  // kind: 'root' | 'rule' | 'container' | 'opaque'
  const stack = [{ kind: 'root', selector: '', first: '', context: '', rule: null }];
  const budget = { ampersands: 0 };
  let buf = '';
  let paren = 0;
  let quote = null;

  const top = () => stack[stack.length - 1];

  function flushDecl() {
    const raw = buf.trim();
    buf = '';
    if (!raw) return;
    const t = top();
    if (t.kind === 'root' && !/^[$@][\w-]+\s*:/.test(raw)) return; // @import ...; and the like
    const d = parseDecl(raw);
    if (!d) return;
    decls.push({ ...d, selector: t.selector, context: t.context, sheet, opaque: t.kind === 'opaque' });
    if (t.rule) {
      t.rule.declCount++;
      if (d.important) t.rule.important++;
    }
  }

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      buf += c;
      if (c === '\\') { buf += src[i + 1] ?? ''; i++; } else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; buf += c; continue; }
    if (c === '(') paren++;
    else if (c === ')') paren = Math.max(0, paren - 1);

    if (paren > 0) { buf += c; continue; }

    if (c === '{') {
      if (src[i - 1] === '#') { // SCSS interpolation #{...}
        const end = src.indexOf('}', i);
        buf += src.slice(i, end === -1 ? src.length : end + 1);
        i = end === -1 ? src.length : end;
        continue;
      }
      const prelude = buf.trim();
      buf = '';
      const parent = top();
      if (prelude.startsWith('@')) {
        const name = /^@([\w-]+)/.exec(prelude)?.[1]?.toLowerCase() || '';
        if (OPAQUE.has(name)) {
          stack.push({ kind: 'opaque', selector: parent.selector, first: parent.first, context: parent.context, rule: null });
        } else if (CONTAINERS.has(name)) {
          stack.push({ kind: 'container', selector: parent.selector, first: parent.first, context: `${parent.context}${parent.context ? ' ' : ''}${prelude.slice(0, 120)}`, rule: parent.rule });
        } else {
          stack.push({ kind: 'container', selector: parent.selector, first: parent.first, context: parent.context, rule: parent.rule });
        }
      } else if (parent.kind === 'opaque' || stack.length >= LIMITS.depth) {
        stack.push({ kind: 'opaque', selector: parent.selector, first: parent.first, context: parent.context, rule: null });
      } else {
        const sels = splitTopLevel(prelude.slice(0, LIMITS.selector * 2), ',').slice(0, LIMITS.perRule)
          .map((x) => joinSelector(parent.first, x, budget)).filter((x) => x !== null);
        if (!sels.length) {
          stack.push({ kind: 'opaque', selector: parent.selector, first: parent.first, context: parent.context, rule: null });
        } else {
          const rule = { selectors: sels, context: parent.context, sheet, important: 0, declCount: 0 };
          rules.push(rule);
          stack.push({ kind: 'rule', selector: sels[0], first: sels[0], context: parent.context, rule });
        }
      }
      continue;
    }
    if (c === '}') {
      flushDecl();
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (c === ';') { flushDecl(); continue; }
    buf += c;
  }
  flushDecl();
  return { rules, decls };
}

// ---- specificity -----------------------------------------------------------

function balanced(str, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

const cmp = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);

/**
 * [ids, classes, types] for one complex selector. Selectors longer than
 * LIMITS.specSelector, or nested deeper than LIMITS.specDepth, rate [0,0,0]:
 * they are not worth the time and a hostile one must not cost any.
 */
export function specificity(selector, depth = 0) {
  if (depth > LIMITS.specDepth) return [0, 0, 0];
  const raw = String(selector || '');
  if (raw.length > LIMITS.specSelector) return [0, 0, 0];
  const src = raw.replace(/"[^"]*"|'[^']*'/g, '""');
  const total = [0, 0, 0];

  // Functional pseudo-classes: one forward pass, each character visited once per level.
  const fn = /:(where|is|not|has|matches|-webkit-any|-moz-any)\(/gi;
  let s = '';
  let pos = 0;
  for (;;) {
    fn.lastIndex = pos;
    const m = fn.exec(src);
    if (!m) { s += src.slice(pos); break; }
    const open = m.index + m[0].length - 1;
    const close = balanced(src, open);
    s += src.slice(pos, m.index) + ' ';
    if (close === -1) break; // unclosed: drop the rest
    if (m[1].toLowerCase() !== 'where') {
      let best = [0, 0, 0];
      for (const part of splitTopLevel(src.slice(open + 1, close), ',')) {
        const sp = specificity(part, depth + 1);
        if (cmp(sp, best) > 0) best = sp;
      }
      total[0] += best[0]; total[1] += best[1]; total[2] += best[2];
    }
    pos = close + 1;
  }

  s = s.replace(/\[[^\]]*\]/g, () => { total[1]++; return ' '; });
  s = s.replace(/#[\w-]+/g, () => { total[0]++; return ' '; });
  s = s.replace(/::[\w-]+(\([^)]*\))?|:(before|after|first-line|first-letter)\b/gi, () => { total[2]++; return ' '; });
  s = s.replace(/:[\w-]+(\([^)]*\))?/g, () => { total[1]++; return ' '; });
  s = s.replace(/\.[\w-]+/g, () => { total[1]++; return ' '; });
  for (const compound of s.split(/[\s>+~]+/)) {
    if (/^[a-zA-Z][\w-]*/.test(compound)) total[2]++;
  }
  return total;
}

export const specWeight = (t) => t[0] * 10000 + t[1] * 100 + t[2];
