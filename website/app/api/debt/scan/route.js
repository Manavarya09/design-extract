// POST /api/debt/scan { url, project_id? }   score a site's design debt (Pro, 1 credit)
//
// Reads the page and its stylesheets over plain HTTP through net-guard (no
// browser), scores them and saves the report to the user's history. A read
// that finds nothing to score gives the credit back and saves nothing.

import { claimLiveRun, releaseRun } from '../../../../lib/account.js';
import { requireUser } from '../../../../lib/vault/core.js';
import { assertPublicUrl } from '../../../../lib/vault/guard.js';
import { projectAccess } from '../../../../lib/workspace/access.js';
import { checkRate } from '../../../../lib/rate-limit.js';
import { CREDITS, fail, proFeatures, proOnly, saveReport, scanUrl } from '../../../../lib/debt/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  let project = null;
  if (body?.project_id) {
    const access = await projectAccess(db, user, String(body.project_id), 'credits.spend');
    if (access instanceof Response) return access;
    project = access.project;
  }

  const feat = await proFeatures(db, user, project?.workspace_id ?? null);
  if (!feat.pro) return proOnly();

  const rate = checkRate(`debt-scan:${user.id}`, { limit: 40, windowMs: 60 * 60 * 1000 });
  if (!rate.allowed) return fail(429, 'rate_limited', 'That is a lot of scans in an hour. Try again later.');

  const raw = String(body?.url || project?.root_url || '').trim();
  const check = await assertPublicUrl(raw);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That site cannot be read.');

  const claim = await claimLiveRun(request, 'debt', check.url, { units: CREDITS.scan, source: 'web', workspace: project?.workspace_id ?? null });
  if (claim instanceof Response) return claim;

  let result;
  try {
    result = await scanUrl(check.url);
  } catch (e) {
    await releaseRun(claim);
    return fail(422, 'unreadable', e?.message ? String(e.message).slice(0, 200) : 'Could not read that site.');
  }
  if (result.report.score == null) {
    await releaseRun(claim);
    return fail(422, 'nothing_to_score', 'That page has no colour, spacing, radius or type declarations in its stylesheets, so there is nothing to score. Your credit was returned.');
  }

  try {
    const id = await saveReport(db, {
      user, projectId: project?.id ?? null, kind: 'url', target: result.target, report: result.report, runId: claim.runId ?? null,
      extra: { skipped: result.skipped.length },
    });
    const { stats, ...report } = result.report;
    return Response.json({ id, target: result.target, report, credits: CREDITS.scan, used: claim.used ?? null, limit: claim.limit ?? null }, { status: 201 });
  } catch (e) {
    console.error('[debt] save failed', e?.message);
    await releaseRun(claim);
    return fail(500, 'debt_error', 'Could not save the report. Your credit was returned.');
  }
}
