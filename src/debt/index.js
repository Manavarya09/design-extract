// Design Debt: how much of a stylesheet is tokenised, how much repeats itself,
// and what to consolidate first. Free in the CLI (`designlang debt`); the
// hosted app adds history, trends, report pages and the cleanup PR bot.

import { analyzeSheets } from './analyze.js';
import { collectUrl, collectPaths, isUrlTarget } from './source.js';

export { analyzeSheets, REPORT_KIND } from './analyze.js';
export { scoreStats, applyEffect, applyEffects, gradeFor, WEIGHTS, emptyStats, categoryCoverage } from './score.js';
export { parseCss, specificity } from './css.js';
export { clusterColors, clusterLengths, DEFAULT_DELTA_E } from './cluster.js';
export { collectUrl, collectPaths, findStyles, HTML_LIMITS, defaultFetchText, isUrlTarget, LIMITS } from './source.js';
export { formatText, formatMarkdown, formatJson } from './format.js';

/** Score a URL or a path/glob. `options.fetchText` and `options.guard` are for hosted use. */
export async function debtFor(target, options = {}) {
  if (isUrlTarget(target)) {
    const { url, sheets, skipped } = await collectUrl(target, options);
    return { target: url, kind: 'url', skipped, report: analyzeSheets(sheets, options) };
  }
  const { sheets } = collectPaths(Array.isArray(target) ? target : [target], options);
  return { target: String(target), kind: 'path', skipped: [], report: analyzeSheets(sheets, options) };
}
