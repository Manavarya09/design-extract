// Decide whether one literal is on the system, and if not, which token is
// nearest. Colours are matched in OKLab (dE), scales by absolute distance with
// the same tolerances the snapshot diff uses.

import { deltaE, contrastRatio } from './color.js';
import { fontKey } from './system.js';
import { remediateFailingPairs } from '../extractors/a11y-remediation.js';

export const DEFAULTS = {
  tolerance: 10, // dE below this is a near miss (warn); at or above, off-palette (error)
  exactDeltaE: 1, // dE below this counts as the token's own value
  contrast: true,
  allow: [], // hex colours that are allowed as-is (illustrations, one-offs)
  severity: {}, // { 'color/off-palette': 'warn', color: 'off' }
};

const SEVERITIES = new Set(['off', 'info', 'warn', 'error']);

export function resolveSeverity(rule, category, base, overrides = {}) {
  const o = overrides[rule] ?? overrides[category];
  return SEVERITIES.has(o) ? o : base;
}

const fmt = (n) => (Math.round(n * 10) / 10).toString();

function describe(entry, unit = '') {
  if (entry.cssVar) return `var(${entry.cssVar})`;
  if (entry.name) return entry.name;
  return `${entry.hex ?? entry.px ?? entry.ms}${unit}`;
}

// ── colour ───────────────────────────────────────────────────

export function nearestColor(system, hex) {
  let best = null;
  for (const entry of system.colors) {
    const dE = deltaE(hex, entry.hex);
    const named = entry.cssVar || entry.tw || entry.name ? 1 : 0;
    if (!best || dE < best.dE - 1e-9 || (Math.abs(dE - best.dE) < 1e-9 && named > best.named)) {
      best = { entry, dE, named };
    }
  }
  return best;
}

// Build the replacement text for a colour literal, or null when no safe one exists.
function colorReplacement(lit, entry) {
  if (lit.alpha < 1) return null; // a token cannot carry the literal's alpha
  if (lit.via === 'tailwind') {
    const { variants, important, util } = lit.tw;
    if (entry.tw) return { start: lit.tw.classStart, end: lit.tw.classEnd, text: `${variants}${important}${util}-${entry.tw}` };
    if (entry.cssVar) {
      const whole = lit.end - lit.start === lit.raw.length && /^(bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|accent|caret|shadow|divide|placeholder)/.test(util);
      return { start: lit.start, end: lit.end, text: `${whole ? 'color:' : ''}var(${entry.cssVar})` };
    }
    return { start: lit.start, end: lit.end, text: entry.hex };
  }
  return { start: lit.start, end: lit.end, text: entry.cssVar ? `var(${entry.cssVar})` : entry.hex };
}

function colorCheck(lit, system, opts) {
  if (!system.colors.length) return null;
  if (opts.allow.includes(lit.hex)) return { pass: true };
  // Black or white at partial alpha is an overlay or a shadow, not a brand colour.
  if (lit.alpha < 1 && (lit.hex === '#000000' || lit.hex === '#ffffff')) return { pass: true };
  if (lit.alpha < 1 && /shadow$/.test(lit.prop)) return { pass: true };
  const best = nearestColor(system, lit.hex);
  if (!best) return null;
  const { entry, dE } = best;
  const target = describe(entry);
  const named = !!(entry.cssVar || entry.tw || entry.name);

  if (dE < opts.exactDeltaE) {
    if (!named) return { pass: true };
    const rep = colorReplacement(lit, entry);
    // Without a real variable there is nothing to swap in: not a violation.
    if (!rep || rep.text.toLowerCase() === lit.raw.toLowerCase()) return { pass: true };
    return {
      rule: 'color/hardcoded-token', severity: 'info', confidence: 'exact',
      message: `${lit.raw} is the value of ${target}. Use the token.`,
      suggestion: { value: entry.hex, token: entry.name, cssVar: entry.cssVar, tw: entry.tw, deltaE: round(dE) },
      fix: rep,
    };
  }
  const near = dE < opts.tolerance;
  const shown = target === entry.hex ? entry.hex : `${target} (${entry.hex})`;
  return {
    rule: near ? 'color/near-miss' : 'color/off-palette',
    severity: near ? 'warn' : 'error',
    confidence: near ? 'near' : 'far',
    message: near
      ? `${lit.raw} is ${fmt(dE)} dE from ${shown}. Use the token.`
      : `${lit.raw} is not in the palette. Nearest is ${shown}, ${fmt(dE)} dE away.`,
    suggestion: { value: entry.hex, token: entry.name, cssVar: entry.cssVar, tw: entry.tw, deltaE: round(dE) },
    fix: colorReplacement(lit, entry),
  };
}

const round = (n) => Math.round(n * 100) / 100;

// ── scales ───────────────────────────────────────────────────

const SCALE = {
  spacing: { list: 'spacing', key: 'px', min: 1, max: 128, tol: (v) => Math.max(1, v * 0.03), unit: 'px' },
  'font-size': { list: 'sizes', key: 'px', min: 4, max: 256, tol: (v) => Math.max(1, v * 0.03), unit: 'px' },
  radius: { list: 'radii', key: 'px', min: 1, max: 998, tol: (v) => Math.max(1, v * 0.03), unit: 'px' },
  duration: { list: 'durations', key: 'ms', min: 1, max: 20000, tol: (v) => Math.max(20, v * 0.1), unit: 'ms' },
};

function formatLength(lit, value) {
  // Keep the unit the author used.
  if (lit.kind === 'duration') return `${value}ms`;
  if (lit.unit === 'rem') return `${round(value / 16)}rem`;
  return lit.unitless ? `${value}` : `${round(value)}px`;
}

