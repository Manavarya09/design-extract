// Rule-level provenance: for each top token, the CSS rule that wins, the var()
// chain it resolves through, the rules it beat, and (when the source map is
// public) the original file and line.
//
// The free CLI's token-sources.js only names the stylesheet URL. This reads the
// cascade the way DevTools does, with CSS.getMatchedStylesForNode on a small
// sample of nodes (never all of them), then decides the winner itself because
// CDP lists rules by specificity and source order but not by !important.
//
// Everything above captureProvenance() is pure and tested on its own.

import { parseColor } from '../utils.js';
import { installSafetyNets } from './interaction-capture.js';
import { loadAndSettle, openSession, withDeadline } from './session.js';
import { originalPositionFor, parseSourceMap, readDataUrlMap, resolveMapUrl } from './sourcemap.js';

export const PROVENANCE_LIMITS = Object.freeze({
  totalMs: 30_000,
  maxTokens: 14,
  repsPerToken: 3,
  maxNodes: 40,
  maxMaps: 5,
  maxMapBytes: 2 * 1024 * 1024,
  mapTimeoutMs: 5000,
  maxOverridden: 6,
  // Kept back from the token loop so the source maps still get read on a
  // slow page (github.com spent the whole budget on tokens and mapped none).
  mapReserveMs: 8000,
});

// ---- specificity ---------------------------------------------------------

function balancedEnd(text, openIdx) {
  let depth = 0;
  for (let i = openIdx; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  return -1;
}

function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

export function compareSpecificity(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/** [ids, classes/attributes/pseudo-classes, types/pseudo-elements] for one selector. */
export function specificityOf(selector) {
  let s = String(selector || '');
  let a = 0;
  let b = 0;
  let c = 0;
  // Functional pseudo-classes first: :where counts nothing, :is/:not/:has take
  // their most specific argument.
  for (;;) {
    const m = /:(where|is|not|has|matches|-webkit-any|-moz-any)\(/i.exec(s);
    if (!m) break;
    const open = m.index + m[0].length - 1;
    const end = balancedEnd(s, open);
    if (end < 0) { s = s.slice(0, m.index); break; }
    const inner = s.slice(open + 1, end);
    if (m[1].toLowerCase() !== 'where') {
      let best = [0, 0, 0];
      for (const part of splitTopLevel(inner)) {
        const sp = specificityOf(part);
        if (compareSpecificity(sp, best) > 0) best = sp;
      }
      a += best[0]; b += best[1]; c += best[2];
    }
    s = s.slice(0, m.index) + s.slice(end + 1);
  }
  s = s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '');
  s = s.replace(/\[[^\]]*\]/g, () => { b++; return ' '; });
  s = s.replace(/#[\w-]+/g, () => { a++; return ' '; });
  s = s.replace(/\.[\w-]+/g, () => { b++; return ' '; });
  s = s.replace(/::[\w-]+(\([^)]*\))?/g, () => { c++; return ' '; });
  s = s.replace(/:(before|after|first-line|first-letter)\b/gi, () => { c++; return ' '; });
  s = s.replace(/:[\w-]+(\([^)]*\))?/g, () => { b++; return ' '; });
  for (const compound of s.split(/[\s>+~]+/)) {
    if (/^[a-z][\w-]*/i.test(compound)) c++;
  }
  return [a, b, c];
}

// ---- declarations --------------------------------------------------------

export function stripImportant(value) {
  const m = /^(.*?)\s*!\s*important\s*$/is.exec(String(value ?? ''));
  return m ? { value: m[1].trim(), important: true } : { value: String(value ?? '').trim(), important: false };
}

const CORNERS = ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'];
const SIDES = ['top', 'right', 'bottom', 'left'];

/** Shorthands that can set a longhand, most specific first. */
export function shorthandsOf(prop) {
  if (CORNERS.includes(prop)) return ['border-radius'];
  const side = /^border-(top|right|bottom|left)-color$/.exec(prop);
  if (side) return [`border-${side[1]}`, 'border-color', 'border'];
  if (prop === 'background-color') return ['background'];
  if (prop === 'outline-color') return ['outline'];
  if (/^font-(family|size|weight|style|variant)$|^line-height$/.test(prop)) return ['font'];
  const box = /^(padding|margin)-(top|right|bottom|left)$/.exec(prop);
  if (box) return [box[1]];
  if (prop === 'row-gap' || prop === 'column-gap') return ['gap'];
  return [];
}

