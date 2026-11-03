// designlang Preview Gate: read a preview deploy, diff its tokens against a
// baseline, run Brand Check on the PR's changed files, post one sticky PR
// comment and decide pass or fail. Configured by environment variables that
// action.yml fills from the action inputs. Never prints the context key or
// the GitHub token.

import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { diffTokens, contrastRegressions } from './lib/diff.mjs';
import { renderComment, renderFailureComment, evaluateGate } from './lib/comment.mjs';
import { upsertComment, changedFiles } from './lib/github.mjs';
import { normalizeApiBase, fetchProjectBaseline, hostedExtract, fetchSystem, waitForUrl } from './lib/sources.mjs';

const env = process.env;
const flag = (v, dflt = false) => (v === undefined || v === '' ? dflt : /^(true|1|yes)$/i.test(v));
const notice = (kind, msg) => console.log(`::${kind}::${String(msg).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`);
const output = (k, v) => env.GITHUB_OUTPUT && appendFileSync(env.GITHUB_OUTPUT, `${k}=${v}\n`);
const summary = (md) => env.GITHUB_STEP_SUMMARY && appendFileSync(env.GITHUB_STEP_SUMMARY, `${md}\n`);

const key = env.DESIGNLANG_KEY || '';
if (key) console.log(`::add-mask::${key}`);

const cfg = {
  url: (env.PREVIEW_URL || '').trim(),
  baselineFile: (env.BASELINE || '').trim(),
  extract: (env.EXTRACT || 'local').trim(),
  apiBase: env.API_URL,
  waitSeconds: Number(env.WAIT_SECONDS ?? 120),
  failOn: (env.FAIL_ON || 'none').trim(),
  failOnA11y: flag(env.FAIL_ON_A11Y),
  failOnBrand: (env.FAIL_ON_BRAND || 'none').trim(),
  brandCheck: flag(env.BRAND_CHECK, true),
  comment: flag(env.COMMENT, true),
  designlangDir: env.DESIGNLANG_DIR || '',
};

function die(message, code = 2) {
  notice('error', message);
  output('result', 'error');
  process.exit(code);
}

function readJson(path, what) {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch (e) { throw new Error(`${what}: could not read ${path} (${e.code || 'invalid JSON'})`); }
}

async function loadEngine(rel) {
  if (!cfg.designlangDir) throw new Error('designlang is not installed in this job');
  return import(pathToFileURL(join(cfg.designlangDir, rel)).href);
}

const prNumber = (() => {
  try { return JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).pull_request?.number || null; } catch { return null; }
})();
const runUrl = env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY && env.GITHUB_RUN_ID
  ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : null;

async function post(body) {
  summary(body);
  if (!cfg.comment || !prNumber || !env.GITHUB_TOKEN) return;
  try {
    const r = await upsertComment({ apiUrl: env.GITHUB_API_URL, repo: env.GITHUB_REPOSITORY, number: prNumber, token: env.GITHUB_TOKEN, body });
    console.log(`PR comment ${r.action}.`);
  } catch (e) {
    notice('warning', `${e.message}. On pull requests from forks the token is read-only; the report is in the job summary.`);
  }
}

// ---- inputs --------------------------------------------------------------

