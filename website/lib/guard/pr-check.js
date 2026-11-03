// The PR check: Brand Check over the lines a pull request changed, as a
// GitHub check run with inline annotations, a summary with the PR's brand
// score, and a "Fix with designlang" button when there is something safe to fix.
//
// Hostile repos: everything the check reads from the repo is text. It never
// installs, imports, evaluates or shells out; it does not read any config
// file from the repo (the rules come from the workspace brand only); it skips
// symlinks, submodules, vendored and generated paths and anything over the
// size cap; and every string from the repo is stripped of control characters
// before it goes into a check run. The `gh` client is injected, so tests run
// the whole flow with a fake.

import { stripControl } from '../../../src/check/text.js';
import { scannablePath } from '../debt/repo.js';
import { checkWithRules, combinedScore } from './check.js';
import { FIX_ACTION } from './github-app.js';

export const PR_LIMITS = { files: 100, fileBytes: 200 * 1024, annotations: 200, perUpdate: 50, findings: 20 };
const LEVEL = { error: 'failure', warn: 'warning', info: 'notice' };

/** 1-based line numbers on the new side of a unified diff patch that were added or changed. */
export function addedLines(patch) {
  const lines = new Set();
  if (typeof patch !== 'string') return lines;
  let n = 0;
  for (const row of patch.split('\n')) {
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(row);
    if (h) { n = Number(h[1]); continue; }
    if (!n) continue;
    if (row.startsWith('+')) { lines.add(n); n++; } else if (row.startsWith('-')) { /* old side only */ } else if (row.startsWith('\\')) { /* no newline marker */ } else n++;
  }
  return lines;
}

const clean = (s, max = 300) => stripControl(String(s ?? '')).slice(0, max);

/** Which changed files the check reads. */
export function selectFiles(files, limits = PR_LIMITS) {
  const picked = [];
  const skipped = [];
  for (const f of files) {
    const path = String(f.filename || '');
    if (f.status === 'removed') continue;
    if (!scannablePath(path) || path.includes('..') || path.startsWith('/') || /[\u0000-\u001f]/.test(path)) { skipped.push(path); continue; }
    if (!f.patch) { skipped.push(path); continue; } // binary or too large for GitHub to diff
    if (picked.length >= limits.files) { skipped.push(path); continue; }
    picked.push({ path, lines: addedLines(f.patch) });
  }
  return { picked, skipped };
}

export function conclusionFor(summary, strictness) {
  if (!summary.errors && !summary.warnings) return 'success';
  if (strictness === 'block' && summary.errors > 0) return 'failure';
  return 'neutral';
}

// The reviewer-facing line for a finding.
const annotationOf = (path, v) => ({
  path,
  start_line: v.line,
  end_line: v.line,
  ...(v.column && v.endColumn ? { start_column: v.column, end_column: v.endColumn } : {}),
  annotation_level: LEVEL[v.severity] || 'notice',
  title: clean(v.rule, 60),
  message: clean(v.message, 600),
});

/** Top off-brand values across files: [{ value, kind, count, paths[] }]. */
export function topFindings(results, limit = PR_LIMITS.findings) {
  const by = new Map();
  for (const r of results) {
    for (const v of r.violations) {
      if (v.severity === 'info') continue;
      const key = `${v.category}:${String(v.found).toLowerCase()}`;
      const e = by.get(key) || { value: clean(v.found, 60), kind: v.category, count: 0, paths: [], use: v.suggestion?.cssVar || v.suggestion?.value || null };
      e.count++;
      if (e.paths.length < 5 && !e.paths.includes(r.path)) e.paths.push(clean(r.path, 200));
      by.set(key, e);
    }
  }
  return [...by.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}

const md = (s) => clean(s, 200).replace(/[|`]/g, "'");

export function renderSummary({ score, summary, results, findings, strictness, skipped, fixable, fork, siteUrl }) {
  const L = [];
  L.push(`**Brand consistency: ${score}/100** on the lines this pull request changed.`, '');
  L.push(`${summary.errors} off-brand, ${summary.warnings} near misses, ${summary.infos} hardcoded token values, in ${results.length} file${results.length === 1 ? '' : 's'}.`);
  L.push(`Mode: ${strictness === 'block' ? '**block** (off-brand values fail this check)' : '**warn** (findings never fail this check)'}.`, '');
  if (findings.length) {
    L.push('| Value | Kind | Times | Use | Files |', '|---|---|---:|---|---|');
    for (const f of findings.slice(0, 10)) L.push(`| \`${md(f.value)}\` | ${f.kind} | ${f.count} | ${f.use ? `\`${md(f.use)}\`` : ''} | ${f.paths.map(md).join(', ')} |`);
    L.push('');
  }
  if (fixable) {
    L.push(fork
      ? `${fixable} finding${fixable === 1 ? ' has' : 's have'} a safe fix, but this pull request comes from a fork, so designlang cannot push to it. Run \`npx designlang check --fix\` locally.`
      : `**${fixable} can be fixed automatically.** Press **Fix with designlang** above to push one commit to this branch that swaps the values for brand tokens.`);
    L.push('');
  }
  if (skipped.length) L.push(`${skipped.length} changed file${skipped.length === 1 ? ' was' : 's were'} not checked (generated, vendored, binary or too large).`, '');
  if (siteUrl) L.push(`Brand rules and history: ${siteUrl}/guard`);
  return L.join('\n').slice(0, 60000);
}

