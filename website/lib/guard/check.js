// Brand Check against the workspace brand. A thin layer over src/check:
// it builds the system from the brand rules, adds the banned-value rule, words
// colour findings the way a reviewer would ("#5b3dff is not a brand colour;
// nearest is --primary #533afd") and can narrow everything to the lines a pull
// request changed. Pure: text in, findings out. Nothing here executes,
// imports or evaluates the code it reads.

import { checkSource, summarize, applyFixes, selectFixes, detectLang, stripControl } from '../../../src/check/index.js';
import { scan, isIgnored } from '../../../src/check/scan.js';
import { evaluate, DEFAULTS, nearestColor } from '../../../src/check/match.js';
import { fontKey } from '../../../src/check/system.js';
import { systemFromRules } from './rules.js';

const fmt = (n) => (Math.round(n * 10) / 10).toString();

function reword(v) {
  const s = v.suggestion;
  if (v.category === 'color' && s && (v.rule === 'color/off-palette' || v.rule === 'color/near-miss')) {
    const target = s.cssVar ? `${s.cssVar} ${s.value}` : s.value;
    const tail = v.rule === 'color/near-miss' ? ` (${fmt(s.deltaE)} dE away, likely meant to be the same)` : '';
    return `${v.found} is not a brand colour; nearest is ${target}${tail}.`;
  }
  if (v.category === 'color' && s && v.rule === 'color/hardcoded-token' && s.cssVar) {
    return `${v.found} is the brand colour ${s.cssVar}. Use var(${s.cssVar}) so it follows the brand.`;
  }
  if (v.category === 'font-family' && v.rule === 'font-family/off-system' && s) {
    return `${v.found} is not a brand font; use ${s.cssVar ? `var(${s.cssVar}) (${s.value})` : s.value}.`;
  }
  return v.message;
}

function bannedViolations(text, lang, rules, system, skip) {
  if (!rules.banned.length) return [];
  const bannedHex = new Map(rules.banned.filter((b) => b.kind === 'color').map((b) => [b.value, b]));
  const bannedFont = new Map(rules.banned.filter((b) => b.kind === 'font').map((b) => [fontKey(b.value), b]));
  const { literals, ignore } = scan(text, { lang });
  const out = [];
  for (const lit of literals) {
    if (skip.has(lit.start) || isIgnored(ignore, lit.line, lit.category)) continue;
    let hit = null;
    if (lit.category === 'color' && bannedHex.has(lit.hex)) hit = bannedHex.get(lit.hex);
    if (lit.category === 'font-family' && bannedFont.has(fontKey(lit.family))) hit = bannedFont.get(fontKey(lit.family));
    if (!hit) continue;
    let suggestion = null;
    let fix = null;
    if (lit.category === 'color') {
      const best = nearestColor(system, lit.hex);
      if (best) {
        const e = best.entry;
        suggestion = { value: e.hex, cssVar: e.cssVar, deltaE: Math.round(best.dE * 100) / 100 };
        if (lit.alpha === 1 && lit.via !== 'tailwind') fix = { start: lit.start, end: lit.end, text: e.cssVar ? `var(${e.cssVar})` : e.hex };
      }
    }
    out.push({
      rule: 'brand/banned', category: lit.category, severity: 'error', confidence: 'near',
      message: stripControl(`${lit.raw.slice(0, 60)} is banned by the brand rules${hit.reason ? `: ${hit.reason}` : ''}.${suggestion ? ` Use ${suggestion.cssVar || suggestion.value}.` : ''}`),
      line: lit.line, column: lit.column, endColumn: lit.column + Math.max(1, lit.end - lit.start),
      prop: stripControl(lit.prop), found: stripControl(lit.raw.slice(0, 80)), suggestion, fix,
      start: lit.start,
    });
  }
  return out;
}

/**
 * checkWithRules(text, { path, lang }, rules, { lines?: Set<number> })
 *   lines: when set, only findings (and the score) on those 1-based lines.
 * -> { path, lang, violations[], summary, truncated }
 */
export function checkWithRules(text, meta = {}, rules, opts = {}) {
  const source = String(text ?? '');
  const path = meta.path || '';
  const lang = meta.lang || detectLang(path);
  const system = opts.system || systemFromRules(rules);
  const options = { contrast: false, tolerance: rules.tolerance || DEFAULTS.tolerance };
  const base = checkSource(source, { path, lang }, system, options);
  const onLine = (n) => !opts.lines || opts.lines.has(n);

  // Banned values replace whatever the normal rule said about the same literal.
  const banned = bannedViolations(source.slice(0, 100 * 1024), lang, rules, system, new Set());
  const bannedAt = new Set(banned.map((b) => `${b.line}:${b.column}`));
  const violations = [
    ...base.violations.filter((v) => !bannedAt.has(`${v.line}:${v.column}`)).map((v) => ({ ...v, message: reword(v) })),
    ...banned.map(({ start, ...v }) => v),
  ].filter((v) => onLine(v.line)).sort((a, b) => a.line - b.line || a.column - b.column);

  // How many literals were judged on the lines that count, for the score.
  let checked = base.summary.checked;
  if (opts.lines) {
    const { literals, ignore } = scan(source.slice(0, 100 * 1024), { lang });
    checked = 0;
    for (const lit of literals) {
      if (!onLine(lit.line) || isIgnored(ignore, lit.line, lit.category)) continue;
      if (evaluate(lit, system, { ...DEFAULTS, ...options, allow: [] })) checked++;
    }
  }
  return { path: base.path, lang, violations, summary: summarize(violations, Math.max(checked, violations.length), 0), truncated: base.truncated };
}

/** Apply the safe fixes (exact and near) from a check result, optionally only on some lines. */
export function fixWithRules(text, result, { lines = null } = {}) {
  const usable = result.violations.filter((v) => v.fix && (!lines || lines.has(v.line)));
  const picked = selectFixes(usable, { upTo: 'near' });
  return applyFixes(String(text ?? ''), picked, { upTo: 'near' });
}

/** Score across files: on-brand share of every judged literal. */
export function combinedScore(results) {
  const checked = results.reduce((n, r) => n + r.summary.checked, 0);
  const bad = results.reduce((n, r) => n + r.violations.filter((v) => v.severity !== 'info').length, 0);
  return checked ? Math.max(0, Math.round((100 * (checked - bad)) / checked)) : 100;
}
