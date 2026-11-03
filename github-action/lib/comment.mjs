// The Preview Gate's PR comment and its pass/fail decision. Pure.
//
// Everything that came from the audited site (token values, font names,
// file contents quoted by Brand Check) goes inside inline code spans, with
// control characters and backticks removed and a length cap, so it cannot
// open a link, mention a user or break the layout.

import { rank } from './diff.mjs';

export const MARKER = '<!-- designlang-gate -->';
const MAX_BODY = 60_000;          // GitHub allows 65,536
const SEVERITY_LABEL = { none: 'none', patch: 'patch', minor: 'minor', major: 'major' };

export function code(v, max = 70) {
  let s = String(v ?? '').replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').replace(/`/g, "'").replace(/\s+/g, ' ').trim();
  if (s.length > max) s = `${s.slice(0, max - 3)}...`;
  return s ? `\`${s}\`` : '`(empty)`';
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/**
 * Decide whether the gate fails.
 *   failOn       none | patch | minor | major   token drift at or above this severity
 *   failOnA11y   boolean                         any new AA contrast failure
 *   failOnBrand  none | error | warn             Brand Check findings at or above this level
 */
export function evaluateGate({ failOn = 'none', failOnA11y = false, failOnBrand = 'none', tokens, a11y, brand }) {
  const reasons = [];
  if (failOn !== 'none' && tokens && tokens.counts.total > 0 && rank(tokens.severity) >= rank(failOn)) {
    reasons.push(`token drift is ${tokens.severity} (fail-on: ${failOn})`);
  }
  if (failOnA11y && a11y && a11y.regressions.length) {
    reasons.push(`${plural(a11y.regressions.length, 'contrast regression')} (fail-on-a11y)`);
  }
  if (failOnBrand !== 'none' && brand && !brand.skipped) {
    const n = failOnBrand === 'warn' ? brand.errors + brand.warnings : brand.errors;
    if (n > 0) reasons.push(`${plural(n, failOnBrand === 'warn' ? 'brand finding' : 'brand error')} (fail-on-brand: ${failOnBrand})`);
  }
  return { failed: reasons.length > 0, reasons };
}

function tokenSection(tokens, max) {
  if (!tokens.counts.total) return '**No token changes.** The preview matches the baseline.\n';
  const c = tokens.counts;
  const lines = [`**${plural(c.total, 'token change')}**: ${c.changed} changed, ${c.added} added, ${c.removed} removed. Largest: **${SEVERITY_LABEL[tokens.severity]}**.\n`];
  lines.push('| Group | Changed | Added | Removed |', '|---|---:|---:|---:|');
  for (const [g, n] of Object.entries(tokens.groups)) lines.push(`| ${g} | ${n.changed} | ${n.added} | ${n.removed} |`);
  lines.push('');
  const shown = tokens.changes.slice(0, max);
  const body = shown.map((ch) => {
    const tag = `[${ch.severity}]`;
    if (ch.kind === 'added') return `- ${tag} ${code(ch.path)} added ${code(ch.to)}`;
    if (ch.kind === 'removed') return `- ${tag} ${code(ch.path)} removed (was ${code(ch.from)})`;
    return `- ${tag} ${code(ch.path)} ${code(ch.from)} -> ${code(ch.to)}${ch.deltaE != null ? ` (dE ${ch.deltaE})` : ''}`;
  });
  const more = tokens.changes.length - shown.length;
  lines.push(`<details${tokens.changes.length <= 8 ? ' open' : ''}><summary>All changes</summary>\n`, ...body, ...(more > 0 ? [`- and ${more} more`] : []), '\n</details>', '');
  return lines.join('\n');
}

function a11ySection(a11y) {
  if (!a11y) return '_Not checked._\n';
  const lines = [];
  if (!a11y.pairs) return '_The tokens define no foreground/background pairs, so there was nothing to check._\n';
  if (!a11y.regressions.length) lines.push(`**No new contrast failures** across ${plural(a11y.pairs, 'pair')}.`);
  else {
    lines.push(`**${plural(a11y.regressions.length, 'new contrast failure')}** (AA needs 4.5:1):\n`);
    for (const r of a11y.regressions.slice(0, 15)) {
      lines.push(`- ${code(r.name, 90)}: ${code(r.fg)} on ${code(r.bg)} is **${r.ratio}:1**${r.before != null ? ` (was ${r.before}:1)` : ' (new pair)'}`);
    }
  }
  if (a11y.fixed.length) lines.push('', `Fixed: ${a11y.fixed.slice(0, 10).map((f) => code(f.name, 60)).join(', ')}.`);
  lines.push('');
  return lines.join('\n');
}

function brandSection(brand, max) {
  if (!brand) return '_Not run._\n';
  if (brand.skipped) return `_Skipped: ${String(brand.skipped).replace(/[\u0000-\u001f`]/g, ' ').slice(0, 160)}_\n`;
  if (!brand.errors && !brand.warnings && !brand.violations.length) return `**Clean.** ${plural(brand.files, 'changed file')} checked against the design system.\n`;
  const lines = [`**${plural(brand.errors, 'error')}, ${plural(brand.warnings, 'warning')}** in ${plural(brand.files, 'changed file')}.\n`];
  for (const v of brand.violations.slice(0, max)) {
    lines.push(`- ${code(`${v.path}:${v.line}`, 90)} [${v.severity}] ${code(v.found, 50)}${v.suggestion ? ` -> ${code(v.suggestion, 60)}` : ''}`);
  }
  if (brand.violations.length > max) lines.push(`- and ${brand.violations.length - max} more`);
  lines.push('');
  return lines.join('\n');
}

/**
 * ctx: { url, mode, baseline, tokens, a11y, brand, verdict, runUrl }
 * Returns the markdown body, always starting with MARKER so the action can
 * find and update its own comment.
 */
export function renderComment(ctx) {
  for (const max of [25, 10, 3]) {
    const body = build(ctx, max);
    if (body.length <= MAX_BODY) return body;
  }
  return build(ctx, 0).slice(0, MAX_BODY);
}

function build({ url, mode, baseline, tokens, a11y, brand, verdict, runUrl }, max) {
  const status = verdict.failed ? 'Failed' : tokens.counts.total || (a11y && a11y.regressions.length) || (brand && (brand.errors || brand.warnings)) ? 'Passed with changes' : 'Passed';
  return [
    MARKER,
    '### designlang Preview Gate',
    '',
    `**${status}**${verdict.failed ? `: ${verdict.reasons.join('; ')}` : ''}`,
    '',
    `Preview ${code(url, 120)} read ${mode === 'hosted' ? 'by the designlang API' : 'locally in this runner'}. Baseline: ${baseline}.`,
    '',
    '#### Design tokens',
    '',
    tokenSection(tokens, max),
    '#### Accessibility',
    '',
    a11ySection(a11y),
    '#### Brand check',
    '',
    brandSection(brand, max),
    runUrl ? `<sub>[Workflow run](${runUrl}) - designlang Preview Gate</sub>` : '<sub>designlang Preview Gate</sub>',
    '',
  ].join('\n');
}

export function renderFailureComment({ url, message, runUrl }) {
  return [
    MARKER,
    '### designlang Preview Gate',
    '',
    '**Could not check this preview.** The design was not compared.',
    '',
    `Preview ${code(url, 120)}: ${String(message).replace(/[\u0000-\u001f`]/g, ' ').slice(0, 300)}`,
    '',
    runUrl ? `<sub>[Workflow run](${runUrl}) - designlang Preview Gate</sub>` : '<sub>designlang Preview Gate</sub>',
    '',
  ].join('\n');
}
