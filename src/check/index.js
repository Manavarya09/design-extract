// Brand Check: lint source for hardcoded or off-palette colours, spacing,
// radii, font sizes, font families and durations against a design system, and
// suggest the nearest token as the fix. Pure and offline: text in, findings
// out. The CLI (`designlang check`) and the hosted `check_code` MCP tool both
// call checkSource().

import { scan, detectLang, isIgnored, lineCol } from './scan.js';
import { DEFAULTS, evaluate, contrastViolations, resolveSeverity } from './match.js';
import { applyFixes, selectFixes, unifiedDiff } from './fix.js';
import { stripControl, cleanDeep } from './text.js';

export { detectLang } from './scan.js';
export { applyFixes, selectFixes, unifiedDiff } from './fix.js';
export { deltaE, parseColor, contrastRatio } from './color.js';
export {
  loadSystem, sanitizeSnapshot, systemFromBrand, systemFromDtcg, exportSystem, sanitizeSystem,
  parseCssVars, addVars, emptySystem, systemIsEmpty,
} from './system.js';
export { formatText, formatMarkdown, formatGithub } from './format.js';
export { stripControl, cleanDeep } from './text.js';

const MAX_SOURCE = 100 * 1024;
const SEV_ORDER = { error: 0, warn: 1, info: 2 };

// checkSource(text, { path, lang }, system, options) ->
//   { path, lang, violations[], summary, truncated }
// options: tolerance (dE, default 10), allow (hex[]), severity ({rule|category: level}), contrast (bool).
export function checkSource(text, { path = '', lang } = {}, system, options = {}) {
  const opts = { ...DEFAULTS, ...options, allow: (options.allow || []).map((h) => String(h).toLowerCase()) };
  const source = String(text ?? '');
  const language = lang || detectLang(path);
  const truncated = source.length > MAX_SOURCE;
  const body = truncated ? source.slice(0, MAX_SOURCE) : source;

  const { literals, ignore, lineStarts, capped } = scan(body, { lang: language });
  const violations = [];
  let checked = 0;
  let passed = 0;

  const emit = (draft, lit) => {
    const severity = resolveSeverity(draft.rule, draft.category || lit.category, draft.severity, opts.severity);
    if (severity === 'off') { passed++; return; }
    const { line, column } = lineCol(lineStarts, lit.start);
    violations.push({
      rule: draft.rule,
      category: draft.category || lit.category,
      severity,
      confidence: draft.confidence,
      message: stripControl(draft.message),
      line,
      column,
      endColumn: column + Math.max(1, lit.end - lit.start),
      prop: stripControl(lit.prop),
      found: stripControl(lit.raw.length > 80 ? `${lit.raw.slice(0, 77)}...` : lit.raw),
      suggestion: draft.suggestion ? cleanDeep(draft.suggestion) : null,
      fix: draft.fix || null,
    });
  };

  const live = literals.filter((l) => !isIgnored(ignore, l.line, l.category));
  for (const lit of live) {
    const res = evaluate(lit, system, opts);
    if (!res) continue;
    checked++;
    if (res.pass) { passed++; continue; }
    emit(res, lit);
    if (res.severity === 'info') passed++;
  }

  if (opts.contrast) {
    for (const c of contrastViolations(live, system)) {
      if (isIgnored(ignore, c.literal.line, 'contrast')) continue;
      emit(c, c.literal);
    }
  }

  violations.sort((a, b) => a.line - b.line || a.column - b.column
    || SEV_ORDER[a.severity] - SEV_ORDER[b.severity]);

  return { path: stripControl(path), lang: language, violations, summary: summarize(violations, checked, passed), truncated: truncated || capped };
}

export function summarize(violations, checked = 0, passed = 0) {
  const count = (s) => violations.filter((v) => v.severity === s).length;
  const byCategory = {};
  for (const v of violations) byCategory[v.category] = (byCategory[v.category] || 0) + 1;
  const bad = violations.filter((v) => v.severity !== 'info' && v.category !== 'contrast').length;
  return {
    checked,
    errors: count('error'),
    warnings: count('warn'),
    infos: count('info'),
    fixable: selectFixes(violations).length,
    byCategory,
    score: checked ? Math.max(0, Math.round((100 * (checked - bad)) / checked)) : 100,
  };
}

// Merge per-file results into one report.
export function mergeResults(results) {
  const all = results.flatMap((r) => r.violations.map((v) => ({ ...v, path: r.path })));
  const checked = results.reduce((n, r) => n + r.summary.checked, 0);
  const bad = all.filter((v) => v.severity !== 'info' && v.category !== 'contrast').length;
  const s = summarize(all, checked, 0);
  s.score = checked ? Math.max(0, Math.round((100 * (checked - bad)) / checked)) : 100;
  s.files = results.length;
  return { results, summary: s };
}

// Check, fix and diff in one call (used by `--fix` and `--diff`).
export function fixSource(text, meta, system, options = {}) {
  const result = checkSource(text, meta, system, options);
  const fixed = applyFixes(String(text ?? ''), result.violations, { upTo: options.fixUpTo || 'near' });
  return { ...result, fixed: fixed.text, applied: fixed.applied, diff: unifiedDiff(meta?.path || 'snippet', String(text ?? ''), fixed.text) };
}
