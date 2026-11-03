// POST /api/deep   { project_id, pages }   start a Deep Crawl of the project's site (Pro)
// GET  /api/deep?pages=120                 the price before starting: credits, and whether you may
// GET  /api/deep?project=<id>              this project's Deep Crawls, newest first
//
// Starting spends 1 credit per 10 pages up front. The worker reads the pages in
// the background and keeps the charge to the pages it actually read.

import { claimLiveRun, releaseRun } from '../../../lib/account.js';
import { requireUser, fail, ownedProject } from '../../../lib/vault/core.js';
import { assertPublicUrl } from '../../../lib/vault/guard.js';
import { clampPages, deepCredits } from '../../../lib/deep/limits.js';
import { deepRefusal, publicJob } from '../../../lib/deep/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function features(db, user) {
  const { data } = await db.rpc('plan_features', { p_user: user.id });
  return data || { plan: 'free', deep_crawl: false };
}

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const params = new URL(request.url).searchParams;

  const projectId = params.get('project');
  if (projectId) {
    const project = await ownedProject(db, user, projectId);
    if (!project) return fail(404, 'not_found', 'Project not found.');
    const { data } = await db.from('deep_job_list').select('*').eq('project_id', project.id).eq('user_id', user.id)
      .order('created_at', { ascending: false }).limit(20);
    return Response.json({ jobs: (data || []).map((j) => publicJob(j)) });
  }

  const pages = clampPages(params.get('pages'));
  const feat = await features(db, user);
  const { data: status } = await db.from('credit_status').select('*').eq('user_id', user.id).maybeSingle();
  const left = status ? Math.max((Number(status.credits_limit) || 0) - (Number(status.credits_used) || 0), 0) : null;
  return Response.json({
    pages, credits: deepCredits(pages), allowed: !!feat.deep_crawl, plan: feat.plan, creditsLeft: left,
  });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const project = await ownedProject(db, user, String(body?.project_id || ''));
  if (!project) return fail(404, 'not_found', 'Project not found.');

  // Plan first, so a free account is told it is a Pro feature rather than
  // that it is out of runs.
  const feat = await features(db, user);
  if (!feat.deep_crawl) return deepRefusal({ message: 'deep_not_allowed' });

  const check = await assertPublicUrl(project.root_url);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That site cannot be read.');

  const pages = clampPages(body?.pages);
  const units = deepCredits(pages);
  const claim = await claimLiveRun(request, 'extract', check.url, { units, source: 'web' });
  if (claim instanceof Response) return claim;

  const { data: id, error } = await db.rpc('create_deep_job', {
    p_user: user.id, p_project: project.id, p_url: check.url, p_pages: pages, p_units: units, p_run: claim.runId ?? null,
  });
  if (error) {
    await releaseRun(claim);
    const known = deepRefusal(error);
    if (known) return known;
    console.error('[deep] create_deep_job failed', error.message);
    return fail(500, 'deep_error', 'Could not start the Deep Crawl. Try again in a minute.');
  }

  const { data: row } = await db.from('deep_jobs').select('*').eq('id', id).single();
  const { data: position } = await db.rpc('deep_queue_position', { p_id: id });
  return Response.json({ job: publicJob(row, position ?? null), credits: units, used: claim.used ?? null, limit: claim.limit ?? null }, { status: 201 });
}
