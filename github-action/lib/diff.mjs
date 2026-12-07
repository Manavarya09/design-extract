// Token diff and contrast checks for the Preview Gate. Pure: two DTCG trees
// in, a change list out. No network, no clock, no filesystem.
//
// Both trees can come from anywhere (a committed designlang tokens file, the
// hosted API, the local engine), so aliases are resolved before comparing:
// rewiring `{primitive.color.a}` to `{primitive.color.b}` only counts when the
// colour a token ends up with actually changes.

const RANK = { none: 0, patch: 1, minor: 2, major: 3 };
export const SEVERITIES = Object.keys(RANK);
export const rank = (s) => RANK[s] ?? 0;
export const maxSeverity = (list) => list.reduce((m, s) => (rank(s) > rank(m) ? s : m), 'none');

// ---- flatten and resolve ------------------------------------------------

const ALIAS = /^\{([^}]+)\}$/;

/** DTCG (or a legacy flat file) -> Map<path, { type, value }>. */
export function flattenTokens(tree) {
  const out = new Map();
  (function walk(node, path) {
    if (node === null || node === undefined) return;
    if (typeof node !== 'object') { out.set(path, { type: null, value: node }); return; }
    if ('$value' in node) { out.set(path, { type: node.$type || null, value: node.$value }); return; }
    if (Array.isArray(node)) { out.set(path, { type: null, value: JSON.stringify(node) }); return; }
    for (const k of Object.keys(node)) if (!k.startsWith('$')) walk(node[k], path ? `${path}.${k}` : k);
  })(tree, '');
  out.delete('');
  return out;
}

export function resolveToken(map, path, depth = 0) {
  const t = map.get(path);
  if (!t) return null;
  const m = typeof t.value === 'string' ? ALIAS.exec(t.value) : null;
  if (!m) return t;
  return depth > 8 ? null : resolveToken(map, m[1], depth + 1) || null;
}

// ---- colour maths -------------------------------------------------------