/** The declared text for `prop` in one CDP CSSStyle: { declared, important, range } or null. */
export function declaredIn(style, prop) {
  const props = style?.cssProperties || [];
  const explicit = (name) => props.find((p) => p.name === name && p.range && !p.disabled && p.value !== undefined && p.value !== '');
  const direct = explicit(prop);
  if (direct) return { ...stripImportant(direct.value), range: direct.range, fromShorthand: null };
  for (const sh of shorthandsOf(prop)) {
    const hit = explicit(sh);
    if (hit) return { ...stripImportant(hit.value), range: hit.range, fromShorthand: sh };
  }
  // A longhand the browser expanded from a shorthand we do not know about.
  const implicit = props.find((p) => p.name === prop && !p.disabled && p.value);
  if (implicit && implicit.range) return { ...stripImportant(implicit.value), range: implicit.range, fromShorthand: null };
  // No source text at all for this rule (Chromium dropped it, see
  // captureProvenance): the values are still listed, without ranges. The
  // caller finds the rule in the sheet's text instead.
  if (!props.some((p) => p.range)) {
    const bare = props.find((p) => p.name === prop && !p.disabled && p.value);
    if (bare) return { ...stripImportant(bare.value), range: null, fromShorthand: null };
  }
  return null;
}

/**
 * Find a rule's declaration in a stylesheet's text, for rules Chromium kept
 * no source range for. `want` is { selector, prop, declared }. Returns the
 * zero-based { startLine, startColumn } of the declaration, or null. It looks
 * for the selector text followed by a block that sets the property to the
 * value (spaces ignored), the way a minified sheet writes it.
 */
export function findDeclaration(text, want) {
  if (!text || !want?.selector || !want.prop) return null;
  const squash = (v) => String(v || '').replace(/\s+/g, '').toLowerCase();
  const value = squash(want.declared);
  const props = [want.prop, ...shorthandsOf(want.prop)];
  let from = 0;
  for (let guard = 0; guard < 200; guard++) {
    const at = text.indexOf(want.selector, from);
    if (at < 0) return null;
    from = at + want.selector.length;
    if (at > 0 && !/[\s{};,/>]/.test(text[at - 1])) continue; // the end of a longer selector
    const open = text.indexOf('{', from);
    if (open < 0 || text.slice(from, open).trim()) continue; // a longer selector that only starts the same
    const close = text.indexOf('}', open);
    const block = text.slice(open + 1, close < 0 ? undefined : close);
    for (const name of props) {
      const re = new RegExp(`(^|[;{\\s])${name.replace(/[-]/g, '\\-')}\\s*:([^;}]*)`, 'gi');
      let m;
      while ((m = re.exec(block))) {
        if (value && !squash(m[2]).replace(/!important$/, '').includes(value.replace(/!important$/, ''))) continue;
        const idx = open + 1 + m.index + m[1].length;
        const before = text.slice(0, idx);
        const line = (before.match(/\n/g) || []).length;
        return { startLine: line, startColumn: idx - (before.lastIndexOf('\n') + 1) };
      }
    }
  }
  return null;
}

/**
 * Every declaration of `prop` at one element level, in the order CDP lists the
 * rules (cascade layer, then specificity, then source order). `level` is an
 * object { inlineStyle?, matchedCSSRules? }.
 */
export function candidatesAt(prop, level) {
  const out = [];
  const layerNames = [];
  const layerRank = (rule) => {
    const layers = rule.layers || [];
    if (!layers.length) return { name: null, rank: -1 };
    const name = layers.map((l) => l.text).join('.');
    let rank = layerNames.indexOf(name);
    if (rank < 0) { layerNames.push(name); rank = layerNames.length - 1; }
    return { name, rank };
  };
  let order = 0;
  for (const m of level?.matchedCSSRules || []) {
    const rule = m.rule;
    const d = declaredIn(rule.style, prop);
    if (!d) { layerRank(rule); order++; continue; }
    const selectors = rule.selectorList?.selectors || [];
    const matching = (m.matchingSelectors?.length ? m.matchingSelectors : selectors.map((_, i) => i)).map((i) => selectors[i]).filter(Boolean);
    let best = null;
    for (const sel of matching) {
      const sp = sel.specificity ? [sel.specificity.a, sel.specificity.b, sel.specificity.c] : specificityOf(sel.text);
      if (!best || compareSpecificity(sp, best.specificity) > 0) best = { text: sel.text, specificity: sp };
    }
    const layer = layerRank(rule);
    out.push({
      kind: rule.origin === 'user-agent' ? 'ua' : 'rule',
      declared: d.value, important: d.important, fromShorthand: d.fromShorthand,
      selector: best?.text || rule.selectorList?.text || '', specificity: best?.specificity || [0, 0, 0],
      media: rule.media?.[0]?.text || null,
      layer: layer.name, layerRank: layer.rank,
      styleSheetId: rule.style?.styleSheetId || null, range: d.range, order: order++,
      ruleText: rule.selectorList?.text || '',
    });
  }
  const inline = level?.inlineStyle ? declaredIn(level.inlineStyle, prop) : null;
  if (inline) {
    out.push({
      kind: 'inline', declared: inline.value, important: inline.important, fromShorthand: inline.fromShorthand,
      selector: 'style attribute', specificity: [1, 0, 0], media: null, layer: null, layerRank: -1,
      styleSheetId: level.inlineStyle.styleSheetId || null, range: inline.range, order: order++,
    });
  }
  return out;
}

/**
 * Pick the winner among candidates for one property and say why each other one lost.
 * Returns { winner, overridden: [{ ...candidate, reason }] } or null.
 */