/**
 * runPrCheck({ gh, pr, rules, strictness, siteUrl }) -> result
 *   pr: from gh.pull(); the check reads files at pr.head.sha only.
 */
export async function runPrCheck({ gh, pr, rules, strictness = 'warn', siteUrl = '', limits = PR_LIMITS }) {
  const files = await gh.pullFiles(pr.number);
  const { picked, skipped } = selectFiles(files, limits);
  const modes = picked.length ? await gh.treeModes(pr.head.sha) : new Map();
  const results = [];
  for (const f of picked) {
    if (!f.lines.size) continue;
    const mode = modes.get(f.path);
    if (mode !== '100644' && mode !== '100755') { skipped.push(f.path); continue; } // symlink or submodule
    let file;
    try { file = await gh.fileAt(f.path, pr.head.sha, { maxBytes: limits.fileBytes }); } catch { file = null; }
    if (!file) { skipped.push(f.path); continue; }
    const r = checkWithRules(file.text, { path: f.path }, rules, { lines: f.lines });
    results.push({ ...r, path: f.path });
  }

  const summary = results.reduce((s, r) => {
    s.errors += r.summary.errors; s.warnings += r.summary.warnings; s.infos += r.summary.infos; s.fixable += r.summary.fixable;
    return s;
  }, { errors: 0, warnings: 0, infos: 0, fixable: 0 });
  const score = combinedScore(results);
  const fork = !!pr.head.repo && !!pr.base.repo && pr.head.repo !== pr.base.repo;
  const findings = topFindings(results);
  const conclusion = conclusionFor(summary, strictness);

  const all = results.flatMap((r) => r.violations.map((v) => annotationOf(r.path, v)));
  // Errors first, so the cap never hides an off-brand value behind info notes.
  const order = { failure: 0, warning: 1, notice: 2 };
  const annotations = all.sort((a, b) => order[a.annotation_level] - order[b.annotation_level]).slice(0, limits.annotations);

  const title = conclusion === 'success'
    ? `On brand: ${score}/100`
    : `${summary.errors} off-brand, ${summary.warnings} near misses (${score}/100)`;
  const actions = summary.fixable && !fork
    ? [{ label: 'Fix with designlang', description: 'Swap off-brand values for tokens', identifier: FIX_ACTION }]
    : [];

  return {
    conclusion, score, summary, findings, annotations, actions, files: results.length, skipped,
    output: { title: title.slice(0, 120), summary: renderSummary({ score, summary, results, findings, strictness, skipped, fixable: summary.fixable, fork, siteUrl }) },
  };
}

/** Publish a result to a check run: annotations go up 50 at a time, as GitHub requires. */
export async function publishCheck(gh, checkRunId, result, { perUpdate = PR_LIMITS.perUpdate } = {}) {
  const chunks = [];
  for (let i = 0; i < result.annotations.length; i += perUpdate) chunks.push(result.annotations.slice(i, i + perUpdate));
  if (!chunks.length) chunks.push([]);
  for (let i = 0; i < chunks.length; i++) {
    const last = i === chunks.length - 1;
    await gh.updateCheckRun(checkRunId, {
      ...(last ? { status: 'completed', conclusion: result.conclusion, completed_at: new Date().toISOString(), actions: result.actions } : {}),
      output: { ...result.output, annotations: chunks[i] },
    });
  }
}

/** A finished check run that explains why nothing ran (cap, plan, no brand). */
export function skippedResult(reason, siteUrl = '') {
  const text = {
    not_included: 'PR checks are part of Brand Guard on Pro and Team. This check did not run.',
    cap: 'Allowance used: this workspace has run all of its pull request checks for the month. Checks resume on the 1st (UTC), or upgrade for a bigger allowance. This never fails your pull request.',
    no_brand: 'This workspace has not chosen its brand yet, so there is nothing to check against.',
    disabled: 'Brand Guard is turned off for this repository.',
  }[reason] || 'This check did not run.';
  return {
    conclusion: 'neutral', score: null, summary: { errors: 0, warnings: 0, infos: 0, fixable: 0 }, findings: [], annotations: [], actions: [], files: 0, skipped: [],
    output: { title: reason === 'cap' ? 'Allowance used' : 'Brand Guard did not run', summary: `${text}${siteUrl ? `\n\nSet it up at ${siteUrl}/guard` : ''}` },
  };
}
