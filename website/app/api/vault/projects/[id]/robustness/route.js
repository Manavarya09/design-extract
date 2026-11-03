// GET  /api/vault/projects/:id/robustness                 history (newest first), the latest run, the monitor signal
// GET  /api/vault/projects/:id/robustness?run=<id>        one stored run
// GET  /api/vault/projects/:id/robustness?run=<id>&f=<f>  one screenshot or colour-vision image
// POST /api/vault/projects/:id/robustness  { url?, conditions? }
//
// Pro only. A run re-renders the page under RTL, 200% text, 320px reflow, forced
// colours, reduced motion, more contrast, dark mode and +40% text, and scores how
// it holds. It costs 3 credits, goes through the same network guard as every other
// read, has a time cap, and is handed back if nothing was measured.

import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runRobustness } from '../../../../../../../src/robustness/run.js';
import { claimLiveRun, releaseRun } from '../../../../../../lib/account.js';
import { getBrowserOptions } from '../../../../../../lib/browser.js';
import { hostedEngineOptions, hostedGuardEnabled } from '../../../../../../lib/net-guard.js';
import { acquireInteractive, busyResponse, laneFor } from '../../../../../../lib/rate-limit.js';
import { ROBUSTNESS_COST, isRunId, parseRobustnessBody, robustnessAllowed } from '../../../../../../lib/robustness.js';
import { executeMatrix, historyView } from '../../../../../../lib/robustness/service.js';
import {
  isSafeRobustnessFile, listRobustnessRuns, readRobustnessFile, readRobustnessRun, storeRobustness,
} from '../../../../../../lib/vault/robustness-files.js';
import { assertPublicUrl, createRequestGuard } from '../../../../../../lib/vault/guard.js';
import { fail, hostOf, readLimits, requireUser } from '../../../../../../lib/vault/core.js';
import { projectAccess } from '../../../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const access = await projectAccess(auth.db, auth.user, id, 'workspace.view');
  if (access instanceof Response) return access;
  const { project } = access;
  const limits = await readLimits(auth.db, auth.user, project.workspace_id);
  const pro = robustnessAllowed(limits);
  const headers = { 'cache-control': 'private, no-store' };

  const q = new URL(request.url).searchParams;
  const runId = q.get('run');
  const name = q.get('f');

  if (runId) {
    if (!isRunId(runId)) return fail(404, 'not_found', 'No such run.');
    if (name) {
      if (!isSafeRobustnessFile(name)) return fail(404, 'not_found', 'No such file.');
      const file = await readRobustnessFile(project.id, runId, name);
      if (!file) return fail(410, 'expired', 'This file has expired.');
      return new Response(file.buffer, {
        headers: { 'content-type': file.type, 'cache-control': 'private, max-age=3600', 'content-length': String(file.buffer.length) },
      });
    }
    const run = await readRobustnessRun(project.id, runId);
    if (!run) return fail(404, 'not_found', 'That run is no longer stored.');
    return Response.json({ id: runId, ...run }, { headers });
  }

  const runs = pro ? await listRobustnessRuns(project.id) : [];
  const latest = runs[0] ? await readRobustnessRun(project.id, runs[0].id) : null;
  return Response.json({
    pro, cost: ROBUSTNESS_COST, ...historyView(runs),
    latest: latest ? { id: runs[0].id, ...latest } : null,
  }, { headers });
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const { id } = await params;
  // Running spends the workspace's credits: editor and above.
  const access = await projectAccess(db, user, id, 'credits.spend');
  if (access instanceof Response) return access;
  const { project } = access;

  let body = {};
  try { body = await request.json(); } catch { /* no body is fine */ }
  const { url: asked, conditions } = parseRobustnessBody(body);

  const check = await assertPublicUrl(asked || project.root_url);
  if (!check.ok) return fail(check.status || 400, 'bad_url', check.reason || 'That URL cannot be read.');
  if (hostOf(check.url) !== hostOf(project.root_url)) return fail(400, 'bad_url', 'A project can only read pages on its own site.');
  const url = check.url;

  if (!robustnessAllowed(await readLimits(db, user, project.workspace_id))) {
    return fail(402, 'pro_only', 'The robustness matrix is part of Pro. Upgrade to use it.');
  }

  const out = await executeMatrix({
    project, url, userId: user.id, conditions,
    deps: {
      claim: (units, target) => claimLiveRun(request, 'extract', target, { units, source: 'web', workspace: project.workspace_id }),
      release: releaseRun,
      laneFor,
      acquire: acquireInteractive,
      busy: (slot) => busyResponse(slot.busy, hostOf(url), slot.queue),
      mkTmp: () => mkdtemp(join(tmpdir(), 'dl-robust-')),
      rmTmp: (dir) => rm(dir, { recursive: true, force: true }).catch(() => {}),
      // Browser options, plus the network guard: the full hosted guard and pinned
      // egress proxy in hosted mode, else the request guard alone.
      engineOptions: async () => ({
        ...(await getBrowserOptions()),
        ...(hostedGuardEnabled() ? await hostedEngineOptions() : { requestGuard: createRequestGuard() }),
      }),
      run: runRobustness,
      listRuns: listRobustnessRuns,
      store: storeRobustness,
    },
  });
  if (out instanceof Response) return out;
  return Response.json(out.body, { status: out.status });
}
