// The draft pull request for a re-theme.
//
// One new branch, designlang/retheme-<site>-<date>-<random>, cut from the base
// commit the plan was made from. Then small commits in order: tokens, fonts,
// components, the optional cleanup, and last the before/after screenshots in
// .designlang/retheme/. Always a draft, never merged, never pushed to an
// existing branch (the GitHub client refuses anything outside designlang/).

import { BRANCH_PREFIX, GitHubError } from '../debt/github.js';

const clean = (s, n = 200) => String(s ?? '').replace(/[`|<>\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const slug = (s) => String(s || 'site').toLowerCase().replace(/^www\./, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'site';

export function branchFor(host, now = new Date(), rand = Math.random) {
  const stamp = now.toISOString().slice(0, 10).replaceAll('-', '');
  return `${BRANCH_PREFIX}retheme-${slug(host)}-${stamp}-${Math.floor(rand() * 0xfffff).toString(16).padStart(5, '0')}`;
}

export const prTitle = (plan) => `Re-theme the app in the design of ${clean(plan.theme.host || 'the source site', 80)}`;

const MODE_TEXT = {
  app: 'Your app was installed, built and served in an isolated sandbox (no network after install), and each route was rendered in a headless browser before and after.',
  static: 'Your site was served as static files and each page was rendered in a headless browser before and after.',
  kit: 'Your app was not run. These are renders of sample shadcn-style components (buttons, inputs, cards, badges) using your theme files before and after, in an offline browser. They show the new tokens, not your pages.',
};

function shotName(route, side) {
  return `${slug(route.replace(/^\//, '') || 'home')}-${side}.png`;
}

/** The screenshot files committed into the branch. */
export function screenshotFiles(verify, dir = '.designlang/retheme') {
  const out = [];
  for (const r of verify?.routes || []) {
    for (const side of ['before', 'after']) {
      if (r[side]?.png) out.push({ path: `${dir}/${shotName(r.route, side)}`, content: Buffer.from(r[side].png).toString('base64'), encoding: 'base64', route: r.route, side });
    }
  }
  return out;
}

export function prBody({ plan, verify, summary, repo, branch, shots = [] }) {
  const host = clean(plan.theme.host || 'the source site', 80);
  const L = [];
  L.push(`This is a **draft** pull request opened by designlang. It re-themes the app in the design system of **${host}**. Nothing has been merged or deployed.`);
  L.push('', clean(summary, 1200));

  if (verify?.routes?.length) {
    L.push('', '### Brand match', '', `How close each render is to ${host}'s palette, type and shape, 0 to 100 (see "How this was checked").`, '');
    L.push('| Route | Before | After | Palette | Type | Shape | Pixels changed |', '| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const r of verify.routes) {
      const a = r.after.match;
      L.push(`| ${clean(r.route, 60)} | ${r.before.match.score ?? 'n/a'} | **${a.score ?? 'n/a'}** | ${a.palette ?? 'n/a'} | ${a.type ?? 'n/a'} | ${a.shape ?? 'n/a'} | ${r.changedPct}% |`);
    }
    if (shots.length) {
      L.push('', '### Before and after', '');
      const url = (p) => `https://github.com/${repo}/blob/${encodeURIComponent(branch).replace(/%2F/g, '/')}/${p}?raw=true`;
      for (const r of verify.routes) {
        const b = shots.find((s) => s.route === r.route && s.side === 'before');
        const a = shots.find((s) => s.route === r.route && s.side === 'after');
        if (!b || !a) continue;
        L.push(`**${clean(r.route, 60)}**`, '', '| Before | After |', '| --- | --- |', `| ![before](${url(b.path)}) | ![after](${url(a.path)}) |`, '');
      }
    }
  }

  L.push('', '### What changed', '');
  for (const c of plan.commits) {
    const n = c.changes.reduce((s, ch) => s + (ch.details?.length || 1), 0);
    L.push(`- **${clean(c.title, 80)}**: ${n} change${n === 1 ? '' : 's'} in ${c.changes.map((ch) => `\`${clean(ch.path, 120)}\``).join(', ')}`);
  }
  const f = plan.fonts || {};
  for (const [role, x] of Object.entries(f)) {
    if (x.same) L.push(`- Font (${role}): ${clean(x.family, 60)}, the same family ${host} uses (free on Google Fonts).`);
    else L.push(`- Font (${role}): ${clean(x.family, 60)} instead of ${clean(x.source, 60)}, which is not free to use.`);
  }
  L.push(`- Stack: ${clean(plan.stack.framework)} with ${clean(plan.stack.styling)}. Values keep the notation your files already use${plan.stack.shadcn ? ' (OKLCH for shadcn)' : ''}.`);

  const skipped = [...plan.skipped.filter((s) => s.path === null), ...plan.skipped.filter((s) => s.path !== null).slice(0, 8)];
  if (skipped.length || plan.notes.length) {
    L.push('', '### Left alone', '');
    for (const s of skipped) L.push(`- ${s.path ? `\`${clean(s.path, 120)}\` ${clean(s.what, 60)}: ` : ''}${clean(s.why, 240)}`);
    const more = plan.skipped.filter((s) => s.path !== null).length - 8;
    if (more > 0) L.push(`- and ${more} more token${more === 1 ? '' : 's'} with no matching role`);
    for (const n of plan.notes) L.push(`- ${clean(n, 300)}`);
  }

  L.push('', '### How this was checked', '', MODE_TEXT[verify?.mode] || 'No renders were made for this pull request.');
  if (verify?.reason && verify.mode === 'kit') L.push('', `Why the app was not run: ${clean(verify.reason, 200)}.`);
  L.push('', 'Brand match = 0.5 palette (screenshot colours against the site\'s palette, OKLab distance) + 0.25 type (share of text asking for the site\'s font or its free alternative) + 0.25 shape (button, input and card corner radius against the site\'s).');

  L.push('', '### How to undo', '',
    '- Close this pull request and delete the branch. No other branch was touched.',
    '- Or keep part of it: each step is its own commit, so `git revert <sha>` drops just the fonts or the components.',
    '- The screenshots live in `.designlang/retheme/`; delete the folder before merging if you do not want them in the repo.');
  return L.join('\n').slice(0, 60_000);
}

/**
 * openRethemePr({ gh, repo, base, head, plan, verify, summary }) -> { branch, number, url, draft, commits }
 * `head` is { commitSha, treeSha } of the base branch when the plan was made.
 */
export async function openRethemePr({ gh, repo, base, head, plan, verify, summary, now = new Date(), rand = Math.random, screenshots = true }) {
  if (!plan?.commits?.length) throw new GitHubError(400, 'nothing_to_do', 'There is nothing to commit.');
  const branch = branchFor(plan.theme.host, now, rand);
  await gh.createBranch(repo, branch, head.commitSha);
  let parent = { sha: head.commitSha, tree: head.treeSha };
  const commits = [];
  for (const c of plan.commits) {
    parent = await gh.commitTree(repo, branch, {
      baseCommit: parent.sha, baseTree: parent.tree, message: c.message,
      files: c.changes.map((ch) => ({ path: ch.path, content: ch.after })),
    });
    commits.push({ key: c.key, sha: parent.sha });
  }
  const shots = screenshots ? screenshotFiles(verify) : [];
  if (shots.length) {
    parent = await gh.commitTree(repo, branch, {
      baseCommit: parent.sha, baseTree: parent.tree, message: 'Add before and after screenshots of the re-theme',
      files: shots.map(({ path, content, encoding }) => ({ path, content, encoding })),
    });
    commits.push({ key: 'screenshots', sha: parent.sha });
  }
  const pr = await gh.openDraftPr(repo, { head: branch, base, title: prTitle(plan), body: prBody({ plan, verify, summary, repo: repo.full, branch, shots }) });
  return { branch, ...pr, commits };
}
