// GET  /api/vault/projects/:id/assets             the stored asset pack's manifest (or null), the price, and whether you may build one
// GET  /api/vault/projects/:id/assets?zip=1       the pack as a ZIP download
// GET  /api/vault/projects/:id/assets?f=<path>    one file from the pack (an icon, a logo, the usage sheet)
// POST /api/vault/projects/:id/assets             build a pack (Pro, 2 credits, handed back if nothing was found)
//
// Building reads the project's site in one guarded browser session: every
// fetch is made from inside the page, so the same request guard and egress
// proxy apply as for any other live run, and the collector counts them against
// fixed caps. Reading a stored pack needs any role in the project's workspace;
// building one spends credits, so it needs editor and above.

import { collectAssets } from '../../../../../../../src/assets/collect.js';
import { claimLiveRun, releaseRun } from '../../../../../../lib/account.js';
import { getBrowserOptions } from '../../../../../../lib/browser.js';
import { hostedEngineOptions, hostedGuardEnabled } from '../../../../../../lib/net-guard.js';
import { acquireInteractive, busyResponse, laneFor, runTimeoutMs } from '../../../../../../lib/rate-limit.js';
import { assertPublicUrl, createRequestGuard } from '../../../../../../lib/vault/guard.js';
import { fail, hostOf, readLimits, requireUser } from '../../../../../../lib/vault/core.js';
import { projectAccess } from '../../../../../../lib/workspace/access.js';
import { ASSET_PACK_CREDITS, assetsAllowed } from '../../../../../../lib/assets/cost.js';
import { runPackJob, summaryOf } from '../../../../../../lib/assets/job.js';
import { isSafePackPath, readPackFile, readPackManifest, readPackZip } from '../../../../../../lib/assets/store.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const RUN_TIMEOUT_MS = 150_000;

function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function guardOptions() {
  return hostedGuardEnabled() ? hostedEngineOptions() : { requestGuard: createRequestGuard() };
}

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const { id } = await params;
  const access = await projectAccess(db, user, id);
  if (access instanceof Response) return access;
  const { project, role } = access;

  const sp = new URL(request.url).searchParams;

  if (sp.get('zip')) {
    const zip = await readPackZip(project.id);
    if (!zip) return fail(404, 'no_pack', 'There is no asset pack for this project yet, or it has expired.');
    return new Response(zip, {
      headers: {
        'content-type': 'application/zip',
        'content-disposition': `attachment; filename="designlang-assets-${hostOf(project.root_url).replace(/[^a-z0-9.-]/gi, '')}.zip"`,
        'content-length': String(zip.length), 'cache-control': 'private, no-store',
      },
    });
  }

  if (sp.get('f')) {
    const path = sp.get('f');
    if (!isSafePackPath(path)) return fail(404, 'not_found', 'No such file.');
    const manifest = await readPackManifest(project.id);
    if (!manifest?.fileList?.some((f) => f.path === path)) return fail(404, 'not_found', 'No such file.');
    const file = await readPackFile(project.id, path);
    if (!file) return fail(410, 'expired', 'This file has expired.');
    const headers = { 'content-type': file.type, 'cache-control': 'private, max-age=600', 'x-content-type-options': 'nosniff' };
    // Anything that is a document or an image from another site is shown inert.
    if (/html|svg/.test(file.type)) headers['content-security-policy'] = "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'";
    return new Response(file.buffer, { headers });
  }

  const [manifest, limits] = await Promise.all([readPackManifest(project.id), readLimits(db, user, project.workspace_id)]);
  return Response.json({
    manifest, credits: ASSET_PACK_CREDITS, allowed: assetsAllowed(limits), plan: limits?.plan || null,
    canBuild: role !== 'viewer',
  }, { headers: { 'cache-control': 'private, no-store' } });
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const { id } = await params;
  const access = await projectAccess(db, user, id, 'credits.spend');
  if (access instanceof Response) return access;
  const { project } = access;

  // Plan first, so a free account is told it is a Pro feature rather than that it is out of runs.
  if (!assetsAllowed(await readLimits(db, user, project.workspace_id))) {
    return fail(402, 'pro_only', 'The asset pack is part of Pro. Upgrade to build one.');
  }
  const check = await assertPublicUrl(project.root_url);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That site cannot be read.');

  const claim = await claimLiveRun(request, 'extract', check.url, { units: ASSET_PACK_CREDITS, source: 'web', workspace: project.workspace_id });
  if (claim instanceof Response) return claim;

  const slot = await acquireInteractive(user.id, { lane: laneFor(claim) });
  if (slot.busy) {
    await releaseRun(claim);
    return busyResponse(slot.busy, hostOf(check.url), slot.queue);
  }

  try {
    // The project's own primary colour, for the on-brand logo when the site declares none.
    let projectPrimary = null;
    try {
      const { data } = await db.from('snapshots').select('roles:data->roles').eq('project_id', project.id)
        .order('created_at', { ascending: false }).limit(1);
      projectPrimary = data?.[0]?.roles?.primary || null;
    } catch { /* best effort */ }

    const result = await withTimeout(runPackJob({
      url: check.url, projectId: project.id, host: hostOf(check.url), projectPrimary,
      browserOpts: await getBrowserOptions(), guard: await guardOptions(),
      collect: (u, o) => collectAssets(u, o),
    }), runTimeoutMs(laneFor(claim), RUN_TIMEOUT_MS), 'The asset pack took too long.');

    if (!result.delivered) {
      await releaseRun(claim);
      return Response.json({ delivered: false, message: 'Nothing worth packing was found on that page, so your credits were returned.' });
    }
    return Response.json({
      delivered: true, manifest: result.manifest, zipAvailable: result.stored, summary: summaryOf(result.manifest),
      used: claim.used ?? null, limit: claim.limit ?? null,
    }, { status: 201 });
  } catch (err) {
    console.error('[assets] pack failed', { url: check.url, message: err?.message });
    await releaseRun(claim);
    return fail(502, 'read_failed', 'Could not build the pack from that site. Your credits were not used.');
  } finally {
    slot.release();
  }
}
