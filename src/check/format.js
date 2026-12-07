// Render Brand Check results for a terminal, a PR comment, or GitHub
// annotations.

import { stripControl as S } from './text.js';

const LABEL = { error: 'error', warn: 'warn ', info: 'info ' };

export function formatText(report, { color = false } = {}) {
  const paint = (code, s) => (color ? `\u001b[${code}m${s}\u001b[0m` : s);
  const tint = { error: 31, warn: 33, info: 36 };
  const lines = [];
  for (const r of report.results) {
    if (!r.violations.length) continue;
    lines.push(paint(1, S(r.path) || '<snippet>'));
    for (const v of r.violations) {
      lines.push(`  ${String(v.line).padStart(4)}:${String(v.column).padEnd(3)} ${paint(tint[v.severity], LABEL[v.severity])}  ${S(v.message)}  ${paint(2, S(v.rule))}`);
    }
    lines.push('');
  }
  const s = report.summary;
  lines.push(`${s.errors} errors, ${s.warnings} warnings, ${s.infos} info in ${s.files ?? report.results.length} file(s). ${s.score}% on-brand. ${s.fixable} fixable.`);
  return lines.join('\n');
}

// Escape the characters that would break a markdown table cell.
const cell = (s) => S(s).replace(/\|/g, '\\|').replace(/`/g, "'").replace(/\n/g, ' ');

export function formatMarkdown(report, { title = 'designlang brand check', limit = 50 } = {}) {
  const s = report.summary;
  const lines = [
    `### ${title}`,
    '',
    `**${s.score}% on-brand.** ${s.errors} errors, ${s.warnings} warnings, ${s.infos} info. ${s.fixable} can be fixed automatically.`,
    '',
  ];
  const rows = report.results.flatMap((r) => r.violations.map((v) => ({ path: r.path, ...v })));
  if (rows.length) {
    lines.push('| Where | Severity | Found | Suggestion |', '|---|---|---|---|');
    for (const v of rows.slice(0, limit)) {
      const sug = v.suggestion ? (v.suggestion.cssVar ? `var(${v.suggestion.cssVar})` : v.suggestion.token || v.suggestion.value) : '';
      lines.push(`| ${cell(`${v.path || 'snippet'}:${v.line}`)} | ${v.severity} | \`${cell(v.found)}\` | \`${cell(sug || '')}\` |`);
    }
    if (rows.length > limit) lines.push('', `${rows.length - limit} more not shown.`);
  }
  return lines.join('\n');
}

// GitHub Actions workflow commands. Values are escaped per the runner's rules.
const esc = (s) => S(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escProp = (s) => esc(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

export function formatGithub(report) {
  const level = { error: 'error', warn: 'warning', info: 'notice' };
  return report.results
    .flatMap((r) => r.violations.map((v) => `::${level[v.severity]} file=${escProp(r.path || 'snippet')},line=${v.line},col=${v.column},title=${escProp(v.rule)}::${esc(v.message)}`))
    .join('\n');
}
