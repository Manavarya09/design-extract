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

// Below this much CSS over plain HTTP, the page is probably styled by scripts.
const THIN_CSS_BYTES = 8 * 1024;

/**
 * Score a URL or a path/glob. `options.fetchText` and `options.guard` are for
 * hosted use. `options.browser`: false (default) reads over plain HTTP only;
 * true always loads the page in Chromium; 'auto' (the CLI) tries HTTP first and
 * uses the browser when HTTP finds no CSS or very little of it.
 */
export async function debtFor(target, options = {}) {
  if (isUrlTarget(target)) {
    const mode = options.browser ?? false;
    let read = null;
    let httpError = null;
    if (mode !== true) {
      try { read = await collectUrl(target, options); } catch (err) { httpError = err; }
    }
    const bytes = (r) => (r?.sheets || []).reduce((n, s) => n + String(s.text || '').length, 0);
    if (mode === true || (mode === 'auto' && (!read || bytes(read) < THIN_CSS_BYTES))) {
      const { collectUrlBrowser } = await import('./browser.js');
      try {
        const viaBrowser = await collectUrlBrowser(target, { fetchText: options.fetchText });
        if (!read || bytes(viaBrowser) > bytes(read)) read = viaBrowser;
      } catch (err) {
        if (!read) throw httpError && mode !== true ? httpError : err;
      }
    }
    if (!read) throw httpError;
    const { url, sheets, skipped } = read;
    return { target: url, kind: 'url', skipped, browser: !!read.browser, report: analyzeSheets(sheets, { scope: 'page', ...options }) };
  }
  const { sheets } = collectPaths(Array.isArray(target) ? target : [target], options);
  return { target: String(target), kind: 'path', skipped: [], report: analyzeSheets(sheets, options) };
}
