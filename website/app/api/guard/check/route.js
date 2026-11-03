// POST /api/guard/check { workspace?, repo_id, pr }
// Re-check an open pull request now (after editing the rules, say). Editors
// and up. Spends one PR check from the plan's monthly allowance (not credits);
// a re-run on a commit that was already checked is free. 402 guard_limit when
// the allowance is used up or not included in the plan.

import { after } from 'next/server';
import { guardContext, jsonBody } from '../../../../lib/guard/http.js';
import { fail, ok, siteUrl } from '../../../../lib/guard/service.js';
import { githubDeps } from '../../../../lib/guard/store.js';
import { allowanceLeft, usageLine } from '../../../../lib/guard/caps.js';
import { runGuardCheck } from '../../../../lib/guard/webhook.js';
import { parseRepo } from '../../../../lib/guard/github-app.js';
import { isUuid } from '../../../../lib/vault/files.js';
import { checkRate } from '../../../../lib/rate-limit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(request) {
  const body = await jsonBody(request);
  const prNumber = Number(body?.pr);
  if (!body || !isUuid(body.repo_id) || !Number.isSafeInteger(prNumber) || prNumber <= 0) return fail(400, 'bad_request', 'A repo and a pull request number are required.');
  const ctx = await guardContext(request, { workspace: body.workspace ?? null, action: 'view' });
  if (ctx instanceof Response) return ctx;
  if (!['editor', 'admin', 'owner'].includes(ctx.role)) return fail(403, 'forbidden', 'Your role in this workspace does not allow that.');
  const gh = githubDeps();
  if (!gh) return fail(503, 'not_configured', 'The Brand Guard GitHub App is not set up on this server yet.');

  const usage = await ctx.store.usage(ctx.workspaceId);
  if (!allowanceLeft(usage)) return fail(402, 'guard_limit', usageLine(usage));
  const rate = checkRate(`guard-check:${ctx.workspaceId}`, { limit: 30, windowMs: 3600_000 });
  if (!rate.allowed) return fail(429, 'rate_limited', 'Up to 30 manual checks an hour.');

  const repos = await ctx.store.repos(ctx.workspaceId);
  const row = repos.find((r) => r.id === body.repo_id && r.enabled);
  const repo = row && parseRepo(row.full_name);
  if (!repo) return fail(404, 'not_found', 'That repository is not guarded in this workspace.');
  const target = { ...repo, id: Number(row.repo_id) };

  try {
    const client = await gh.github.repoClient(row.installation_id, target, 'check');
    const pr = await client.pull(prNumber);
    if (pr.state !== 'open') return fail(409, 'closed', 'That pull request is closed.');
    const deps = { ...gh, store: ctx.store, siteUrl: siteUrl(), log: console.error };
    after(async () => {
      try { await runGuardCheck({ deps, installationId: row.installation_id, repo: target, prNumber, headSha: pr.head.sha }); } catch (err) { console.error('[guard] manual check failed', err?.message); }
    });
    return ok({ queued: true, head: pr.head.sha }, 202);
  } catch (err) {
    return fail(err?.status === 404 ? 404 : 502, err?.code || 'github_error', err?.status === 404 ? 'Pull request not found.' : 'Could not reach GitHub. Try again in a minute.');
  }
}