export function pickWinner(cands) {
  if (!cands?.length) return null;
  const author = cands.filter((c) => c.kind !== 'ua');
  const pool = author.length ? author : cands;
  const important = pool.filter((c) => c.important);
  let winner;
  if (important.length) {
    // Important declarations reverse the layer order: an earlier layer beats a later one, and any layer beats unlayered.
    const inlineImportant = important.filter((c) => c.kind === 'inline');
    if (inlineImportant.length) winner = inlineImportant[inlineImportant.length - 1];
    else {
      winner = important.reduce((best, c) => {
        if (!best) return c;
        const bl = best.layerRank < 0 ? Infinity : best.layerRank;
        const cl = c.layerRank < 0 ? Infinity : c.layerRank;
        if (cl !== bl) return cl < bl ? c : best;
        return c.order >= best.order ? c : best;
      }, null);
    }
  } else {
    const inline = pool.filter((c) => c.kind === 'inline');
    winner = inline.length ? inline[inline.length - 1] : pool.reduce((best, c) => (!best || c.order >= best.order ? c : best), null);
  }
  const overridden = cands.filter((c) => c !== winner).map((c) => ({ ...c, reason: overrideReason(winner, c) }));
  return { winner, overridden };
}

function spText(sp) { return `(${sp.join(',')})`; }

export function overrideReason(winner, loser) {
  if (loser.kind === 'ua') return 'browser default';
  if (winner.important && !loser.important) return 'not !important';
  if (winner.kind === 'inline' && loser.kind !== 'inline') return 'inline style';
  if (winner.layerRank !== loser.layerRank) return winner.important ? 'cascade layer order (important reverses it)' : 'cascade layer order';
  const cmp = compareSpecificity(winner.specificity, loser.specificity);
  if (cmp > 0) return `lower specificity ${spText(loser.specificity)} against ${spText(winner.specificity)}`;
  if (loser.media && !winner.media) return 'media query';
  return 'earlier in the source';
}

