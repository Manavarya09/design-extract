// Brand rules: the workspace's single source of truth for "on brand".
//
// Generated from a Vault snapshot (and, when chosen, a tuned token system from
// `designlang rebuild`), then edited by people in the rules editor. Everything
// downstream reads the rules, not the snapshot: the MCP tools, the PR check,
// the fix commit and the live-site drift score.
//
// The snapshot came from a third-party website and the rules end up in coding
// agents' context, so every field is typed and validated: hex by regex,
// numbers by range, font names by the strict pattern from src/check/system.js,
// CSS variable names by an allow-list pattern. Free text exists only in the
// logo notes, which are typed by a workspace admin, stripped of control
// characters and length-capped.

import {
  sanitizeSnapshot, systemFromBrand, emptySystem, safeHex, safeNumber, safeFontName, safeHost, safeIsoDate,
} from '../../../src/check/system.js';
import { deltaE } from '../../../src/check/color.js';
import { stripControl } from '../../../src/check/text.js';

export const RULES_VERSION = 1;
export const RULE_LIMITS = { palette: 48, fonts: 8, scale: 32, banned: 40, notes: 10, noteChars: 200 };
export const STRICTNESS = ['warn', 'block'];

const VAR_RE = /^--[a-z][a-z0-9-]{0,47}$/;
const ROLE_RE = /^[a-z][a-z0-9-]{0,23}$/;
const safeVar = (v) => (typeof v === 'string' && VAR_RE.test(v) ? v : null);
const safeRole = (v) => (typeof v === 'string' && ROLE_RE.test(v) ? v : null);
const list = (v, cap) => (Array.isArray(v) ? v.slice(0, cap) : []);

// Semantic names from a rebuilt system that are worth offering as brand colours.
const TUNED_ROLES = [
  'primary', 'primary-hover', 'primary-subtle', 'on-primary', 'accent', 'accent-hover', 'on-accent',
  'bg', 'surface', 'surface-muted', 'text', 'text-muted', 'border', 'border-strong',
  'success', 'warning', 'danger', 'info',
];

function addUnique(arr, keyFn, entry, cap) {
  if (arr.length >= cap) return;
  const k = keyFn(entry);
  const found = arr.find((e) => keyFn(e) === k);
  if (found) { for (const [key, v] of Object.entries(entry)) if (found[key] == null && v != null) found[key] = v; return; }
  arr.push(entry);
}

const pxOf = (s) => {
  const m = /^(-?\d+(?:\.\d+)?)(px|rem)$/.exec(String(s || '').trim());
  return m ? (m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1])) : null;
};

/** Rules from a rebuilt (tuned) token system: semantic names become the CSS variables. */
function fromTuned(tuned, rules) {
  const light = tuned?.resolved?.light || {};
  for (const role of TUNED_ROLES) {
    const hex = safeHex(light[role]);
    if (hex) addUnique(rules.palette, (e) => e.hex, { hex, role, cssVar: `--${role}` }, RULE_LIMITS.palette);
  }
  const p = tuned?.primitives || {};
  for (const [k, v] of Object.entries(p.space || {})) {
    const px = safeNumber(pxOf(v), 0, 512);
    if (px && /^[a-z0-9]{1,4}$/.test(k)) addUnique(rules.spacing, (e) => e.px, { px, cssVar: `--space-${k}` }, RULE_LIMITS.scale);
  }
  for (const [k, v] of Object.entries(p.fontSize || {})) {
    const px = safeNumber(pxOf(v), 4, 256);
    if (px && /^[a-z0-9]{1,4}$/.test(k)) addUnique(rules.typography.sizes, (e) => e.px, { px, cssVar: `--font-size-${k}` }, RULE_LIMITS.scale);
  }
  for (const [k, v] of Object.entries(p.radius || {})) {
    const px = safeNumber(pxOf(v), 0, 9999);
    if (px != null && /^[a-z0-9]{1,6}$/.test(k)) addUnique(rules.radii, (e) => e.px, { px: Math.min(px, 999), cssVar: `--radius-${k}` }, RULE_LIMITS.scale);
  }
  for (const [k, v] of Object.entries(p.fontFamily || {})) {
    const family = safeFontName(Array.isArray(v) ? v[0] : String(v || '').split(',')[0]);
    if (family && /^[a-z]{1,12}$/.test(k)) addUnique(rules.typography.families, (e) => e.family.toLowerCase(), { family, role: k, cssVar: `--font-${k}` }, RULE_LIMITS.fonts);
  }
}

/**
 * generateRules({ snapshot, tuned?, bundle?, source? }) -> rules
 *   snapshot: canonical snapshot (schema v1) of the brand's site
 *   tuned:    a system from src/rebuild buildSystem(), when the brand has one
 *   bundle:   the Vault export bundle ({ cssVars, tailwindV4 }), for real variable names
 */
