// `designlang robustness <url>`: the free pack. The colour-vision simulation
// (four screenshots plus colour-only findings), the WCAG 2.2 checks (target
// size, focus, contrast) and the 320px reflow check. The full matrix (RTL,
// 200% text, forced colours, reduced motion, high contrast, dark, long text),
// the history and the monitor signal are part of designlang Cloud Pro.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runRobustness, summaryLines } from './index.js';

const SLUG = /[^a-z0-9]+/gi;

export function nameFromUrl(url) {
  try { return new URL(url).hostname.replace(/^www\./, '').replace(SLUG, '-').replace(/^-|-$/g, '') || 'page'; } catch { return 'page'; }
}

/**
 * @param url       page to check
 * @param opts      { out, json, quiet, strict, systemChrome }
 * @param tools     { chalk, createSpinner, exit } from the CLI
 * Returns the result (and exits non-zero under --strict when a check fails).
 */
export async function runRobustnessCommand(url, opts, { chalk, createSpinner, exit }) {
  const jsonMode = !!opts.json;
  const quiet = jsonMode || !!opts.quiet;
  const dir = join(resolve(opts.out || './design-extract-output'), `${nameFromUrl(url)}-robustness`);
  mkdirSync(dir, { recursive: true });
  const spinner = createSpinner('Checking colour vision, WCAG 2.2 and 320px reflow...', quiet);
  let result;
  try {
    result = await runRobustness(url, { tier: 'free', outDir: dir, ...(opts.systemChrome && { channel: 'chrome' }) });
  } catch (err) {
    spinner.fail('Robustness check failed');
    throw err;
  }
  if (result.errors.length && !result.baseline) {
    spinner.fail('Could not load the page');
    const e = new Error(result.errors[0].error);
    e.code = 'ROBUSTNESS_FAILED';
    throw e;
  }
  writeFileSync(join(dir, 'robustness.json'), JSON.stringify(result, null, 2));
  spinner.stop();

  if (jsonMode) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } else if (opts.quiet) {
    process.stdout.write(`${join(dir, 'robustness.json')}\n`);
  } else {
    console.log('');
    for (const line of summaryLines(result)) {
      const painted = /^\s*FAIL/.test(line) ? chalk.red(line) : /^\s*pass/.test(line) ? chalk.green(line) : /^\s*warn/.test(line) ? chalk.yellow(line) : line;
      console.log(`  ${painted}`);
    }
    console.log('');
    console.log(`  ${chalk.green('✓')} ${chalk.gray(dir)}`);
    console.log(chalk.gray('  Colour-vision screenshots are in cvd/, the page at 320px in shots/.'));
    console.log(chalk.gray('  The full matrix (RTL, 200% text, forced colours, reduced motion, dark, long text) is in designlang Cloud Pro.'));
    console.log('');
  }
  const failed = result.conditions.some((c) => c.status === 'fail') || !result.wcag22.pass || !result.cvd.pass;
  if (opts.strict && failed) exit(1);
  return result;
}
