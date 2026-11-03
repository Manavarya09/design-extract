// POST /api/vault/projects/:id/rerun  { url?, deep?: { responsive?, interactions?, edge?, provenance? } }
// Read the project's site again and save the result as a new snapshot. This
// spends one credit, like any live run, and hands it back if nothing was saved.
//
// Edge states (+1) and provenance (+1) are Pro options handled the same way.
//
// The deep options are Pro only and cost extra, each charged as its own claim
// so a part that delivers nothing is refunded on its own: responsive +2,
// interactions +2. They run after the read, one browser at a time, through
// the same network guard, and their files are stored with the snapshot.

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractDesignLanguage } from '../../../../../../../src/index.js';
import { runDeepCapture, buildDeepManifest, tokensFromDesign } from '../../../../../../../src/deep/index.js';
import { claimLiveRun, releaseRun } from '../../../../../../lib/account.js';
import { getBrowserOptions } from '../../../../../../lib/browser.js';
import { DEEP_COSTS, anyDeep, deepAllowed, parseDeep } from '../../../../../../lib/deep.js';
import { PRO_COSTS, anyPro, parsePro, proAllowed, proDelivered } from '../../../../../../lib/pro-capture.js';
import { hostedEngineOptions, hostedGuardEnabled } from '../../../../../../lib/net-guard.js';
import { acquireInteractive, busyResponse, laneFor, runTimeoutMs } from '../../../../../../lib/rate-limit.js';
import { storeDeep } from '../../../../../../lib/vault/deep-files.js';
import { assertPublicUrl, createRequestGuard } from '../../../../../../lib/vault/guard.js';
import { fail, hostOf, readLimits, requireUser, saveDesign } from '../../../../../../lib/vault/core.js';
import { projectAccess } from '../../../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const RUN_TIMEOUT_MS = 120_000;
const DEEP_TIMEOUT_MS = 240_000;
const PART_KEYS = ['responsive', 'interactions', 'edge', 'provenance'];
const COSTS = { ...DEEP_COSTS, ...PRO_COSTS };

