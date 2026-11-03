// POST /api/vault/projects/:id/rerun  { url? }
// Read the project's site again and save the result as a new snapshot. This
// spends one credit, like any live run, and hands it back if nothing was saved.

import { extractDesignLanguage } from '../../../../../../../src/index.js';
import { claimLiveRun, releaseRun } from '../../../../../../lib/account.js';
import { laneFor, runTimeoutMs } from '../../../../../../lib/rate-limit.js';
import { getBrowserOptions } from '../../../../../../lib/browser.js';
import { assertPublicUrl, createRequestGuard } from '../../../../../../lib/vault/guard.js';
import { fail, hostOf, requireUser, saveDesign } from '../../../../../../lib/vault/core.js';
import { projectAccess } from '../../../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const RUN_TIMEOUT_MS = 120_000;

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('The read took too long.')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const { id } = await params;
  const access = await projectAccess(db, user, id, 'credits.spend');
  if (access instanceof Response) return access;
  const { project } = access;

  let body = {};
  try { body = await request.json(); } catch { /* no body is fine */ }

  // The project's root page, or another page on the same site.
  const wanted = body?.url ? String(body.url) : project.root_url;
  const check = await assertPublicUrl(wanted);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That URL cannot be read.');
  if (hostOf(check.url) !== hostOf(project.root_url)) {
    return fail(400, 'bad_url', 'A project can only read pages on its own site.');
  }
  const targetUrl = check.url;

  const claim = await claimLiveRun(request, 'extract', targetUrl, { units: 1, source: 'web', workspace: project.workspace_id });
  if (claim instanceof Response) return claim;

  const lane = laneFor(claim);
  try {
    const design = await withTimeout(
      extractDesignLanguage(targetUrl, {
        ...(await getBrowserOptions()),
        requestGuard: createRequestGuard(),
        viewportScreenshot: true,
        navTimeout: lane > 0 ? 60_000 : 30_000,
      }),
      runTimeoutMs(lane, RUN_TIMEOUT_MS),
    );

    const saved = await saveDesign({ db, user, project, url: targetUrl, design, source: 'manual', runId: claim.runId });
    if (saved.response) {
      await releaseRun(claim);
      return saved.response;
    }
    return Response.json({
      snapshot: saved.snapshot,
      duplicate: saved.duplicate,
      used: claim.used ?? null,
      limit: claim.limit ?? null,
    }, { status: saved.duplicate ? 200 : 201 });
  } catch (err) {
    console.error('[vault] rerun failed', { url: targetUrl, message: err?.message });
    await releaseRun(claim);
    return fail(502, 'read_failed', 'Could not read that site. Your credit was not used.');
  }
}
