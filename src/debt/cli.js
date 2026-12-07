// `designlang debt <url|path...>`: print the Design Debt score. Reads CSS over
// plain HTTP (no browser) or from disk; nothing leaves the machine except the
// page and stylesheet requests themselves.

import { existsSync } from 'node:fs';
import { debtFor } from './index.js';
import { formatText, formatMarkdown, formatJson } from './format.js';

// "example.com" -> "https://example.com" when no such path exists.
function normaliseTarget(t) {
  if (/^https?:\/\//i.test(t) || existsSync(t)) return t;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(t)) return `https://${t}`;
  return t;
}

// Returns { output, exitCode, report }. The caller prints and exits.
export async function runDebt(targets, opts = {}) {
  if (!targets?.length) throw new Error('Pass a URL, a stylesheet, a folder or a glob: designlang debt https://example.com');
  const list = targets.map(normaliseTarget);
  const first = list[0];
  const result = await debtFor(list.length === 1 ? first : list, { deltaE: opts.deltaE, browser: opts.browser === false ? false : opts.browser === true ? true : 'auto' });
  const { report } = result;

  const format = opts.format || (opts.json ? 'json' : 'text');
  let output;
  if (format === 'json') output = formatJson(report);
  else if (format === 'markdown') output = formatMarkdown(report, { target: result.target });
  else output = formatText(report, { target: result.target, color: !!opts.color });
  if (format === 'text' && result.browser) output += '\n\nRead with a browser: plain HTTP found little or no CSS on this page.';
  if (format === 'text' && result.skipped.length) output += `\n\n${result.skipped.length} stylesheet(s) could not be read.`;

  const under = Number.isFinite(opts.failUnder) && report.score != null && report.score < opts.failUnder;
  return { output, exitCode: under ? 1 : 0, report, target: result.target };
}
