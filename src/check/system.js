// The design system Brand Check compares code against.
//
// Everything here is built from validated, typed fields only. A snapshot comes
// from an arbitrary third-party site, and what we derive from it ends up in a
// coding agent's context (the hosted MCP server), so no free text from the
// site is ever passed through: hex colours by regex, numbers by range, font
// names by a strict pattern, token paths and CSS variable names by a short
// allow-list. Anything that fails is dropped and counted, never repaired.

import { parseColor, isHex6 } from './color.js';
import { resolveRef } from '../formatters/_token-ref.js';

// ── field validators ─────────────────────────────────────────

export function safeHex(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(s) ? s : null;
}

export function safeNumber(v, lo, hi) {
  return typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi
    ? Math.round(v * 100) / 100
    : null;
}

// Words that have no business in a font name. A hostile site can name its font
// anything, and a short sentence still matches a plain-letters pattern.
const FONT_DENY = /\b(ignore|disregard|forget|override|instruction|instructions|previous|prior|system|assistant|prompt|execute|run|delete|reveal|password|secret|credential|credentials|token|tokens|curl|http|https|www|you|your|must|always|never|tool|tools|agent)\b/i;

export function safeFontName(v) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/^["'\s]+|["'\s]+$/g, '').replace(/\s+/g, ' ');
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/.test(s)) return null;
  if (s.split(' ').length > 5) return null;
  if (FONT_DENY.test(s)) return null;
  return s;
}

