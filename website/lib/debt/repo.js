// Repo mode: read a GitHub repo, build its token system from the CSS variables
// it already defines, run Brand Check over the source and, when there is
// something safe to replace, open a DRAFT pull request.
//
// planCleanup() only reads. openCleanupPr() writes a new designlang/ branch
// and a draft PR, never to an existing branch and never merging. Both take a
// `gh` client (see github.js) so tests run without a network.

import { checkSource, applyFixes, selectFixes, parseCssVars, addVars, emptySystem, systemIsEmpty, detectLang } from '../../../src/check/index.js';
import { analyzeSheets } from '../../../src/debt/analyze.js';
import { findStyles } from '../../../src/debt/source.js';
import { md } from '../../../src/debt/format.js';
import { GitHubError, BRANCH_PREFIX } from './github.js';

export const LIMITS = { scanFiles: 400, fileBytes: 200 * 1024, changedFiles: 60, fixes: 800, concurrency: 8 };

const CSS_EXT = new Set(['css', 'scss', 'sass', 'less', 'pcss']);
const MARKUP_EXT = new Set(['html', 'htm', 'vue', 'svelte', 'astro', 'mdx']);
const CODE_EXT = new Set(['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs']);
const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|out|\.next|\.nuxt|\.svelte-kit|coverage|vendor|third[_-]party|storybook-static|__snapshots__|\.turbo|\.cache)\//;

const extOf = (p) => (p.split('.').pop() || '').toLowerCase();

export function scannablePath(path) {
  if (SKIP_DIR.test(path)) return false;
  if (/\.min\.|\.d\.ts$|\.map$|\.lock$/.test(path)) return false;
  const e = extOf(path);
  return CSS_EXT.has(e) || MARKUP_EXT.has(e) || CODE_EXT.has(e);
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    for (;;) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i], i);
    }
  }));
  return out;
}

// Stylesheets for the debt score from a set of { path, text }.
function sheetsOf(files) {
  const sheets = [];
  for (const f of files) {
    const e = extOf(f.path);
    if (CSS_EXT.has(e)) sheets.push({ name: f.path, text: f.text, lang: e === 'scss' || e === 'sass' || e === 'less' ? e : 'css' });
    else if (MARKUP_EXT.has(e)) findStyles(f.text).styles.forEach((s, i) => sheets.push({ name: `${f.path} #${i + 1}`, text: s.text, lang: s.lang }));
  }
  return sheets;
}

const isSassDefinition = (text, at) => {
  const start = text.lastIndexOf('\n', at - 1) + 1;
  return /^\s*[$@][\w-]+\s*:/.test(text.slice(start, at));
};

/**
 * planCleanup({ gh, repo, branch, level }) -> plan
 *   level 'exact' (default): only values that already equal a token.
 *   level 'near': also colours within dE 3 and spacing/radii/sizes within 3%.
 * Throws GitHubError for access problems; returns { empty: reason } when there is nothing to do.
 */
export async function planCleanup({ gh, repo, branch = null, level = 'exact', limits = LIMITS }) {
  const info = await gh.repo(repo);
  if (info.archived || info.disabled) throw new GitHubError(409, 'repo_archived', 'This repository is archived or disabled, so a pull request cannot be opened.');
  if (!info.canPush) throw new GitHubError(403, 'no_write', 'This token cannot write to the repository. It needs Contents: read and write and Pull requests: write, and your account needs write access.');

  const base = branch || info.defaultBranch;
  const head = await gh.branchHead(repo, base);
  const { entries, truncated } = await gh.tree(repo, head.treeSha);

  const candidates = entries
    .filter((e) => e.type === 'blob' && scannablePath(e.path) && (e.size ?? 0) <= limits.fileBytes && e.mode !== '120000')
    .sort((a, b) => Number(CSS_EXT.has(extOf(b.path))) - Number(CSS_EXT.has(extOf(a.path))) || a.path.localeCompare(b.path))
    .slice(0, limits.scanFiles);

  const files = (await pool(candidates, limits.concurrency, async (e) => {
    try { return { path: e.path, mode: e.mode, text: await gh.blob(repo, e.sha) }; } catch (err) {
      if (err instanceof GitHubError && ['token_rejected', 'github_rate_limit', 'token_forbidden'].includes(err.code)) throw err;
      return null;
    }
  })).filter(Boolean);

  // The token system is whatever the repo's own CSS already defines.
  const cssText = files.filter((f) => CSS_EXT.has(extOf(f.path)) || MARKUP_EXT.has(extOf(f.path))).map((f) => f.text).join('\n');
  const system = addVars(emptySystem(), parseCssVars(cssText));
  if (systemIsEmpty(system)) {
    return { empty: 'no_tokens', repo: info.full, base, scanned: files.length, truncated };
  }

  const options = { contrast: false, ...(level === 'near' ? { tolerance: 3 } : {}) };
  const upTo = level === 'near' ? 'near' : 'exact';
  const changed = [];
  const byCategory = {};
  for (const f of files) {
    const res = checkSource(f.text, { path: f.path, lang: detectLang(f.path) }, system, options);
    const usable = selectFixes(res.violations, { upTo }).filter((v) => !isSassDefinition(f.text, v.fix.start));
    if (!usable.length) continue;
    const fixed = applyFixes(f.text, usable, { upTo });
    if (!fixed.applied || fixed.text === f.text) continue;
    for (const v of usable) byCategory[v.category] = (byCategory[v.category] || 0) + 1;
    changed.push({ path: f.path, mode: f.mode, before: f.text, after: fixed.text, fixes: fixed.applied, categories: [...new Set(usable.map((v) => v.category))] });
  }
  if (!changed.length) return { empty: 'nothing_to_fix', repo: info.full, base, scanned: files.length, truncated, tokens: tokenCount(system) };

  changed.sort((a, b) => b.fixes - a.fixes || a.path.localeCompare(b.path));
  let kept = changed.slice(0, limits.changedFiles);
  let total = 0;
  kept = kept.filter((c) => { if (total >= limits.fixes) return false; total += c.fixes; return true; });
  const droppedFiles = changed.length - kept.length;

  const beforeSheets = sheetsOf(files);
  const keptPaths = new Map(kept.map((c) => [c.path, c.after]));
  const afterSheets = sheetsOf(files.map((f) => ({ path: f.path, text: keptPaths.get(f.path) ?? f.text })));
  const before = analyzeSheets(beforeSheets);
  const after = analyzeSheets(afterSheets);

  return {
    repo: info.full, base, head, level, scanned: files.length, truncated, droppedFiles,
    tokens: tokenCount(system),
    files: kept,
    fixes: kept.reduce((n, c) => n + c.fixes, 0),
    byCategory,
    beforeReport: before,
    before: { score: before.score, grade: before.grade, plan: before.plan.slice(0, 5) },
    after: { score: after.score, grade: after.grade },
  };
}

