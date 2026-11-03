// Robustness matrix and the colour-vision / WCAG 2.2 pack.
//
// Nothing here runs unless runRobustness is called (the CLI's `robustness`
// command, or the hosted Pro route). The default extraction path never imports
// this directory.

export { runRobustness, resultFiles, ROBUSTNESS_LIMITS } from './run.js';
export {
  CVD_TYPES, CVD_LABELS, CVD_MATRICES, simulateRgb, simulateHex, simulatePng, simulateAll, deltaE,
  confusablePairs, colorOnlyFindings,
} from './cvd.js';
export { pseudoLocalize, PSEUDO_SOURCE, EXPANSION } from './pseudo-loc.js';
export { evaluateTargetSize, evaluateFocus, evaluateFocusStop, evaluateContrast } from './wcag22.js';
export {
  CONDITIONS, CONDITION_IDS, FREE_CONDITION_IDS, conditionInfo, conditionScore, conditionStatus, scoreMatrix,
  robustnessSignal, gradeFor,
} from './score.js';
export { issueSentence, conditionHeadline, wcagSentences, shortSelector } from './summary.js';
import { conditionHeadline, wcagSentences } from './summary.js';

/** Plain-text summary lines for the CLI. */
export function summaryLines(result) {
  const lines = [];
  if (result.score) lines.push(`Robustness ${result.score.score}/100 (${result.score.grade}) across ${result.score.ran} ${result.score.ran === 1 ? 'condition' : 'conditions'}`);
  for (const c of result.conditions || []) {
    const tag = c.status === 'pass' ? 'pass' : c.status === 'warn' ? 'warn' : c.status === 'fail' ? 'FAIL' : c.status;
    lines.push(`  ${tag.padEnd(7)} ${c.label}${c.counts && (c.counts.errors || c.counts.warns) ? `  (${c.counts.errors} errors, ${c.counts.warns} warnings)` : ''}${c.note ? `  ${c.note}` : ''}`);
    if (c.status !== 'pass' || c.info?.responded === false) lines.push(`            ${conditionHeadline(c)}`);
  }
  const w = result.wcag22;
  if (w) {
    lines.push('WCAG 2.2');
    lines.push(`  ${w.targetSize.pass ? 'pass' : 'FAIL'}    2.5.8 Target size: ${w.targetSize.failed} of ${w.targetSize.checked} targets too small and crowded`);
    lines.push(`  ${w.focus.pass ? 'pass' : 'FAIL'}    2.4.7 / 2.4.11 Focus: ${w.focus.none} without an indicator, ${w.focus.obscured} obscured, ${w.focus.weak} thin or low contrast (2.4.13, AAA)`);
    lines.push(`  ${w.contrast.pass ? 'pass' : 'FAIL'}    1.4.3 Contrast: ${w.contrast.failures.length} failing colour pairs`);
    for (const line of wcagSentences(w, 5)) lines.push(`            ${line}`);
  }
  if (result.cvd) {
    lines.push('Colour vision');
    lines.push(`  ${result.cvd.pass ? 'pass' : 'FAIL'}    ${result.cvd.findings.length} places where colour may be the only cue`);
    for (const f of result.cvd.findings.slice(0, 4)) {
      lines.push(f.kind === 'link'
        ? `            link "${f.text}" is told apart from its text by colour only (${f.ratio}:1)`
        : `            ${f.label || f.selector} and ${f.otherLabel || f.other} look alike for ${f.lostFor.join(', ')}`);
    }
  }
  return lines;
}