export function generateRules({ snapshot, tuned = null, bundle = null, source = {} } = {}) {
  const brand = sanitizeSnapshot(snapshot);
  const rules = emptyRules();
  rules.source = {
    host: brand.host,
    capturedAt: brand.capturedAt,
    snapshotId: typeof source.snapshotId === 'string' ? source.snapshotId : null,
    systemId: typeof source.systemId === 'string' ? source.systemId : null,
    tuned: !!tuned,
  };

  if (tuned) fromTuned(tuned, rules);

  // The measured system fills whatever the tuned one did not set.
  const system = systemFromBrand(brand, {
    cssVars: typeof bundle?.cssVars === 'string' ? bundle.cssVars.slice(0, 200_000) : '',
    tailwindTheme: '',
  });
  const shareOf = new Map(brand.colors.map((c) => [c.hex, c.share]));
  const measured = system.colors
    .map((c) => ({ ...c, share: shareOf.get(c.hex) ?? (c.role ? 1 : 0) }))
    .filter((c) => c.role || c.share >= 0.005)
    .sort((a, b) => Number(!!b.role) - Number(!!a.role) || b.share - a.share)
    .slice(0, 16);
  for (const c of measured) {
    // Skip a measured colour that a tuned token already covers (within 2 dE).
    if (rules.source.tuned && rules.palette.some((p) => deltaE(p.hex, c.hex) < 2)) continue;
    addUnique(rules.palette, (e) => e.hex, { hex: c.hex, role: safeRole(c.role), cssVar: safeVar(c.cssVar) }, RULE_LIMITS.palette);
  }

  if (!rules.typography.families.length) {
    for (const f of system.fonts) addUnique(rules.typography.families, (e) => e.family.toLowerCase(), { family: f.family, role: safeRole(f.role), cssVar: safeVar(f.cssVar) }, RULE_LIMITS.fonts);
  }
  if (!rules.typography.sizes.length) for (const s of system.sizes) addUnique(rules.typography.sizes, (e) => e.px, { px: s.px, cssVar: safeVar(s.cssVar) }, RULE_LIMITS.scale);
  if (!rules.spacing.length) for (const s of system.spacing) if (s.px >= 2) addUnique(rules.spacing, (e) => e.px, { px: s.px, cssVar: safeVar(s.cssVar) }, RULE_LIMITS.scale);
  if (!rules.radii.length) for (const r of system.radii) addUnique(rules.radii, (e) => e.px, { px: r.px, cssVar: safeVar(r.cssVar) }, RULE_LIMITS.scale);
  for (const d of system.durations) addUnique(rules.durations, (e) => e.ms, { ms: d.ms, cssVar: safeVar(d.cssVar) }, RULE_LIMITS.scale);

  for (const k of ['spacing', 'radii', 'durations']) rules[k].sort((a, b) => (a.px ?? a.ms) - (b.px ?? b.ms));
  rules.typography.sizes.sort((a, b) => a.px - b.px);

  // Logo defaults: fixed wording, nothing from the site.
  const primary = rules.palette.find((c) => c.role === 'primary')?.hex || null;
  rules.logo = {
    minWidthPx: 24,
    clearSpace: 'Keep clear space around the logo equal to the height of its mark.',
    colors: [primary, '#ffffff', '#000000'].filter(Boolean),
    notes: ['Do not stretch, rotate, recolour or add effects to the logo.', 'Use the logo file from the brand kit; never redraw it.'],
  };
  rules.generatedAt = new Date().toISOString();
  return rules;
}

export function emptyRules() {
  return {
    v: RULES_VERSION,
    source: { host: null, capturedAt: null, snapshotId: null, systemId: null, tuned: false },
    palette: [],
    typography: { families: [], sizes: [] },
    spacing: [],
    radii: [],
    durations: [],
    banned: [],
    tolerance: 10,
    logo: { minWidthPx: 24, clearSpace: '', colors: [], notes: [] },
    generatedAt: null,
    editedAt: null,
  };
}

const note = (s, max = RULE_LIMITS.noteChars) => stripControl(String(s ?? '')).replace(/\s+/g, ' ').trim().slice(0, max);

