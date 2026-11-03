// "Fix with designlang": plan and push one commit to a pull request's head
// branch that replaces off-brand values on the changed lines with brand tokens.
//
// Safety rules, all enforced before anything is written:
//   - the PR is open and not from a fork (the app can only write to the
//     repository it is installed on, and a fork is someone else's code);
//   - the head commit is still the one the check ran on, so nobody's new
//     work is overwritten (and the ref update is fast-forward only);
//   - the head branch is not the repository's default branch;
//   - only lines the PR changed are edited, only with fixes of exact or near
//     confidence, and only to variables the brand really defines;
//   - symlinks and submodules are never written.

import { selectFiles, PR_LIMITS } from './pr-check.js';
import { checkWithRules, fixWithRules } from './check.js';
import { GitHubError, safeRepoPath, protectedPath } from './github-app.js';

export const FIX_MESSAGE = 'Replace off-brand values with brand tokens';
const REGULAR = new Set(['100644', '100755']);
export const FIX_LIMITS = { files: 40, fixes: 400 };

export class FixRefused extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

/**
 * planFixCommit({ gh, pr, rules, checkedSha }) -> { files: [{ path, content, mode, fixes }], fixes }
 * Throws FixRefused with a user-facing message when it must not write.
 */
export async function planFixCommit({ gh, pr, rules, checkedSha, limits = FIX_LIMITS }) {
  if (pr.state !== 'open') throw new FixRefused('closed', 'This pull request is closed.');
  if (!pr.head.repo || pr.head.repo !== pr.base.repo) throw new FixRefused('fork', 'This pull request comes from a fork, so designlang cannot push to it.');
  if (checkedSha && pr.head.sha !== checkedSha) throw new FixRefused('stale', 'New commits were pushed after this check ran. Wait for the new check, then press Fix again.');
  if (pr.head.ref === pr.base.ref || (pr.base.defaultBranch && pr.head.ref === pr.base.defaultBranch)) throw new FixRefused('default_branch', 'The head branch is the default branch; designlang will not commit to it.');

  const { picked } = selectFiles(await gh.pullFiles(pr.number), PR_LIMITS);
  const modes = await gh.treeModes(pr.head.sha);
  const files = [];
  let total = 0;
  for (const f of picked) {
    if (files.length >= limits.files || total >= limits.fixes || !f.lines.size) continue;
    if (!REGULAR.has(modes.get(f.path)) || !safeRepoPath(f.path) || protectedPath(f.path)) continue; // symlink, submodule, .github
    const file = await gh.fileAt(f.path, pr.head.sha).catch(() => null);
    if (!file) continue;
    const mode = modes.get(f.path) || null;
    // Only variables the brand defines: assignVars stays off.
    const result = checkWithRules(file.text, { path: f.path }, rules, { lines: f.lines });
    const fixed = fixWithRules(file.text, result, { lines: f.lines });
    if (!fixed.applied || fixed.text === file.text) continue;
    files.push({ path: f.path, content: fixed.text, mode, fixes: fixed.applied });
    total += fixed.applied;
  }
  return { files, fixes: total };
}

/** Push the planned commit. Returns the new commit sha. */
export async function pushFixCommit({ gh, pr, plan }) {
  if (!plan.files.length) throw new FixRefused('nothing', 'Nothing safe to fix on the changed lines.');
  try {
    return await gh.commitToBranch({
      pr,
      files: plan.files.map(({ path, content, mode }) => ({ path, content, mode })),
      message: `${FIX_MESSAGE}\n\n${plan.fixes} replacement${plan.fixes === 1 ? '' : 's'} in ${plan.files.length} file${plan.files.length === 1 ? '' : 's'}, made by designlang Brand Guard.`,
    });
  } catch (e) {
    if (e instanceof GitHubError && ['fork', 'protected_branch', 'bad_path', 'not_in_diff', 'bad_mode', 'closed'].includes(e.code)) throw new FixRefused(e.code, e.message);
    if (e instanceof GitHubError && (e.status === 409 || e.status === 422)) throw new FixRefused('moved', 'The branch moved while the fix was being made. Press Fix again on the new check.');
    if (e instanceof GitHubError && e.status === 403) throw new FixRefused('forbidden', 'The app cannot push to this branch (it may be protected).');
    throw e;
  }
}
