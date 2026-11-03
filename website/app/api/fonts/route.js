// POST /api/fonts  { url } or { project_id }   read a site and report the fonts it loads
// GET  /api/fonts?project=<id>                 saved reports for a project (Pro)
// GET  /api/fonts?report=<id>                  one saved report (Pro)
//
// A read costs one credit, like any live run, and is handed back if it fails.
// Everyone gets identification (who serves each font, what its file says it is).
// Pro adds licence checks, free alternatives with copy-ready CSS, specimens and
// saved reports. The split is made here, on the server: a free account's report
// never contains the Pro fields.
//
// Font files are fetched through net-guard, capped, read in memory and dropped.

import { extractDesignLanguage } from '../../../../src/index.js';
import { claimLiveRun, releaseRun } from '../../../lib/account.js';
import { getBrowserOptions } from '../../../lib/browser.js';
import { hostedEngineOptions, hostedGuardEnabled } from '../../../lib/net-guard.js';
import { laneFor, runTimeoutMs } from '../../../lib/rate-limit.js';
import { assertPublicUrl, createRequestGuard } from '../../../lib/vault/guard.js';
import { fail, hostOf, requireUser } from '../../../lib/vault/core.js';
import { isUuid } from '../../../lib/vault/files.js';
import { projectAccess } from '../../../lib/workspace/access.js';
import { analyseDesign } from '../../../lib/fonts/service.js';
import { getReport, listReports, saveReport } from '../../../lib/fonts/store.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const RUN_TIMEOUT_MS = 120_000;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('The read took too long.')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function guardOptions() {
  return hostedGuardEnabled() ? hostedEngineOptions() : { requestGuard: createRequestGuard() };
}

// Pro is any plan except free, as for Deep Crawl.
async function tierFor(db, user, workspaceId) {
  const { data } = await db.rpc('plan_features', { p_user: user.id, p_workspace: workspaceId ?? null });
  return data && data.plan && data.plan !== 'free' ? 'pro' : 'free';
}

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const params = new URL(request.url).searchParams;

  const reportId = params.get('report');
  const projectId = params.get('project');

  if (reportId) {
    if (!isUuid(reportId)) return fail(404, 'not_found', 'Report not found.');
    const row = await getReport(db, reportId);
    if (!row) return fail(404, 'not_found', 'Report not found.');
    if (row.project_id) {
      const access = await projectAccess(db, user, row.project_id);
      if (access instanceof Response) return fail(404, 'not_found', 'Report not found.');
    } else if (row.user_id !== user.id) {
      return fail(404, 'not_found', 'Report not found.');
    }
    return Response.json({ report: row.report, id: row.id, savedAt: row.created_at }, { headers: { 'cache-control': 'private, no-store' } });
  }

  if (projectId) {
    const access = await projectAccess(db, user, projectId);
    if (access instanceof Response) return access;
    const tier = await tierFor(db, user, access.project.workspace_id);
    if (tier !== 'pro') return Response.json({ reports: [], locked: true });
    return Response.json({ reports: await listReports(db, { projectId: access.project.id }) });
  }

  const tier = await tierFor(db, user, null);
  if (tier !== 'pro') return Response.json({ reports: [], locked: true });
  return Response.json({ reports: await listReports(db, { userId: user.id }) });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  let project = null;
  if (body?.project_id) {
    // Reading spends the workspace's credits: editor and above.
    const access = await projectAccess(db, user, String(body.project_id), 'credits.spend');
    if (access instanceof Response) return access;
    project = access.project;
  }

  const check = await assertPublicUrl(project ? project.root_url : body?.url);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That URL cannot be read.');
  if (project && hostOf(check.url) !== hostOf(project.root_url)) return fail(400, 'bad_url', 'A project can only read its own site.');

  const tier = await tierFor(db, user, project?.workspace_id);

  const claim = await claimLiveRun(request, 'extract', check.url, { units: 1, source: 'web', workspace: project?.workspace_id ?? null });
  if (claim instanceof Response) return claim;
  const lane = laneFor(claim);

  try {
    const browserOpts = await getBrowserOptions();
    const guard = await guardOptions();
    const design = await withTimeout(
      extractDesignLanguage(check.url, { ...browserOpts, ...guard, navTimeout: lane > 0 ? 60_000 : 30_000 }),
      runTimeoutMs(lane, RUN_TIMEOUT_MS),
    );
    const report = await analyseDesign(design, { tier });

    let saved = null;
    if (tier === 'pro' && body?.save !== false) {
      const s = await saveReport(db, { user, project, report });
      if (s.ok) saved = s.id;
    }
    return Response.json({ report, saved, used: claim.used ?? null, limit: claim.limit ?? null });
  } catch (err) {
    console.error('[fonts] read failed', { url: check.url, message: err?.message });
    await releaseRun(claim);
    return fail(502, 'read_failed', 'Could not read that site. Your credits were not used.');
  }
}