export function parseHex(v) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(String(v || '').trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lab([r, g, b]) {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIE76 colour difference between two hex colours, or null. */
export function deltaE(a, b) {
  const ra = parseHex(a);
  const rb = parseHex(b);
  if (!ra || !rb) return null;
  const [la, lb] = [lab(ra), lab(rb)];
  return Math.round(Math.sqrt(la.reduce((s, v, i) => s + (v - lb[i]) ** 2, 0)) * 10) / 10;
}

export function contrastRatio(fg, bg) {
  const lum = (rgb) => {
    const [r, g, b] = rgb.map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [a, b] = [parseHex(fg), parseHex(bg)];
  if (!a || !b) return null;
  const [hi, lo] = [Math.max(lum(a), lum(b)), Math.min(lum(a), lum(b))];
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

// ---- token diff ---------------------------------------------------------

export function groupOf(path, type) {
  const p = path.toLowerCase();
  if (type === 'color' || /(^|\.)colou?r(\.|$)/.test(p)) return 'Color';
  if (type === 'shadow' || /shadow|elevation/.test(p)) return 'Shadow';
  if (type === 'duration' || /motion|duration|easing/.test(p)) return 'Motion';
  if (/radius|rounded|border/.test(p)) return 'Shape';
  if (/spac|gap|pad|margin/.test(p)) return 'Spacing';
  if (type === 'fontFamily' || type === 'fontWeight' || type === 'typography' || /font|text|type|line/.test(p)) return 'Type';
  return 'Other';
}

const px = (v) => {
  const m = /^(-?\d+(?:\.\d+)?)(px|rem)$/.exec(String(v));
  return m ? parseFloat(m[1]) * (m[2] === 'rem' ? 16 : 1) : null;
};

function changedSeverity(path, type, from, to) {
  const semantic = path.startsWith('semantic.');
  const fh = typeof from === 'string' ? from : null;
  const th = typeof to === 'string' ? to : null;
  const dE = fh && th ? deltaE(fh, th) : null;
  if (dE !== null) {
    if (dE < 2.3) return { severity: 'patch', deltaE: dE };
    if (dE < 10) return { severity: 'minor', deltaE: dE };
    return { severity: semantic || /brand|primary|action/.test(path) ? 'major' : 'minor', deltaE: dE };
  }
  const [a, b] = [px(from), px(to)];
  if (a !== null && b !== null) {
    const rel = Math.abs(b - a) / Math.max(Math.abs(a), 1);
    if (Math.abs(b - a) <= 1) return { severity: 'patch' };
    return { severity: rel < 0.25 ? 'minor' : 'major' };
  }
  if (type === 'fontFamily' || /fontfamily|font-family/i.test(path)) return { severity: 'major' };
  return { severity: semantic ? 'major' : 'minor' };
}

/**
 * Compare two token trees. Returns
 *   { changes: [{ path, kind, type, group, from, to, severity, deltaE? }], counts, severity, groups }
 * sorted worst first. Value types are stringified for display and capped.
 */
export function diffTokens(baseTree, nextTree) {
  const a = flattenTokens(baseTree);
  const b = flattenTokens(nextTree);
  const shown = (v) => (v === undefined || v === null ? null : typeof v === 'object' ? JSON.stringify(v) : String(v));
  const changes = [];

  for (const [path, nt] of b) {
    const next = resolveToken(b, path) || nt;
    if (!a.has(path)) {
      changes.push({ path, kind: 'added', type: next.type, group: groupOf(path, next.type), from: null, to: shown(next.value), severity: 'patch' });
      continue;
    }
    const base = resolveToken(a, path) || a.get(path);
    const [fv, tv] = [shown(base.value), shown(next.value)];
    if (fv === tv) continue;
    const s = changedSeverity(path, next.type || base.type, base.value, next.value);
    changes.push({ path, kind: 'changed', type: next.type || base.type, group: groupOf(path, next.type || base.type), from: fv, to: tv, ...s });
  }
  for (const [path, bt] of a) {
    if (b.has(path)) continue;
    const base = resolveToken(a, path) || bt;
    changes.push({
      path, kind: 'removed', type: base.type, group: groupOf(path, base.type), from: shown(base.value), to: null,
      severity: path.startsWith('semantic.') ? 'major' : 'minor',
    });
  }

  changes.sort((x, y) => rank(y.severity) - rank(x.severity) || (x.path < y.path ? -1 : x.path > y.path ? 1 : 0));
  const counts = { changed: 0, added: 0, removed: 0, total: changes.length };
  const groups = {};
  for (const c of changes) {
    counts[c.kind]++;
    groups[c.group] ||= { changed: 0, added: 0, removed: 0 };
    groups[c.group][c.kind]++;
  }
  return { changes, counts, groups, severity: maxSeverity(changes.map((c) => c.severity)) };
}

// ---- contrast regressions ----------------------------------------------

/** Foreground/background pairs a token file defines: `x` with `onX`, and text.body on surface.default. */
export function contrastPairs(tree) {
  const map = flattenTokens(tree);
  const colour = (path) => {
    const t = resolveToken(map, path);
    return t && typeof t.value === 'string' && parseHex(t.value) ? t.value : null;
  };
  const pairs = new Map();
  for (const path of map.keys()) {
    const m = /^(.*)\.on([A-Z][A-Za-z0-9]*)$/.exec(path);
    if (!m) continue;
    const bgPath = `${m[1]}.${m[2][0].toLowerCase()}${m[2].slice(1)}`;
    const [fg, bg] = [colour(path), colour(bgPath)];
    if (fg && bg) pairs.set(`${bgPath} / ${path}`, { fg, bg });
  }
  for (const [fgPath, bgPath] of [['semantic.color.text.body', 'semantic.color.surface.default']]) {
    const [fg, bg] = [colour(fgPath), colour(bgPath)];
    if (fg && bg) pairs.set(`${bgPath} / ${fgPath}`, { fg, bg });
  }
  return pairs;
}

/**
 * Pairs that pass AA (4.5:1) in the baseline and fail now, or are new and
 * fail. `fixed` are pairs that failed before and pass now.
 */
export function contrastRegressions(baseTree, nextTree, { threshold = 4.5 } = {}) {
  const before = contrastPairs(baseTree);
  const after = contrastPairs(nextTree);
  const regressions = [];
  const fixed = [];
  let failingNow = 0;
  for (const [name, p] of after) {
    const ratio = contrastRatio(p.fg, p.bg);
    if (ratio === null) continue;
    const prev = before.get(name);
    const prevRatio = prev ? contrastRatio(prev.fg, prev.bg) : null;
    const fails = ratio < threshold;
    if (fails) failingNow++;
    if (fails && (prevRatio === null || prevRatio >= threshold)) regressions.push({ name, fg: p.fg, bg: p.bg, ratio, before: prevRatio });
    else if (!fails && prevRatio !== null && prevRatio < threshold) fixed.push({ name, fg: p.fg, bg: p.bg, ratio, before: prevRatio });
  }
  regressions.sort((x, y) => x.ratio - y.ratio);
  return { regressions, fixed, failingNow, pairs: after.size };
}
