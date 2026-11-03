// Text, Markdown and JSON output for a debt report. Free text that came from
// a third-party stylesheet (selectors, variable names) is stripped of control
// characters and escaped for Markdown.

const CAT_LABEL = { color: 'Colour', spacing: 'Spacing', radius: 'Radius', type: 'Type' };
const PART_LABEL = { coverage: 'Token coverage', duplication: 'Duplication', specificity: 'Specificity', variables: 'Variables' };

export const md = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/[`*_|<>[\]\\]/g, '\\$&').slice(0, 160);
const code = (s) => `\`${String(s ?? '').replace(/[\u0000-\u001f\u007f`]/g, ' ').slice(0, 160)}\``;
const num = (n) => (n == null ? 'n/a' : String(n));

export function formatJson(report) {
  const { stats, ...rest } = report;
  return JSON.stringify(rest, null, 2);
}

export function formatText(report, { target = '', color = false, top = 8 } = {}) {
  const c = color
    ? { b: (s) => `\x1b[1m${s}\x1b[22m`, d: (s) => `\x1b[2m${s}\x1b[22m` }
    : { b: (s) => s, d: (s) => s };
  const out = [];
  out.push(c.b(`Design Debt${target ? `  ${target}` : ''}`));
  if (report.score == null) {
    out.push('No colour, spacing, radius or type declarations found, so there is nothing to score.');
    return out.join('\n');
  }
  out.push(`Score ${c.b(`${report.score}/100`)}  Grade ${c.b(report.grade)}`
    + (report.projected?.score != null && report.projected.score > report.score ? `  ${c.d(`(${report.projected.score} after the plan)`)}` : ''));
  out.push('');
  out.push(c.b('Breakdown'));
  for (const [k, label] of Object.entries(PART_LABEL)) out.push(`  ${label.padEnd(15)} ${num(report.parts[k]).padStart(3)}`);
  out.push('');
  out.push(c.b('Token coverage by category'));
  for (const [k, cat] of Object.entries(report.categories)) {
    const total = cat.tokenised + cat.hardcoded;
    out.push(`  ${CAT_LABEL[k].padEnd(8)} ${cat.coverage == null ? '   n/a' : `${String(cat.coverage).padStart(5)}%`}  ${cat.tokenised}/${total} tokenised, ${cat.distinct} distinct hardcoded (${cat.afterMerge} after merging)`);
  }
  out.push('');
  out.push(c.b('Hotspots'));
  out.push(`  ${report.specificity.important} !important, ${report.specificity.high} high-specificity selectors (${report.specificity.ids} with an id), ${report.variables.unusedCount} of ${report.variables.defined} variables unused`);
  for (const h of report.hotspots.important.slice(0, 3)) out.push(`    !important x${h.count}  ${h.selector}`);
  for (const h of report.hotspots.specificity.slice(0, 3)) out.push(`    specificity ${h.specificity}  ${h.selector}`);
  if (report.plan.length) {
    out.push('');
    out.push(c.b('Consolidation plan'));
    for (const p of report.plan.slice(0, top)) out.push(`  ${String(p.rank).padStart(2)}. ${p.title}${p.gain ? c.d(`  +${p.gain}`) : ''}`);
  }
  return out.join('\n');
}

export function formatMarkdown(report, { target = '', top = 10 } = {}) {
  const out = [];
  out.push(`## Design Debt${target ? ` for ${code(target)}` : ''}`);
  out.push('');
  if (report.score == null) return `${out.join('\n')}No design values found, so there is nothing to score.\n`;
  out.push(`**Score ${report.score}/100, grade ${report.grade}.**${report.projected?.score > report.score ? ` Applying the automatic part of the plan projects ${report.projected.score}/100 (${report.projected.grade}).` : ''}`);
  out.push('');
  out.push('| Part | Score |', '| --- | ---: |');
  for (const [k, label] of Object.entries(PART_LABEL)) out.push(`| ${label} | ${num(report.parts[k])} |`);
  out.push('');
  out.push('| Category | Tokenised | Hardcoded | Distinct hardcoded | After merging |', '| --- | ---: | ---: | ---: | ---: |');
  for (const [k, cat] of Object.entries(report.categories)) {
    out.push(`| ${CAT_LABEL[k]} | ${cat.coverage == null ? 'n/a' : `${cat.coverage}%`} | ${cat.hardcoded} | ${cat.distinct} | ${cat.afterMerge} |`);
  }
  if (report.plan.length) {
    out.push('', '### Consolidation plan', '');
    for (const p of report.plan.slice(0, top)) {
      out.push(`${p.rank}. ${md(p.title)}${p.gain ? ` (+${p.gain})` : ''}`);
      const to = (p.to || []).slice(0, 4).map((t) => `${code(t.value)} as ${code(t.token || 'a new token')}`).join(', ');
      if (to) out.push(`   - Keep ${to}`);
    }
  }
  return `${out.join('\n')}\n`;
}
