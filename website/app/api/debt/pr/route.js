// GET  /api/debt/pr                                    the cleanup PRs opened so far
// POST /api/debt/pr { connection_id, level?, dry_run? } run Brand Check over the repo and open a draft PR
//
// Pro, 3 credits (given back if nothing is opened). Only repos the stored token
// can write to; always a draft PR from a new designlang/ branch. dry_run reads
// the repo and returns what would change without writing anything or spending
// credits.

import { claimLiveRun, releaseRun } from '../../../../lib/account.js';
import { requireUser } from '../../../../lib/vault/core.js';
import { isUuid } from '../../../../lib/vault/files.js';
import { checkRate } from '../../../../lib/rate-limit.js';
import { CREDITS, PRS_PER_HOUR, fail, proFeatures, proOnly, saveReport } from '../../../../lib/debt/service.js';
import { createGitHub, GitHubError, parseRepo } from '../../../../lib/debt/github.js';
import { decryptToken, debtSecretConfigured, redact, SecretError } from '../../../../lib/debt/secret.js';
import { openCleanupPr, planCleanup } from '../../../../lib/debt/repo.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const PR_COLUMNS = 'id, repo, branch, base, pr_number, pr_url, files_changed, fixes, score_before, score_after, report_id, created_at';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { data, error } = await auth.db.from('debt_prs').select(PR_COLUMNS)
    .eq('user_id', auth.user.id).order('created_at', { ascending: false }).limit(30);
  if (error) return fail(500, 'debt_error', 'Could not load your pull requests.');
  return Response.json({ prs: data || [] }, { headers: { 'cache-control': 'no-store' } });
}

const publicPlan = (plan) => ({
  repo: plan.repo, base: plan.base, level: plan.level, scanned: plan.scanned, tokens: plan.tokens,
  fixes: plan.fixes, byCategory: plan.byCategory, droppedFiles: plan.droppedFiles,
  files: plan.files.slice(0, 40).map((f) => ({ path: f.path, fixes: f.fixes })),
  before: { score: plan.before.score, grade: plan.before.grade }, after: plan.after,
});

const EMPTY_TEXT = {
  no_tokens: 'No CSS variables with colour, spacing, radius or font values were found in this repo, so there is nothing to replace values with. Add a tokens file first.',
  nothing_to_fix: 'Nothing safe to replace: every hardcoded value either has no matching token or is already a token.',
};

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }
  if (!isUuid(body?.connection_id)) return fail(404, 'not_found', 'Connection not found.');
  const level = body?.level === 'near' ? 'near' : 'exact';
  const dryRun = body?.dry_run === true;

  const feat = await proFeatures(db, user);
  if (!feat.pro) return proOnly();
  if (!debtSecretConfigured()) return fail(503, 'not_configured', 'Repo connections are not set up on this server yet.');

  const { data: conn } = await db.from('debt_connections').select('id, repo, token_enc, default_branch')
    .eq('id', body.connection_id).eq('user_id', user.id).maybeSingle();
  if (!conn) return fail(404, 'not_found', 'Connection not found.');
  const repo = parseRepo(conn.repo);
  if (!repo) return fail(400, 'bad_repo', 'The stored repository name is not valid.');

  const rate = dryRun
    ? checkRate(`debt-dry:${user.id}`, { limit: 20, windowMs: 60 * 60 * 1000 })
    : checkRate(`debt-pr:${user.id}`, { limit: PRS_PER_HOUR, windowMs: 60 * 60 * 1000 });
  if (!rate.allowed) return fail(429, 'rate_limited', dryRun ? 'Up to 20 previews an hour. Try again later.' : `Up to ${PRS_PER_HOUR} pull requests an hour. Try again later.`);

  let token;
  try {
    token = decryptToken(conn.token_enc, { userId: user.id, repo: conn.repo });
  } catch (e) {
    return fail(409, e instanceof SecretError ? e.code : 'decrypt_failed', 'The stored token could not be read. Disconnect and reconnect the repo.');
  }

  let claim = null;
  if (!dryRun) {
    claim = await claimLiveRun(request, 'debt-pr', conn.repo, { units: CREDITS.pr, source: 'web' });
    if (claim instanceof Response) return claim;
  }

  try {
    const gh = createGitHub({ token });
    const plan = await planCleanup({ gh, repo, level });
    if (plan.empty) {
      if (claim) await releaseRun(claim);
      return Response.json({ empty: plan.empty, message: EMPTY_TEXT[plan.empty] || 'Nothing to do.', scanned: plan.scanned });
    }
    if (dryRun) return Response.json({ dry_run: true, plan: publicPlan(plan) });

    const pr = await openCleanupPr({ gh, repo, plan });
    let reportId = null;
    try {
      reportId = await saveReport(db, { user, kind: 'repo', target: plan.repo, report: plan.beforeReport, runId: claim.runId ?? null, extra: { afterScore: plan.after.score } });
    } catch (e) {
      console.error('[debt] repo report not saved', redact(e?.message, token));
    }
    await db.from('debt_prs').insert({
      user_id: user.id, connection_id: conn.id, repo: plan.repo, branch: pr.branch, base: plan.base, pr_number: pr.number, pr_url: pr.url,
      files_changed: plan.files.length, fixes: plan.fixes, score_before: plan.before.score, score_after: plan.after.score,
      report_id: reportId, run_id: claim.runId ?? null,
    });
    await db.from('debt_connections').update({ last_used_at: new Date().toISOString() }).eq('id', conn.id);
    return Response.json({ pr: { number: pr.number, url: pr.url, draft: pr.draft, branch: pr.branch }, plan: publicPlan(plan), credits: CREDITS.pr, report_id: reportId }, { status: 201 });
  } catch (e) {
    if (claim) await releaseRun(claim);
    // 401 from GitHub would read as "sign in" to the page, so it becomes 422.
    if (e instanceof GitHubError) return fail(e.status === 401 ? 422 : e.status >= 400 && e.status < 600 ? e.status : 502, e.code, e.message);
    console.error('[debt] pr failed', redact(e?.message, token));
    return fail(500, 'debt_error', 'Could not open the pull request. Your credits were returned.');
  }
}