const tokenCount = (s) => s.colors.length + s.sizes.length + s.spacing.length + s.radii.length + s.durations.length + s.fonts.length;

export function branchName(now = new Date(), rand = Math.random) {
  const stamp = now.toISOString().slice(0, 10).replaceAll('-', '');
  return `${BRANCH_PREFIX}debt-cleanup-${stamp}-${Math.floor(rand() * 0xfffff).toString(16).padStart(5, '0')}`;
}

export function prTitle(plan) {
  return `Replace ${plan.fixes} hardcoded design value${plan.fixes === 1 ? '' : 's'} with tokens`;
}

export function prBody(plan) {
  const lines = [];
  lines.push('This is a **draft** pull request opened by designlang. It replaces hardcoded colours, spacing, radii and font sizes with the design tokens this repository already defines. Nothing else is changed, and it has not been merged or deployed.');
  lines.push('');
  const s0 = plan.before.score;
  const s1 = plan.after.score;
  if (s0 != null && s1 != null) lines.push(`**Design Debt score of the stylesheets: ${s0} (${plan.before.grade}) to ${s1} (${plan.after.grade}).**`, '');
  lines.push(`- ${plan.fixes} replacements in ${plan.files.length} file${plan.files.length === 1 ? '' : 's'}, out of ${plan.scanned} files scanned`);
  lines.push(`- Token system: ${plan.tokens} tokens read from the CSS variables in this repo`);
  lines.push(`- Match level: ${plan.level === 'near' ? 'exact matches plus near matches (colours within 3 dE, scales within 3%)' : 'exact matches only (the value already equals a token)'}`);
  const cats = Object.entries(plan.byCategory).map(([k, n]) => `${n} ${md(k)}`).join(', ');
  if (cats) lines.push(`- By kind: ${cats}`);
  if (plan.droppedFiles) lines.push(`- ${plan.droppedFiles} more file${plan.droppedFiles === 1 ? '' : 's'} had replacements that were left out to keep this PR reviewable. Run it again after merging.`);
  if (plan.truncated) lines.push('- The repository is large and GitHub truncated the file list, so some files were not scanned.');
  lines.push('', '### Files', '', '| File | Replacements |', '| --- | ---: |');
  for (const f of plan.files.slice(0, 30)) lines.push(`| \`${f.path.replace(/[`|]/g, '')}\` | ${f.fixes} |`);
  if (plan.files.length > 30) lines.push(`| and ${plan.files.length - 30} more | |`);
  if (plan.before.plan?.length) {
    lines.push('', '### Still to do by hand', '', 'These need a decision, so they are not in this PR:', '');
    for (const p of plan.before.plan.slice(0, 5)) lines.push(`- ${md(p.title)}`);
  }
  lines.push('', '### Reviewing', '',
    '- Replacements only swap a literal for `var(--token)` (or the matching Sass/Tailwind form Brand Check emits). Check the visual diff of your key pages before merging.',
    '- To undo it, close this PR and delete the branch. No other branch was touched.',
    '- Re-run `npx designlang check <paths> --tokens <your tokens>` locally to see the same findings.');
  return lines.join('\n');
}

/** Write the branch and the draft PR for a plan. */
export async function openCleanupPr({ gh, repo, plan, now = new Date(), rand = Math.random }) {
  if (!plan?.files?.length) throw new GitHubError(400, 'nothing_to_do', 'There is nothing to commit.');
  const branch = branchName(now, rand);
  await gh.createBranch(repo, branch, plan.head.commitSha);
  await gh.commitFiles(repo, branch, {
    baseCommit: plan.head.commitSha,
    baseTree: plan.head.treeSha,
    files: plan.files.map((f) => ({ path: f.path, content: f.after, mode: f.mode })),
    message: prTitle(plan),
  });
  const pr = await gh.openDraftPr(repo, { head: branch, base: plan.base, title: prTitle(plan), body: prBody(plan) });
  return { branch, ...pr };
}