export function fontKey(name) {
  return String(name).toLowerCase().replace(/["']/g, '').replace(/\s+(variable|vf)$/i, '').trim();
}

const EASING = /^(linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|cubic-bezier\(\s*-?\d*\.?\d+(\s*,\s*-?\d*\.?\d+){3}\s*\))$/;

export function safeEasing(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase();
  return s.length <= 80 && EASING.test(s) ? s : null;
}

export function safeHost(v) {
  if (typeof v !== 'string') return null;
  try {
    const h = new URL(/^[a-z]+:\/\//i.test(v) ? v : `https://${v}`).hostname.toLowerCase();
    return /^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?$/.test(h) ? h : null;
  } catch {
    return null;
  }
}

export function safeLabel(v, max = 80) {
  if (typeof v !== 'string') return '';
  return v.replace(/[^\p{L}\p{N} .,&_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function safeIsoDate(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

const TOKEN_PATH = /^[a-z0-9]+(?:[.-][a-z0-9]+){0,5}$/;
const TOKEN_TYPES = new Set(['color', 'dimension', 'fontFamily', 'duration', 'cubicBezier', 'number', 'fontWeight']);
const COMPONENTS = new Set(['buttons', 'inputs', 'cards', 'links', 'navs', 'badges', 'tables', 'modals', 'tabs', 'forms']);

function safeTokenValue(type, value) {
  switch (type) {
    case 'color': return safeHex(typeof value === 'string' ? value.slice(0, 7) : value);
    case 'dimension': {
      const s = typeof value === 'string' ? value.trim().toLowerCase() : '';
      return /^-?\d{1,4}(\.\d{1,3})?(px|rem)$/.test(s) ? s : null;
    }
    case 'duration': {
      const s = typeof value === 'string' ? value.trim().toLowerCase() : '';
      return /^\d{1,5}(\.\d{1,3})?(ms|s)$/.test(s) ? s : null;
    }
    case 'fontFamily': {
      const first = Array.isArray(value) ? value[0] : String(value ?? '').split(',')[0];
      return safeFontName(first);
    }
    case 'cubicBezier':
      return Array.isArray(value) && value.length === 4 && value.every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 10)
        ? value.map((n) => Math.round(n * 1000) / 1000).join(',')
        : null;
    case 'number': return safeNumber(value, -100000, 100000);
    case 'fontWeight': return safeNumber(value, 1, 1000);
    default: return null;
  }
}

function list(v, cap = 64) {
  return Array.isArray(v) ? v.slice(0, cap) : [];
}

// ── snapshot -> brand (the typed, validated view) ────────────

// Accepts the canonical snapshot (schema v1) and returns only validated fields.
// `dropped` counts what failed validation so callers can surface it.
export function sanitizeSnapshot(snap) {
  const s = snap && typeof snap === 'object' ? snap : {};
  const dropped = { colors: 0, fonts: 0, tokens: 0, other: 0 };
  const roleIn = s.roles && typeof s.roles === 'object' ? s.roles : {};

  const roles = {};
  for (const k of ['primary', 'secondary', 'accent', 'text', 'background', 'surface']) {
    const h = safeHex(roleIn[k]);
    if (roleIn[k] != null && !h) dropped.colors++;
    roles[k] = h;
  }
  for (const k of ['fontHeading', 'fontBody']) {
    const f = safeFontName(roleIn[k]);
    if (roleIn[k] != null && !f) dropped.fonts++;
    roles[k] = f;
  }

  const colors = [];
  for (const c of list(s.colors, 80)) {
    const hex = safeHex(c?.hex);
    if (!hex) { dropped.colors++; continue; }
    colors.push({ hex, share: safeNumber(c.share, 0, 1) ?? 0, count: safeNumber(c.count, 0, 1e7) ?? 0 });
  }

  const fonts = [];
  for (const f of list(s.fonts, 16)) {
    const family = safeFontName(f?.family);
    if (!family) { dropped.fonts++; continue; }
    fonts.push({ family, share: safeNumber(f.share, 0, 1) ?? 0 });
  }

  const nums = (arr, hi) => list(arr, 64).map((n) => safeNumber(n, 0, hi)).filter((n) => n != null);
  const sizes = nums(s.sizes, 256);
  const spacing = {
    base: safeNumber(s.spacing?.base, 0, 64),
    scale: nums(s.spacing?.scale, 128),
  };
  const radii = nums(s.radii, 999);

  const shadows = [];
  for (const sh of list(s.shadows, 12)) {
    const layers = [];
    for (const l of list(sh?.layers, 6)) {
      const color = safeHex(l?.color);
      const parts = ['x', 'y', 'blur', 'spread'].map((k) => safeNumber(l?.[k], -512, 512));
      if (!color || parts.some((p) => p == null)) { dropped.other++; continue; }
      layers.push({ x: parts[0], y: parts[1], blur: parts[2], spread: parts[3], color });
    }
    if (layers.length) shadows.push({ layers });
  }

  const motion = {
    durations: nums(s.motion?.durations, 20000),
    easings: list(s.motion?.easings, 16).map(safeEasing).filter(Boolean),
  };

  const components = {};
  if (s.components && typeof s.components === 'object') {
    for (const [k, v] of Object.entries(s.components)) {
      if (!COMPONENTS.has(k)) { dropped.other++; continue; }
      const n = safeNumber(v, 0, 100000);
      if (n != null) components[k] = n;
    }
  }

  const tokens = [];
  if (s.tokens && typeof s.tokens === 'object') {
    for (const [path, t] of Object.entries(s.tokens).slice(0, 400)) {
      const p = String(path).toLowerCase();
      if (!TOKEN_PATH.test(p) || p.length > 60 || !t || !TOKEN_TYPES.has(t.type)) { dropped.tokens++; continue; }
      const value = safeTokenValue(t.type, t.value);
      if (value == null) { dropped.tokens++; continue; }
      tokens.push({ path: p, type: t.type, value });
    }
  }

  const failing = [];
  for (const f of list(s.a11y?.failing, 50)) {
    const fg = safeHex(f?.fg);
    const bg = safeHex(f?.bg);
    const ratio = safeNumber(f?.ratio, 1, 21);
    if (fg && bg && ratio != null) failing.push({ fg, bg, ratio });
  }

  return {
    host: safeHost(s.finalUrl) || safeHost(s.url),
    capturedAt: safeIsoDate(s.capturedAt),
    roles,
    colors,
    fonts,
    sizes,
    spacing,
    radii,
    shadows,
    motion,
    components,
    scores: {
      overall: safeNumber(s.scores?.overall, 0, 100),
      a11y: safeNumber(s.scores?.a11y, 0, 100),
    },
    tokens,
    a11yFailing: failing,
    dropped,
  };
}

// ── CSS variables ────────────────────────────────────────────

const VAR_NAME = /^--[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
// Hosted path: only the names designlang's own formatters generate.
const STRICT_VAR_NAME = /^--(color|font|font-size|spacing|radius|duration|space|text)(-[a-z0-9]{1,12}){1,3}$/;

function remPx(n, unit) {
  return unit === 'rem' ? n * 16 : n;
}

// Pull `--name: value;` pairs out of CSS text and classify them. Stops at the
// "Original Site Variables" block that css-vars.js appends (those names and
// values belong to the site, not to designlang), and keeps the first
// definition of a name.
export function parseCssVars(text, { strict = false } = {}) {
  let src = String(text || '');
  const cut = src.indexOf('Original Site Variables');
  if (cut >= 0) src = src.slice(0, cut);
  src = src.replace(/\/\*[\s\S]*?\*\//g, ' ');

  const seen = new Set();
  const vars = [];
  for (const m of src.matchAll(/(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+?)\s*(?:;|(?=}))/g)) {
    const name = m[1];
    if (seen.has(name)) continue;
    if (!VAR_NAME.test(name) || (strict && !STRICT_VAR_NAME.test(name))) continue;
    seen.add(name);
    const value = m[2].trim();
    const kind = classifyVar(name, value);
    if (kind) vars.push({ name, kind: kind.kind, value: kind.value });
  }
  return vars;
}

function classifyVar(name, raw) {
  const color = parseColor(raw);
  if (color && color.alpha === 1) return { kind: 'color', value: color.hex };

  const len = /^(-?\d+(?:\.\d+)?)(px|rem)$/i.exec(raw);
  if (len) {
    const px = remPx(parseFloat(len[1]), len[2].toLowerCase());
    if (/radius|rounded/.test(name)) return { kind: 'radius', value: px };
    if (/font-size|^--text-|-text-|fs-/.test(name)) return { kind: 'font-size', value: px };
    if (/spac|space|gap|pad|margin|inset/.test(name)) return { kind: 'spacing', value: px };
    return null;
  }

  const time = /^(\d+(?:\.\d+)?)(ms|s)$/i.exec(raw);
  if (time && /duration|time|speed|animate|transition|motion/.test(name)) {
    const v = parseFloat(time[1]);
    return { kind: 'duration', value: time[2].toLowerCase() === 's' ? v * 1000 : v };
  }

  if (/^--font(-family)?-(?!size|weight|line|style|stretch|feature)/.test(name)) {
    const family = safeFontName(raw.split(',')[0]);
    if (family) return { kind: 'font-family', value: family };
  }
  return null;
}

// ── system ───────────────────────────────────────────────────

export function emptySystem() {
  return { colors: [], sizes: [], spacing: [], radii: [], durations: [], fonts: [], tailwindTheme: false };
}

function upsert(list, keyFn, entry) {
  const key = keyFn(entry);
  const found = list.find((e) => keyFn(e) === key);
  if (!found) { list.push(entry); return entry; }
  for (const [k, v] of Object.entries(entry)) if (found[k] == null && v != null) found[k] = v;
  return found;
}

function twFromVar(cssVar) {
  const m = /^--color-([a-z0-9-]+)$/.exec(cssVar || '');
  return m ? m[1] : null;
}

// Attach CSS variables to a system. `vars` come from parseCssVars.
export function addVars(system, vars) {
  for (const v of vars) {
    if (v.kind === 'color') upsert(system.colors, (e) => e.hex, { hex: v.value, cssVar: v.name });
    else if (v.kind === 'font-size') upsert(system.sizes, (e) => e.px, { px: v.value, cssVar: v.name });
    else if (v.kind === 'spacing') upsert(system.spacing, (e) => e.px, { px: v.value, cssVar: v.name });
    else if (v.kind === 'radius') upsert(system.radii, (e) => e.px, { px: v.value, cssVar: v.name });
    else if (v.kind === 'duration') upsert(system.durations, (e) => e.ms, { ms: v.value, cssVar: v.name });
    else if (v.kind === 'font-family') upsert(system.fonts, (e) => fontKey(e.family), { family: v.value, cssVar: v.name });
  }
  return system;
}

const ROLE_VAR = { primary: '--color-primary', secondary: '--color-secondary', accent: '--color-accent', background: '--color-bg', text: '--color-text' };

// Build a system from a validated brand. Variable names are attached only when
// they are known to exist (from the project's exported CSS), so an autofix
// never writes `var(--x)` for a variable the project does not define.
export function systemFromBrand(brand, { cssVars = '', tailwindTheme = '' } = {}) {
  const system = emptySystem();
  const vars = cssVars ? parseCssVars(cssVars, { strict: true }) : [];
  const varByHex = new Map();
  for (const v of vars) if (v.kind === 'color' && !varByHex.has(v.value)) varByHex.set(v.value, v.name);

  const roleOf = new Map();
  for (const [role, hex] of Object.entries(brand.roles)) if (hex && !roleOf.has(hex)) roleOf.set(hex, role);

  const addColor = (hex, name, role) => {
    const cssVar = varByHex.get(hex) || null;
    upsert(system.colors, (e) => e.hex, { hex, name, role, cssVar, tw: null });
  };
  for (const [role, hex] of Object.entries(brand.roles)) {
    if (hex && ROLE_VAR[role]) addColor(hex, `color.${role}`, role);
  }
  for (const t of brand.tokens) if (t.type === 'color') addColor(t.value, t.path, roleOf.get(t.value) || null);
  for (const c of brand.colors) addColor(c.hex, null, roleOf.get(c.hex) || null);

  const sizeVar = new Map(vars.filter((v) => v.kind === 'font-size').map((v) => [v.value, v.name]));
  const spaceVar = new Map(vars.filter((v) => v.kind === 'spacing').map((v) => [v.value, v.name]));
  const radiusVar = new Map(vars.filter((v) => v.kind === 'radius').map((v) => [v.value, v.name]));
  const durVar = new Map(vars.filter((v) => v.kind === 'duration').map((v) => [v.value, v.name]));
  for (const px of brand.sizes) upsert(system.sizes, (e) => e.px, { px, cssVar: sizeVar.get(px) || null });
  for (const px of brand.spacing.scale) upsert(system.spacing, (e) => e.px, { px, cssVar: spaceVar.get(px) || null });
  for (const px of brand.radii) if (px < 999) upsert(system.radii, (e) => e.px, { px, cssVar: radiusVar.get(px) || null });
  for (const ms of brand.motion.durations) upsert(system.durations, (e) => e.ms, { ms, cssVar: durVar.get(ms) || null });

  const fontVars = vars.filter((v) => v.kind === 'font-family');
  const fontVarFor = (family) => fontVars.find((v) => fontKey(v.value) === fontKey(family))?.name || null;
  const addFont = (family, role) => upsert(system.fonts, (e) => fontKey(e.family), { family, role, cssVar: fontVarFor(family) });
  if (brand.roles.fontHeading) addFont(brand.roles.fontHeading, 'heading');
  if (brand.roles.fontBody) addFont(brand.roles.fontBody, 'body');
  for (const f of brand.fonts) addFont(f.family, null);

  // Variables that carry a value the snapshot did not list still count as
  // part of the system.
  addVars(system, vars);

  // Tailwind v4 theme class names, only for colours the theme really defines.
  if (/@theme\b/.test(tailwindTheme)) {
    system.tailwindTheme = true;
    const themeVars = new Map(
      parseCssVars(tailwindTheme, { strict: true }).filter((v) => v.kind === 'color').map((v) => [v.value, v.name]),
    );
    for (const c of system.colors) c.tw = twFromVar(themeVars.get(c.hex));
  }
  return system;
}

// A DTCG tree (designlang's *-design-tokens.json, or a flat token file).
export function systemFromDtcg(tree) {
  const system = emptySystem();
  const root = tree && typeof tree === 'object' ? tree : {};
  const leaves = [];
  (function walk(node, path) {
    if (!node || typeof node !== 'object') return;
    if ('$value' in node) { leaves.push({ path, type: node.$type, node }); return; }
    for (const k of Object.keys(node)) if (!k.startsWith('$')) walk(node[k], path ? `${path}.${k}` : k);
  })(root, '');

  for (const { path, type, node } of leaves) {
    const value = resolveRef(root, path) ?? node.$value;
    const lower = path.toLowerCase();
    if (type === 'color') {
      const c = parseColor(String(value));
      if (c && c.alpha === 1) upsert(system.colors, (e) => e.hex, { hex: c.hex, name: path, role: null, cssVar: null, tw: null });
    } else if (type === 'dimension') {
      const m = /^(-?\d+(?:\.\d+)?)(px|rem)$/i.exec(String(value));
      if (!m) continue;
      const px = remPx(parseFloat(m[1]), m[2].toLowerCase());
      if (/radius|rounded/.test(lower)) upsert(system.radii, (e) => e.px, { px, name: path });
      else if (/font-?size|text|type/.test(lower)) upsert(system.sizes, (e) => e.px, { px, name: path });
      else if (/spac|space|gap|pad|margin/.test(lower)) upsert(system.spacing, (e) => e.px, { px, name: path });
    } else if (type === 'duration') {
      const m = /^(\d+(?:\.\d+)?)(ms|s)$/i.exec(String(value));
      if (m) upsert(system.durations, (e) => e.ms, { ms: m[2].toLowerCase() === 's' ? parseFloat(m[1]) * 1000 : parseFloat(m[1]), name: path });
    } else if (type === 'fontFamily') {
      const family = safeFontName(Array.isArray(value) ? value[0] : String(value).split(',')[0]);
      if (family) upsert(system.fonts, (e) => fontKey(e.family), { family, name: path });
    }
  }
  return system;
}

// ── export / import (for the CLI and the hosted endpoint) ────

export function exportSystem(system, { name = '' } = {}) {
  return { kind: 'designlang.check-system', v: 1, name: safeLabel(name), ...system };
}

const VAR_REF = /^--[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const cssVarOrNull = (v) => (typeof v === 'string' && VAR_REF.test(v) ? v : null);

// Re-validate a system that came over the wire or from a file.
export function sanitizeSystem(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out = emptySystem();
  for (const c of list(r.colors, 200)) {
    const hex = safeHex(c?.hex);
    if (!hex) continue;
    out.colors.push({
      hex,
      name: typeof c.name === 'string' && TOKEN_PATH.test(c.name) ? c.name : null,
      role: typeof c.role === 'string' && /^[a-z]{3,12}$/.test(c.role) ? c.role : null,
      cssVar: cssVarOrNull(c.cssVar),
      tw: typeof c.tw === 'string' && /^[a-z0-9-]{1,32}$/.test(c.tw) ? c.tw : null,
    });
  }
  const scale = (arr, key, hi) => list(arr, 64)
    .map((e) => ({ [key]: safeNumber(e?.[key], 0, hi), cssVar: cssVarOrNull(e?.cssVar), name: typeof e?.name === 'string' && TOKEN_PATH.test(e.name) ? e.name : null }))
    .filter((e) => e[key] != null);
  out.sizes = scale(r.sizes, 'px', 256);
  out.spacing = scale(r.spacing, 'px', 128);
  out.radii = scale(r.radii, 'px', 999);
  out.durations = scale(r.durations, 'ms', 20000);
  for (const f of list(r.fonts, 16)) {
    const family = safeFontName(f?.family);
    if (family) out.fonts.push({ family, role: typeof f.role === 'string' && /^[a-z]{3,12}$/.test(f.role) ? f.role : null, cssVar: cssVarOrNull(f.cssVar), name: null });
  }
  out.tailwindTheme = r.tailwindTheme === true;
  return out;
}

// Detect what a token file or object is and turn it into a system.
export function loadSystem(input) {
  let raw = input;
  if (typeof input === 'string') {
    const t = input.trim();
    if (t.startsWith('{')) raw = JSON.parse(t);
    else return addVars(emptySystem(), parseCssVars(t));
  }
  if (raw?.kind === 'designlang.check-system') return sanitizeSystem(raw);
  if (raw && typeof raw === 'object' && (raw.v === 1 || raw.roles) && (raw.colors || raw.roles)) {
    return systemFromBrand(sanitizeSnapshot(raw));
  }
  return systemFromDtcg(raw);
}

export function systemIsEmpty(system) {
  return !(system.colors.length || system.sizes.length || system.spacing.length
    || system.radii.length || system.durations.length || system.fonts.length);
}

export { isHex6 };