function withTimeout(promise, ms, message = 'The read took too long.') {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// The full hosted guard (request guard plus the pinned egress proxy) when the
// server runs in hosted mode, else the request guard alone.
async function guardOptions() {
  return hostedGuardEnabled() ? hostedEngineOptions() : { requestGuard: createRequestGuard() };
}

// Did a deep part produce anything worth the credits?
function partDelivered(name, result) {
  if (!result) return false;
  if (name === 'edge' || name === 'provenance') return proDelivered(name, result);
  if (name === 'responsive') return Object.keys(result.measures || {}).length > 0;
  return !!(result.opened?.length || result.states?.length || result.scroll?.animations?.length || result.scroll?.video);
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const { id } = await params;
  // Re-reading spends the workspace's credits: editor and above.
  const access = await projectAccess(db, user, id, 'credits.spend');
  if (access instanceof Response) return access;
  const { project } = access;

  let body = {};
  try { body = await request.json(); } catch { /* no body is fine */ }
  const deep = { ...parseDeep(body), ...parsePro(body) };

  // The project's root page, or another page on the same site.
  const wanted = body?.url ? String(body.url) : project.root_url;
  const check = await assertPublicUrl(wanted);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That URL cannot be read.');
  if (hostOf(check.url) !== hostOf(project.root_url)) {
    return fail(400, 'bad_url', 'A project can only read pages on its own site.');
  }
  const targetUrl = check.url;

  if ((anyDeep(deep) || anyPro(deep)) && !(deepAllowed(await readLimits(db, user, project.workspace_id)) && proAllowed(await readLimits(db, user, project.workspace_id)))) {
    return fail(402, 'pro_only', 'Responsive extraction, interaction capture, edge states and provenance are part of Pro. Upgrade to use them.');
  }

  // One claim for the read, then one per deep option. If any is refused (out of
  // credits), the ones already taken are handed back.
  const claim = await claimLiveRun(request, 'extract', targetUrl, { units: 1, source: 'web', workspace: project.workspace_id });
  if (claim instanceof Response) return claim;
  const claims = { read: claim };
  for (const key of PART_KEYS) {
    if (!deep[key]) continue;
    const c = await claimLiveRun(request, 'extract', targetUrl, { units: COSTS[key], source: 'web', workspace: project.workspace_id });
    if (c instanceof Response) {
      for (const taken of Object.values(claims)) await releaseRun(taken);
      return c;
    }
    claims[key] = c;
  }
  const releaseAll = async () => { for (const c of Object.values(claims)) await releaseRun(c); };
  const lane = laneFor(claim);

  // Deep runs are heavy: they take one of the few browser slots.
  let releaseSlot = () => {};
  let tmp = null;
  const heavy = anyDeep(deep) || anyPro(deep);
  if (heavy) {
    const slot = await acquireInteractive(user.id, { lane });
    if (slot.busy) {
      await releaseAll();
      return busyResponse(slot.busy, hostOf(targetUrl), slot.queue);
    }
    releaseSlot = slot.release;
  }

  try {
    const browserOpts = await getBrowserOptions();
    const guard = await guardOptions();
    const design = await withTimeout(
      extractDesignLanguage(targetUrl, {
        ...browserOpts, ...guard, viewportScreenshot: true, navTimeout: lane > 0 ? 60_000 : 30_000,
      }),
      runTimeoutMs(lane, RUN_TIMEOUT_MS),
    );

    const saved = await saveDesign({ db, user, project, url: targetUrl, design, source: 'manual', runId: claim.runId });
    if (saved.response) {
      await releaseAll();
      return saved.response;
    }

    // Past this point the read is delivered; only a deep part can still be refunded.
    let deepResult = null;
    const deepOut = {};
    if (heavy) {
      tmp = await mkdtemp(join(tmpdir(), 'dl-deep-'));
      try {
        deepResult = await withTimeout(
          runDeepCapture(targetUrl, { ...deep, tokens: tokensFromDesign(design), ...browserOpts, ...guard, outDir: tmp }),
          DEEP_TIMEOUT_MS,
          'The deep capture took too long.',
        );
      } catch (err) {
        console.error('[vault] deep capture failed', { url: targetUrl, message: err?.message });
        deepResult = { errors: [{ part: 'all', error: 'timed out' }] };
      }
      for (const key of PART_KEYS) {
        if (!deep[key]) continue;
        const ok = partDelivered(key, deepResult[key]);
        deepOut[key] = ok;
        if (!ok) await releaseRun(claims[key]);
      }
      if (PART_KEYS.some((k) => deepOut[k])) {
        const keep = Object.fromEntries(PART_KEYS.filter((k) => deepOut[k]).map((k) => [k, deepResult[k]]));
        try {
          await storeDeep(saved.snapshot.id, { srcDir: tmp, manifest: buildDeepManifest(keep) });
        } catch (err) {
          console.error('[vault] storing deep files failed', err?.message);
          for (const key of PART_KEYS) {
            if (deepOut[key]) { await releaseRun(claims[key]); deepOut[key] = false; }
          }
        }
      }
    }

    return Response.json({
      snapshot: saved.snapshot,
      duplicate: saved.duplicate,
      used: claim.used ?? null,
      limit: claim.limit ?? null,
      ...(heavy && { deep: { ...deepOut, errors: (deepResult?.errors || []).map((e) => e.part) } }),
    }, { status: saved.duplicate ? 200 : 201 });
  } catch (err) {
    console.error('[vault] rerun failed', { url: targetUrl, message: err?.message });
    await releaseAll();
    return fail(502, 'read_failed', 'Could not read that site. Your credits were not used.');
  } finally {
    releaseSlot();
    if (tmp) await rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}