function scaleCheck(lit, system, opts) {
  const spec = SCALE[lit.category];
  const scale = system[spec.list];
  if (!scale.length) return null;
  const value = lit.kind === 'duration' ? lit.ms : Math.abs(lit.px);
  if (value < spec.min || value > spec.max) return { pass: true };

  let best = null;
  for (const e of scale) {
    const d = Math.abs(e[spec.key] - value);
    if (!best || d < best.d || (d === best.d && e.cssVar && !best.e.cssVar)) best = { e, d };
  }
  const label = lit.category === 'font-size' ? 'font-size' : lit.category;
  const withinTol = best.d <= spec.tol(value);
  const entry = best.e;
  const pretty = (v) => (spec.key === 'ms' ? `${v}ms` : `${v}px`);
  const target = entry.cssVar ? `var(${entry.cssVar})` : pretty(entry[spec.key]);

  const blocked = lit.negative && !!entry.cssVar;
  let text;
  if (entry.cssVar) text = lit.unitless ? `'var(${entry.cssVar})'` : `var(${entry.cssVar})`;
  else text = formatLength(lit, lit.negative ? -entry[spec.key] : entry[spec.key]);
  const fix = blocked ? null : { start: lit.start, end: lit.end, text };

  if (withinTol) {
    if (!entry.cssVar) return { pass: true };
    return {
      rule: `${label}/hardcoded-token`, severity: 'info', confidence: 'exact',
      message: `${lit.raw} should use ${target} (${pretty(entry[spec.key])}).`,
      suggestion: { value: pretty(entry[spec.key]), cssVar: entry.cssVar },
      fix,
    };
  }
  const close = best.d <= Math.max(spec.key === 'ms' ? 60 : 2, value * 0.2);
  return {
    rule: `${label}/off-scale`, severity: 'warn', confidence: close ? 'near' : 'far',
    message: `${lit.raw} is not on the ${label} scale. Nearest is ${target} (${pretty(entry[spec.key])}).`,
    suggestion: { value: pretty(entry[spec.key]), cssVar: entry.cssVar },
    fix,
  };
}

// ── font family ──────────────────────────────────────────────

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

function familyCheck(lit, system) {
  if (!system.fonts.length) return null;
  const key = fontKey(lit.family);
  const exact = system.fonts.find((f) => fontKey(f.family) === key);
  const swap = (f) => ({ start: lit.start, end: lit.end, text: `var(${f.cssVar})` });
  if (exact) {
    if (!exact.cssVar) return { pass: true };
    return {
      rule: 'font-family/hardcoded-token', severity: 'info', confidence: 'exact',
      message: `"${exact.family}" is the system font ${`var(${exact.cssVar})`}. Use the token.`,
      suggestion: { value: exact.family, cssVar: exact.cssVar },
      fix: swap(exact),
    };
  }
  // Nearest by name when it is a close spelling, else the body font.
  let best = system.fonts.find((f) => f.role === 'body') || system.fonts[0];
  let bestD = Math.max(2, Math.floor(key.length * 0.4));
  for (const f of system.fonts) {
    const d = editDistance(key, fontKey(f.family));
    if (d <= bestD) { best = f; bestD = d; }
  }
  return {
    rule: 'font-family/off-system', severity: 'error', confidence: 'far',
    message: `"${lit.family}" is not a font in this system. Nearest is "${best.family}"${best.cssVar ? ` (var(${best.cssVar}))` : ''}.`,
    suggestion: { value: best.family, cssVar: best.cssVar },
    fix: best.cssVar ? swap(best) : null,
  };
}

// ── entry point ──────────────────────────────────────────────

// Returns null (nothing to say, category has no data), { pass: true }, or a
// violation draft: { rule, severity, confidence, message, suggestion, fix }.
export function evaluate(lit, system, opts) {
  if (lit.category === 'color') return colorCheck(lit, system, opts);
  if (lit.category === 'font-family') return familyCheck(lit, system);
  return scaleCheck(lit, system, opts);
}

// Foreground/background pairs declared in the same block that fail AA.
export function contrastViolations(literals, system) {
  const byBlock = new Map();
  for (const l of literals) {
    if (l.category !== 'color' || l.via !== 'css' || l.block < 0 || l.alpha < 1) continue;
    if (!byBlock.has(l.block)) byBlock.set(l.block, { fg: [], bg: [] });
    const g = byBlock.get(l.block);
    if (l.prop === 'color') g.fg.push(l);
    else if (l.prop === 'background' || l.prop === 'background-color') g.bg.push(l);
  }
  const palette = system.colors.map((c) => c.hex);
  const out = [];
  for (const { fg, bg } of byBlock.values()) {
    if (fg.length !== 1 || bg.length !== 1) continue;
    const ratio = contrastRatio(fg[0].hex, bg[0].hex);
    if (ratio == null || ratio >= 4.5) continue;
    const [res] = remediateFailingPairs([{ fg: fg[0].hex, bg: bg[0].hex, ratio, rule: 'AA-normal' }], palette);
    const better = res.suggestion;
    out.push({
      literal: fg[0],
      rule: 'contrast/aa', severity: 'error', confidence: 'far',
      message: `${fg[0].raw} on ${bg[0].raw} is ${fmt(ratio)}:1, below the 4.5:1 AA minimum.${better ? ` ${better.color} on ${bg[0].raw} reaches ${fmt(better.newRatio)}:1.` : ''}`,
      suggestion: better ? { value: better.color, ratio: better.newRatio } : null,
      fix: null,
      category: 'contrast',
    });
  }
  return out;
}