// Properties that pass from parent to child.
const INHERITED = new Set(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-transform', 'cursor']);

export function isInherited(prop) {
  return prop.startsWith('--') || INHERITED.has(prop);
}

/**
 * Explain one property on one node. `matched` is the CDP result of
 * CSS.getMatchedStylesForNode. `locate(styleSheetId, range)` turns a position
 * into { url, line, column, ... }.
 *
 * Returns { declared, winner, chain, overridden, inheritedLevel } or null.
 */
export function explainProperty(prop, matched, { locate = () => null, maxOverridden = PROVENANCE_LIMITS.maxOverridden } = {}) {
  const levels = [{ inlineStyle: matched?.inlineStyle, matchedCSSRules: matched?.matchedCSSRules }, ...(matched?.inherited || [])];
  // CSS-wide keywords: `inherit` (and `unset` / `revert` on an inherited
  // property, custom properties included) hand the value to the parent's
  // level; `initial` on a custom property makes it unset, so a var() that
  // reads it takes its fallback (github.com sets --product-border-radius:
  // unset and relies on var(--product-border-radius, 6px)).
  const resolveAt = (name) => {
    let fromParent = false;
    for (let i = 0; i < levels.length; i++) {
      if (i > 0 && !fromParent && !isInherited(name)) break;
      fromParent = false;
      const cands = candidatesAt(name, levels[i]);
      const pick = pickWinner(cands);
      if (!pick) continue;
      const kw = String(pick.winner.declared || '').trim().toLowerCase();
      if (kw === 'inherit' || (/^(unset|revert|revert-layer)$/.test(kw) && isInherited(name))) { fromParent = true; continue; }
      if (name.startsWith('--') && /^(initial|unset|revert|revert-layer)$/.test(kw)) return null;
      return { ...pick, level: i };
    }
    return null;
  };
  const found = resolveAt(prop);
  if (!found) return null;
  const where = (c, propName = prop) => ({
    selector: c.selector, specificity: c.specificity, important: c.important, declared: c.declared,
    media: c.media, layer: c.layer, kind: c.kind,
    file: c.styleSheetId ? locate(c.styleSheetId, c.range, { selector: c.ruleText || c.selector, prop: c.fromShorthand || propName, declared: c.declared }) : null,
  });
  const lookup = (name) => {
    const hit = resolveAt(name);
    if (!hit) return null;
    return { value: hit.winner.declared, source: where(hit.winner, name) };
  };
  const chain = /var\(/.test(found.winner.declared) ? resolveVarChain(found.winner.declared, lookup) : null;
  return {
    declared: found.winner.declared,
    winner: { ...where(found.winner), fromShorthand: found.winner.fromShorthand },
    chain,
    overridden: found.overridden.filter((c) => c.kind !== 'ua').slice(0, maxOverridden).map((c) => ({ ...where(c), reason: c.reason })),
    inheritedLevel: found.level,
  };
}

// ---- var() chains --------------------------------------------------------

function parseVarCalls(text) {
  const calls = [];
  const re = /var\(/g;
  let m;
  while ((m = re.exec(text))) {
    const open = m.index + 3;
    const end = balancedEnd(text, open);
    if (end < 0) break;
    const inner = text.slice(open + 1, end);
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma < 0 ? null : inner.slice(comma + 1).trim();
    calls.push({ start: m.index, end: end + 1, name, fallback });
    re.lastIndex = end + 1;
  }
  return calls;
}

/**
 * Follow var() references to their end.
 * `lookup(name)` returns { value, source } for a custom property as it applies
 * to the node, or null when it is not set.
 *
 * Returns { chain, chains, steps, value, complete, cycle, unresolved, fallbackUsed, display }:
 *   chain   the custom properties passed through for the first var(), in order
 *   chains  one chain per top-level var() in the value
 *   steps   every link followed: { name, declared, source }
 *   value   the text after every var() is replaced
 */
export function resolveVarChain(value, lookup, { maxDepth = 16 } = {}) {
  const steps = [];
  const unresolved = [];
  const state = { cycle: false, fallbackUsed: false };

  const walk = (text, trail, chainOut) => {
    const calls = parseVarCalls(text);
    if (!calls.length) return text;
    let out = '';
    let at = 0;
    for (const call of calls) {
      out += text.slice(at, call.start);
      at = call.end;
      const entry = trail.length >= maxDepth ? null : lookup(call.name);
      if (trail.includes(call.name)) { state.cycle = true; out += ''; continue; }
      if (entry && entry.value !== undefined && entry.value !== null && entry.value !== '') {
        steps.push({ name: call.name, declared: entry.value, source: entry.source || null });
        chainOut.push(call.name);
        const sub = [];
        const resolved = walk(entry.value, [...trail, call.name], sub);
        // Only the first nested var keeps extending this link's chain.
        chainOut.push(...sub);
        out += resolved;
      } else if (call.fallback !== null) {
        state.fallbackUsed = true;
        if (!unresolved.includes(call.name)) unresolved.push(call.name);
        out += walk(call.fallback, trail, chainOut);
      } else {
        if (!unresolved.includes(call.name)) unresolved.push(call.name);
      }
    }
    return out + text.slice(at);
  };

  const topCalls = parseVarCalls(String(value ?? ''));
  const chains = topCalls.map((call) => {
    const names = [];
    walk(String(value).slice(call.start, call.end), [], names);
    return names;
  });
  // The chains above were a dry run per var(); record the links once, on the whole value.
  steps.length = 0;
  unresolved.length = 0;
  state.cycle = false;
  state.fallbackUsed = false;
  const resolvedValue = walk(String(value ?? ''), [], []).replace(/\s+/g, ' ').trim();
  const chain = chains[0] || [];
  return {
    chain, chains, steps, value: resolvedValue,
    complete: !unresolved.length && !state.cycle, cycle: state.cycle, unresolved, fallbackUsed: state.fallbackUsed,
    display: [...chain, resolvedValue].filter(Boolean).join(' → '),
  };
}

// ---- locations -----------------------------------------------------------

/**
 * Where a range sits for a stylesheet header from CSS.styleSheetAdded.
 * Lines are one-based in the result. An inline <style> reports the page URL
 * and a line within the document.
 */
export function locateRange(header, range, pageUrl) {
  if (!header || !range) return null;
  // Chrome reports the document URL as the source of an inline <style>, so isInline decides.
  const inline = !!header.isInline || (!header.sourceURL && !header.isConstructed);
  const baseLine = inline ? (header.startLine || 0) : 0;
  const line = baseLine + range.startLine;
  let column = range.startColumn;
  if (inline && range.startLine === 0) column += header.startColumn || 0;
  return {
    url: header.sourceURL || (header.isConstructed ? '(constructed stylesheet)' : pageUrl),
    inline,
    line: line + 1, column: column + 1,
    // Zero-based position in the served file, for source map lookups.
    genLine: line, genColumn: range.startColumn,
  };
}

// ---- tokens --------------------------------------------------------------

function colorKey(value) {
  const c = parseColor(String(value || ''));
  return c && (c.a === undefined || c.a > 0) ? `${c.r},${c.g},${c.b}` : null;
}

/**
 * Token specs from an extracted design, for the sites' main colours, font,
 * radius and shadow: [{ id, kind, value }].
 */
export function tokensFromDesign(design) {
  const hexOf = (x) => (typeof x === 'string' ? x : x?.hex || x?.value || null);
  const out = [];
  const color = (id, v) => { const h = hexOf(v); if (h && colorKey(h)) out.push({ id, kind: 'color', value: h }); };
  const c = design?.colors || {};
  color('colors.primary', c.primary);
  color('colors.secondary', c.secondary);
  color('colors.accent', c.accent);
  color('colors.background', c.backgrounds?.[0]);
  color('colors.text', c.text?.[0]);
  const fam = design?.typography?.families?.[0];
  const famName = typeof fam === 'string' ? fam : fam?.name;
  if (famName) out.push({ id: 'typography.family', kind: 'font', value: String(famName) });
  const radius = design?.borders?.radii?.find((r) => (r?.value ?? r) && (r?.value ?? r) !== '0px');
  const rv = radius?.value ?? radius;
  if (rv) out.push({ id: 'borders.radius', kind: 'radius', value: String(rv) });
  const shadow = design?.shadows?.values?.[0] ?? design?.shadows?.[0];
  const sv = shadow?.raw ?? shadow?.value ?? (typeof shadow === 'string' ? shadow : null);
  if (sv) out.push({ id: 'shadows.first', kind: 'shadow', value: String(sv) });
  return out;
}

const KIND_PROPS = {
  color: [['background', 'background-color'], ['text', 'color'], ['border', 'border-top-color']],
  font: [['font', 'font-family']],
  radius: [['radius', 'border-top-left-radius']],
  shadow: [['shadow', 'box-shadow']],
};

/* eslint-disable no-undef */
// Runs in the page: tag a few elements per token and say which property carries it.
function scanTokens({ attr, explicit, caps }) {
  const norm = (str) => {
    const m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i.exec(String(str || '').trim());
    if (!m) return null;
    const a = m[4] === undefined ? 1 : (String(m[4]).endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]));
    // A wash (rgba(0,0,0,.06) on github.com's secondary buttons) is not the
    // colour it is tinted with, so only a mostly opaque fill counts as one.
    return a >= 0.5 ? `${m[1]},${m[2]},${m[3]}` : null;
  };
  const firstFamily = (f) => String(f || '').split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
  const rows = [];
  const all = document.body ? document.body.querySelectorAll('*') : [];
  let seen = 0;
  for (const el of all) {
    if (seen++ > 2500) break;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const textLen = Array.from(el.childNodes).reduce((n, c) => n + (c.nodeType === 3 ? c.textContent.trim().length : 0), 0);
    const bw = parseFloat(cs.borderTopWidth) || 0;
    rows.push({
      el, area: r.width * r.height, textLen,
      bg: norm(cs.backgroundColor), text: textLen > 1 ? norm(cs.color) : null,
      border: bw > 0 && cs.borderTopStyle !== 'none' ? norm(cs.borderTopColor) : null,
      font: textLen > 1 ? firstFamily(cs.fontFamily) : null,
      fontRaw: cs.fontFamily,
      radius: cs.borderTopLeftRadius !== '0px' ? cs.borderTopLeftRadius : null,
      shadow: cs.boxShadow !== 'none' ? cs.boxShadow : null,
      bgRaw: cs.backgroundColor, textRaw: cs.color, borderRaw: cs.borderTopColor,
    });
  }
  const weight = { background: (x) => x.area, text: (x) => x.textLen, border: (x) => x.area / 10, font: (x) => x.textLen, radius: (x) => x.area, shadow: (x) => x.area };
  const fieldOf = { background: 'bg', text: 'text', border: 'border', font: 'font', radius: 'radius', shadow: 'shadow' };
  const tops = (role, n) => {
    const by = new Map();
    for (const x of rows) {
      const key = x[fieldOf[role]];
      if (!key) continue;
      by.set(key, (by.get(key) || 0) + weight[role](x));
    }
    return [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map((e) => e[0]);
  };
  const tokens = [];
  const taken = new Set();
  let tagged = 0;
  const repsFor = (role, key) => {
    const field = fieldOf[role];
    const list = rows.filter((x) => x[field] === key).sort((a, b) => weight[role](b) - weight[role](a));
    const reps = [];
    for (const x of list) {
      if (reps.length >= caps.reps || tagged >= caps.nodes) break;
      if (reps.some((p) => p.el === x.el)) continue;
      reps.push({ el: x.el });
    }
    return reps.map((p) => {
      let i = p.el.getAttribute(attr);
      if (i === null) { i = String(tagged++); p.el.setAttribute(attr, i); }
      return Number(i);
    });
  };
  const DISPLAY = { background: 'bgRaw', text: 'textRaw', border: 'borderRaw' };
  const add = (id, kind, role, key, shown) => {
    const tag = `${role}|${key}`;
    if (taken.has(tag) || tokens.length >= caps.tokens) return;
    const reps = repsFor(role, key);
    if (!reps.length) return;
    taken.add(tag);
    tokens.push({ id, kind, role, value: shown, key, reps });
  };
  const rawFor = (role, key) => {
    const x = rows.find((r) => r[fieldOf[role]] === key);
    return x ? (DISPLAY[role] ? x[DISPLAY[role]] : (role === 'font' ? x.fontRaw : key)) : key;
  };
  // Named tokens from the extraction first.
  for (const e of explicit) {
    if (e.kind === 'color') {
      // A token named for text is looked for as text first (github.com's
      // colors.text was explained by a black button background).
      const roles = /text|fg|foreground|ink/i.test(e.id) ? ['text', 'background', 'border'] : /border|outline/i.test(e.id) ? ['border', 'background', 'text'] : ['background', 'text', 'border'];
      for (const role of roles) {
        const hit = rows.find((r) => r[fieldOf[role]] === e.key);
        if (hit) { add(e.id, 'color', role, e.key, e.value); break; }
      }
    } else if (e.kind === 'font') {
      const k = String(e.value).trim().replace(/^["']|["']$/g, '').toLowerCase();
      if (rows.some((r) => r.font === k)) add(e.id, 'font', 'font', k, e.value);
    } else if (e.kind === 'radius') {
      if (rows.some((r) => r.radius === e.value)) add(e.id, 'radius', 'radius', e.value, e.value);
    } else if (e.kind === 'shadow') {
      const k = rows.find((r) => r.shadow && (r.shadow === e.value || r.shadow.includes(e.value)))?.shadow;
      if (k) add(e.id, 'shadow', 'shadow', k, k);
    }
  }
  // Then the most used values on the page.
  const auto = [['background', 'color', 3], ['text', 'color', 2], ['border', 'color', 1], ['font', 'font', 2], ['radius', 'radius', 2], ['shadow', 'shadow', 1]];
  for (const [role, kind, n] of auto) {
    tops(role, n).forEach((key, i) => add(`page.${role}.${i + 1}`, kind, role, key, rawFor(role, key)));
  }
  return { tokens, tagged };
}
/* eslint-enable no-undef */

const ROLE_PROP = Object.fromEntries(Object.values(KIND_PROPS).flat());

function rgbToHexText(rgb) {
  const c = parseColor(String(rgb || ''));
  if (!c) return null;
  return `#${[c.r, c.g, c.b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`;
}

function keyOf(w) {
  return `${w?.selector}|${w?.file?.url}|${w?.file?.line}|${w?.declared}`;
}

/**
 * Fold the per-node explanations of one token into one entry: the winner most
 * nodes agree on, its var chain and overridden rules, and the other places the
 * same token is set.
 */
export function mergeExplanations(token, explanations) {
  const groups = new Map();
  for (const e of explanations) {
    const k = keyOf(e.winner);
    if (!groups.has(k)) groups.set(k, { e, count: 0 });
    groups.get(k).count++;
  }
  const ranked = [...groups.values()].sort((a, b) => b.count - a.count);
  const primary = ranked[0].e;
  return {
    id: token.id, kind: token.kind, role: token.role, value: token.display,
    prop: token.prop, nodes: explanations.length,
    declared: primary.declared,
    winner: primary.winner,
    chain: primary.chain,
    overridden: primary.overridden,
    inherited: primary.inheritedLevel > 0,
    alsoFrom: ranked.slice(1, 4).map((g) => ({ selector: g.e.winner.selector, declared: g.e.declared, file: g.e.winner.file })),
  };
}

/**
 * Does what the winning rule resolves to match the token? A colour or a first
 * font family that differs means the cascade was read wrong for that node (on
 * gov.uk a node set in Arial was "explained" by an ancestor's GDS Transport
 * rule); such an explanation is dropped rather than shown. Values that cannot
 * be compared (calc(), keywords) are kept.
 */
export function explanationAgrees(token, ex) {
  const resolved = String(ex?.chain?.value || ex?.declared || '');
  if (token.kind === 'color') {
    const a = colorKey(resolved);
    if (!a) return true;
    return a === token.key;
  }
  if (token.kind === 'font') {
    const first = resolved.split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase();
    if (!first || /^(inherit|initial|unset|var\()/.test(first)) return true;
    return first === String(token.key || '').toLowerCase();
  }
  return true;
}

// ---- source maps ---------------------------------------------------------

// Maps are read in a context of their own: installSafetyNets closes any other
// page that opens beside the capture page, and this keeps the same guard.
async function fetchMapText(context, mapUrl, limits, status = null) {
  const data = readDataUrlMap(mapUrl);
  if (data !== null) return data.length <= limits.maxMapBytes ? data : null;
  if (!/^https?:/i.test(mapUrl)) return null;
  const page = await context.newPage();
  try {
    const resp = await page.goto(mapUrl, { waitUntil: 'commit', timeout: limits.mapTimeoutMs });
    if (!resp || resp.status() !== 200) { if (status) status.code = resp ? resp.status() : 0; return null; }
    const len = Number(resp.headers()['content-length'] || 0);
    if (len > limits.maxMapBytes) return null;
    const text = await withDeadline(resp.text(), limits.mapTimeoutMs, null);
    return text && text.length <= limits.maxMapBytes ? text : null;
  } catch { return null; } finally {
    await page.close().catch(() => {});
  }
}

/**
 * Add `file.original = { source, line }` to locations whose stylesheet has a
 * public source map. `maps` is a Map of styleSheetId -> parsed map.
 */
export function applySourceMaps(locations, maps) {
  let mapped = 0;
  for (const loc of locations) {
    const map = maps.get(loc.sheetId);
    if (!map || loc.genLine === undefined) continue;
    const pos = originalPositionFor(map, loc.genLine, loc.genColumn);
    if (pos) { loc.original = { source: pos.source, line: pos.line, column: pos.column + 1 }; mapped++; }
  }
  return mapped;
}

// ---- capture -------------------------------------------------------------

const ATTR = 'data-dl-pv';

/**
 * @param url
 * @param options  session options plus tokens (from tokensFromDesign), limits.
 * @returns { version, url, capturedAt, tokens, sheets, usage, errors }
 */
export async function captureProvenance(url, options = {}) {
  const limits = { ...PROVENANCE_LIMITS, ...(options.limits || {}) };
  const started = Date.now();
  const counters = { blockedRequests: 0, blockedNavigations: 0, dialogsDismissed: 0, popupsClosed: 0 };
  const errors = [];
  const headers = new Map();
  const locations = [];
  const session = await openSession({ ...options, url });
  let result = [];
  const sheetNotes = new Map();
  let nodesRead = 0;
  let mapsFetched = 0;
  let finalUrl = null;
  let cssMode = null;
  try {
    // The CSS agent is normally switched on after the load: switched on
    // before, every CSS.getMatchedStylesForNode on github.com took 1 to 10
    // seconds instead of 0.25. But with every request intercepted (the safety
    // nets and the hosted guard route them all), Chromium can keep no text
    // for a sheet, and then an agent switched on late sees neither the sheet
    // nor source ranges for its rules (gov.uk). When that happens the page is
    // loaded once more with the agent on from the start.
    const open = async (early) => {
      const context = await session.newContext({ viewport: { width: 1440, height: 900 }, ...(options.userAgent && { userAgent: options.userAgent }) });
      const page = await context.newPage();
      const nets = await installSafetyNets(page, url, counters, { initialRedirects: 2 });
      if (typeof options.beforeLoad === 'function') await options.beforeLoad(page);
      const cdp = await context.newCDPSession(page);
      cdp.on('CSS.styleSheetAdded', (e) => headers.set(e.header.styleSheetId, e.header));
      if (early) { await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); }
      await loadAndSettle(page, url);
      await page.waitForTimeout(300);
      nets.loaded();
      if (!early) { await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); }
      return { context, page, cdp };
    };
    // Do the author rules on a few common elements come with source ranges?
    const textKept = async (cdp) => {
      try {
        const { root: r } = await cdp.send('DOM.getDocument', { depth: 0 });
        let author = 0;
        for (const sel of ['body', 'h1', 'a', 'p', 'button']) {
          const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: r.nodeId, selector: sel }).catch(() => ({}));
          if (!nodeId) continue;
          const m = await cdp.send('CSS.getMatchedStylesForNode', { nodeId });
          for (const x of m.matchedCSSRules || []) {
            if (x.rule.origin === 'user-agent' || !x.rule.style?.cssProperties?.length) continue;
            author++;
            if (!x.rule.style.cssProperties.some((q) => q.range)) return false;
          }
          if (author >= 3) break;
        }
        return true;
      } catch { return true; }
    };
    let opened = await open(false);
    let mode = 'late';
    if (!/^chrome-error:/.test(opened.page.url()) && !(await textKept(opened.cdp)) && Date.now() - started < limits.totalMs / 2) {
      await opened.context.close().catch(() => {});
      headers.clear();
      opened = await open(true);
      mode = 'early';
    }
    const { context, page, cdp } = opened;
    cssMode = mode;
    if (page.url() !== url) finalUrl = page.url();
    if (/^chrome-error:/.test(page.url())) throw new Error('the page could not be shown: it navigated away while loading (a form post or a blocked redirect)');
    // amazon.com and airbnb.com sometimes answer with a near-empty holding page
    // that only fills in after a POST (a bot check, a country hand-off). The
    // capture never sends one, so say so instead of returning nothing.
    const { elements, text } = await page.evaluate(() => ({
      elements: document.body ? document.body.querySelectorAll('*').length : 0,
      text: document.body ? document.body.innerText.trim().length : 0,
    })).catch(() => ({ elements: 0, text: 0 }));
    if (elements < 25 && text < 20) {
      errors.push({ stage: 'page', error: `the page rendered almost nothing (${elements} elements): it is probably a holding page that waits for a request the capture does not send (a bot check or a POST hand-off)` });
    }

    const explicit = (options.tokens || []).map((t) => (t.kind === 'color' ? { ...t, key: colorKey(t.value) } : t)).filter((t) => t.kind !== 'color' || t.key);
    const scan = await page.evaluate(scanTokens, { attr: ATTR, explicit, caps: { reps: limits.repsPerToken, nodes: limits.maxNodes, tokens: limits.maxTokens } });
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });

    const matchedByNode = new Map();
    const matchedFor = async (i) => {
      if (matchedByNode.has(i)) return matchedByNode.get(i);
      let m = null;
      try {
        const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[${ATTR}="${i}"]` });
        if (nodeId) { m = await cdp.send('CSS.getMatchedStylesForNode', { nodeId }); nodesRead++; }
      } catch { m = null; }
      matchedByNode.set(i, m);
      return m;
    };
    const pending = [];
    const locate = (sheetId, range, want) => {
      const header = headers.get(sheetId);
      if (!range && header && want) {
        // Filled in once the sheet's text has been read.
        const entry = { url: header.sourceURL || finalUrl || url, inline: !header.sourceURL, line: null, column: null, sheetId, located: 'text search' };
        pending.push({ entry, header, want });
        locations.push(entry);
        return entry;
      }
      const loc = locateRange(header, range, finalUrl || url);
      if (!loc) return null;
      const entry = { ...loc, sheetId };
      locations.push(entry);
      return entry;
    };

    const deadline = started + limits.totalMs;
    for (const token of scan.tokens) {
      if (Date.now() > deadline - limits.mapReserveMs) { errors.push({ stage: 'tokens', error: 'time cap' }); break; }
      const prop = ROLE_PROP[token.role] || 'color';
      const explanations = [];
      for (const i of token.reps) {
        const matched = await matchedFor(i);
        if (!matched) continue;
        const ex = explainProperty(prop, matched, { locate, maxOverridden: limits.maxOverridden });
        if (ex && explanationAgrees(token, ex)) explanations.push(ex);
      }
      if (!explanations.length) continue;
      const display = token.kind === 'color' ? (rgbToHexText(token.value) || token.value) : token.value;
      result.push(mergeExplanations({ ...token, prop, display }, explanations));
    }

    // Rules that came without a range: read the sheet's text and find them.
    if (pending.length) {
      const texts = new Map();
      const textOf = async (h) => {
        if (texts.has(h.styleSheetId)) return texts.get(h.styleSheetId);
        let text = await cdp.send('CSS.getStyleSheetText', { styleSheetId: h.styleSheetId }).then((r) => r.text).catch(() => '');
        if (!text && h.sourceURL && /^https?:/.test(h.sourceURL) && Date.now() < deadline + 8000) {
          // Same page, same guard: a GET for the file the page already loaded.
          text = await withDeadline(page.evaluate(async (u) => { try { const r = await fetch(u, { credentials: 'omit' }); return r.ok ? (await r.text()).slice(0, 4_000_000) : ''; } catch { return ''; } }, h.sourceURL), 6000, '');
        }
        texts.set(h.styleSheetId, text || '');
        return text || '';
      };
      for (const p of pending) {
        const text = await textOf(p.header);
        const pos = findDeclaration(text, p.want);
        if (!pos) { p.entry.located = 'not found in the sheet'; continue; }
        const loc = locateRange(p.header, { startLine: pos.startLine, startColumn: pos.startColumn }, finalUrl || url);
        Object.assign(p.entry, loc);
      }
    }

    // Source maps, only for sheets that actually hold a winning rule.
    const wanted = [...new Set(locations.map((l) => l.sheetId))];
    const maps = new Map();
    let mapContext = null;
    for (const sheetId of wanted) {
      const h = headers.get(sheetId);
      const note = { url: h?.sourceURL || (h?.isConstructed ? '(constructed)' : url), inline: !h?.sourceURL, sourceMap: h?.sourceMapURL ? 'declared' : 'none' };
      sheetNotes.set(sheetId, note);
      if (!h?.sourceMapURL || mapsFetched >= limits.maxMaps || Date.now() > deadline) continue;
      const mapUrl = resolveMapUrl(h.sourceMapURL, h.sourceURL, url);
      if (!mapUrl) { note.sourceMap = 'bad url'; continue; }
      mapsFetched++;
      if (!mapContext && !readDataUrlMap(mapUrl)) mapContext = await session.newContext({});
      const status = { code: null };
      const text = await fetchMapText(mapContext, mapUrl, limits, status);
      const parsed = text ? parseSourceMap(text) : null;
      if (parsed) { maps.set(sheetId, parsed); note.sourceMap = 'mapped'; note.sources = parsed.sources.length; } else {
        note.sourceMap = 'unavailable';
        note.mapUrl = mapUrl.startsWith('data:') ? 'inline' : mapUrl;
        // Declared but not public: the reason a team can act on.
        note.mapProblem = status.code ? `the map is declared but the server answers ${status.code}` : text ? 'the map could not be parsed' : 'the map could not be fetched';
      }
    }
    await mapContext?.close().catch(() => {});
    applySourceMaps(locations, maps);
    // The sheet id and generated position are bookkeeping, not output.
    for (const l of locations) { delete l.sheetId; delete l.genLine; delete l.genColumn; }
    await context.close().catch(() => {});
  } catch (err) {
    errors.push({ stage: 'page', error: String(err?.message || err).slice(0, 200) });
    if (!result.length) throw err;
  } finally {
    await session.close();
  }

  return {
    version: 1,
    url,
    ...(finalUrl && { finalUrl }),
    capturedAt: new Date().toISOString(),
    tokens: result,
    sheets: [...sheetNotes.values()],
    usage: { ...counters, nodes: nodesRead, mapsFetched, cssAgent: cssMode, ms: Date.now() - started },
    errors,
  };
}