/** Re-validate rules from the editor or the database. Unknown keys are dropped. */
export function sanitizeRules(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out = emptyRules();
  const src = r.source && typeof r.source === 'object' ? r.source : {};
  const uuidOrNull = (v) => (typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null);
  out.source = {
    host: safeHost(src.host) || null,
    capturedAt: safeIsoDate(src.capturedAt),
    snapshotId: uuidOrNull(src.snapshotId),
    systemId: uuidOrNull(src.systemId),
    tuned: src.tuned === true,
  };
  for (const c of list(r.palette, RULE_LIMITS.palette)) {
    const hex = safeHex(c?.hex);
    if (hex) addUnique(out.palette, (e) => e.hex, { hex, role: safeRole(c.role), cssVar: safeVar(c.cssVar) }, RULE_LIMITS.palette);
  }
  const t = r.typography && typeof r.typography === 'object' ? r.typography : {};
  for (const f of list(t.families, RULE_LIMITS.fonts)) {
    const family = safeFontName(f?.family);
    if (family) addUnique(out.typography.families, (e) => e.family.toLowerCase(), { family, role: safeRole(f.role), cssVar: safeVar(f.cssVar) }, RULE_LIMITS.fonts);
  }
  const scale = (arr, key, lo, hi) => {
    const res = [];
    for (const e of list(arr, RULE_LIMITS.scale)) {
      const n = safeNumber(typeof e === 'number' ? e : e?.[key], lo, hi);
      if (n != null) addUnique(res, (x) => x[key], { [key]: n, cssVar: safeVar(e?.cssVar) }, RULE_LIMITS.scale);
    }
    return res.sort((a, b) => a[key] - b[key]);
  };
  out.typography.sizes = scale(t.sizes, 'px', 4, 256);
  out.spacing = scale(r.spacing, 'px', 0, 512);
  out.radii = scale(r.radii, 'px', 0, 999);
  out.durations = scale(r.durations, 'ms', 1, 20000);
  for (const b of list(r.banned, RULE_LIMITS.banned)) {
    const hex = safeHex(b?.value);
    const family = hex ? null : safeFontName(b?.value);
    if (!hex && !family) continue;
    addUnique(out.banned, (e) => e.value.toLowerCase(), { value: hex || family, kind: hex ? 'color' : 'font', reason: note(b?.reason, 120) }, RULE_LIMITS.banned);
  }
  // A banned colour cannot also be in the palette.
  const bannedHex = new Set(out.banned.filter((b) => b.kind === 'color').map((b) => b.value));
  out.palette = out.palette.filter((c) => !bannedHex.has(c.hex));
  out.tolerance = safeNumber(r.tolerance, 1, 30) ?? 10;
  const logo = r.logo && typeof r.logo === 'object' ? r.logo : {};
  out.logo = {
    minWidthPx: safeNumber(logo.minWidthPx, 8, 1000) ?? 24,
    clearSpace: note(logo.clearSpace),
    colors: list(logo.colors, 8).map(safeHex).filter(Boolean),
    notes: list(logo.notes, RULE_LIMITS.notes).map((n) => note(n)).filter(Boolean),
  };
  out.generatedAt = safeIsoDate(r.generatedAt);
  out.editedAt = safeIsoDate(r.editedAt);
  return out;
}

/**
 * The Brand Check system the rules describe (for src/check checkSource).
 * assignVars: give every entry a variable name (the ones get_tokens emits), for
 * agents that will paste the token file. Off for PR fix commits, which only
 * ever write variables the brand really defines.
 */
export function systemFromRules(rules, { assignVars = false } = {}) {
  const s = emptySystem();
  const v = (e, i, prefix, key) => e.cssVar || (assignVars ? (key ? `--${prefix}-${e[key]}` : varFor(e, i, prefix)) : null);
  rules.palette.forEach((c, i) => s.colors.push({ hex: c.hex, name: c.role ? `color.${c.role}`.replace(/-/g, '.') : null, role: c.role, cssVar: v(c, i, 'color'), tw: null }));
  rules.typography.families.forEach((f, i) => s.fonts.push({ family: f.family, role: f.role, cssVar: f.cssVar || (assignVars ? `--font-${f.role || i + 1}` : null), name: null }));
  s.sizes = rules.typography.sizes.map((e, i) => ({ px: e.px, cssVar: v(e, i, 'font-size', 'px'), name: null }));
  s.spacing = rules.spacing.map((e, i) => ({ px: e.px, cssVar: v(e, i, 'space', 'px'), name: null }));
  s.radii = rules.radii.map((e, i) => ({ px: e.px, cssVar: v(e, i, 'radius', 'px'), name: null }));
  s.durations = rules.durations.map((e, i) => ({ ms: e.ms, cssVar: v(e, i, 'duration', 'ms'), name: null }));
  return s;
}

/** Counts for the UI and get_brand. */
export function rulesCounts(rules) {
  return {
    colors: rules.palette.length, fonts: rules.typography.families.length, fontSizes: rules.typography.sizes.length,
    spacing: rules.spacing.length, radii: rules.radii.length, durations: rules.durations.length, banned: rules.banned.length,
  };
}

/** A stable CSS variable name for a palette entry with none. */
export function varFor(entry, i, prefix = 'color') {
  if (entry.cssVar) return entry.cssVar;
  if (entry.role) return `--${prefix}-${entry.role}`;
  return `--${prefix}-${i + 1}`;
}