if (!/^https?:\/\//i.test(cfg.url)) die('preview-url is required and must start with http:// or https://');
if (!['local', 'hosted'].includes(cfg.extract)) die('extract must be "local" or "hosted"');
for (const [name, value, allowed] of [['fail-on', cfg.failOn, ['none', 'patch', 'minor', 'major']], ['fail-on-brand', cfg.failOnBrand, ['none', 'error', 'warn']]]) {
  if (!allowed.includes(value)) die(`${name} must be one of: ${allowed.join(', ')}`);
}

let apiBase;
try { apiBase = normalizeApiBase(cfg.apiBase); } catch (e) { die(e.message); }
if (!key && (cfg.extract === 'hosted' || !cfg.baselineFile)) {
  die(cfg.extract === 'hosted'
    ? 'extract: hosted needs designlang-key (a repository secret).'
    : 'Give the gate a baseline: baseline (a committed tokens file) or designlang-key (the saved project).');
}

// ---- run -----------------------------------------------------------------

try {
  if (cfg.waitSeconds > 0) await waitForUrl(cfg.url, { seconds: cfg.waitSeconds });

  // The preview's tokens.
  let nextTree;
  if (cfg.extract === 'hosted') {
    nextTree = await hostedExtract({ apiBase, key, url: cfg.url });
  } else {
    const api = await loadEngine('src/index.js');
    const design = await api.extractDesignLanguage(cfg.url, {});
    nextTree = api.formatDtcgTokens(design);
  }

  // The baseline.
  let baseTree;
  let baselineLabel;
  if (cfg.baselineFile) {
    baseTree = readJson(cfg.baselineFile, 'Baseline');
    baselineLabel = `${'`'}${cfg.baselineFile.replace(/[`\n]/g, '').slice(0, 80)}${'`'} in this repo`;
  } else {
    const b = await fetchProjectBaseline({ apiBase, key });
    baseTree = b.tree;
    baselineLabel = b.label;
  }

  const tokens = diffTokens(baseTree, nextTree);
  const a11y = contrastRegressions(baseTree, nextTree);

  // Brand Check on the files this PR changed.
  let brand = null;
  if (cfg.brandCheck) {
    brand = { skipped: 'not a pull request', errors: 0, warnings: 0, violations: [], files: 0 };
    if (prNumber && env.GITHUB_TOKEN) {
      try {
        const files = await changedFiles({ apiUrl: env.GITHUB_API_URL, repo: env.GITHUB_REPOSITORY, number: prNumber, token: env.GITHUB_TOKEN });
        const { expandPaths } = await loadEngine('src/check/cli.js');
        const present = expandPaths(files.filter((f) => existsSync(f)));
        if (!present.length) brand = { skipped: 'no style or component files changed', errors: 0, warnings: 0, violations: [], files: 0 };
        else {
          const system = cfg.baselineFile ? null : await fetchSystem({ apiBase, key });
          const check = await loadEngine('src/check/index.js');
          const sys = system ? check.sanitizeSystem(system) : check.loadSystem(readFileSync(cfg.baselineFile, 'utf8'));
          if (check.systemIsEmpty(sys)) throw new Error('the design system has no colours, scales or fonts');
          const results = present.map((file) => check.checkSource(readFileSync(file, 'utf8'), { path: file }, sys, {}));
          const merged = check.mergeResults(results);
          brand = {
            files: present.length,
            errors: merged.summary.errors,
            warnings: merged.summary.warnings,
            violations: results.flatMap((r) => r.violations.filter((v) => v.severity !== 'info').map((v) => ({ path: r.path, line: v.line, severity: v.severity, found: v.found, suggestion: v.suggestion ? (v.suggestion.cssVar ? `var(${v.suggestion.cssVar})` : v.suggestion.token || v.suggestion.value) : null }))),
          };
        }
      } catch (e) {
        brand = { skipped: `Brand Check could not run (${String(e.message).slice(0, 120)})`, errors: 0, warnings: 0, violations: [], files: 0 };
        notice('warning', brand.skipped);
      }
    }
  }

  const verdict = evaluateGate({ failOn: cfg.failOn, failOnA11y: cfg.failOnA11y, failOnBrand: cfg.failOnBrand, tokens, a11y, brand });
  await post(renderComment({ url: cfg.url, mode: cfg.extract, baseline: baselineLabel, tokens, a11y, brand, verdict, runUrl }));

  output('result', verdict.failed ? 'fail' : 'pass');
  output('changed-count', tokens.counts.total);
  output('severity', tokens.severity);
  output('a11y-regressions', a11y.regressions.length);
  output('brand-errors', brand?.errors ?? 0);
  console.log(`Preview Gate: ${verdict.failed ? 'failed' : 'passed'}; ${tokens.counts.total} token changes (${tokens.severity}), ${a11y.regressions.length} contrast regressions, ${brand?.errors ?? 0} brand errors.`);
  if (verdict.failed) {
    notice('error', `Preview Gate failed: ${verdict.reasons.join('; ')}`);
    process.exit(1);
  }
} catch (err) {
  await post(renderFailureComment({ url: cfg.url, message: err.message, runUrl })).catch(() => {});
  die(err.message);
}
