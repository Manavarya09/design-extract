// POST /api/v1/extract: read one page for an API caller. One credit, handed
// back if the read fails. With project_id the result is also saved into that
// project (and its stored login is used when the plan has authenticated crawls).

import { toSnapshot } from '../../../src/snapshot/index.js';
import { acquireInteractive, busyResponse } from '../rate-limit.js';
import { assertPublicUrl } from '../net-guard.js';
import { fail, ownedProject, saveDesign, VIEWPORT } from '../vault/core.js';
import { claimCreditFor, releaseCreditFor, featuresFor, loadProjectAuth } from './service.js';
import { readPage } from './extract.js';
import { hostOf } from './auth.js';

// { status, body } so the route stays a few lines.
export async function apiExtract(ctx, input, { read = readPage } = {}) {
  const { db, user } = ctx;
  const check = await assertPublicUrl(input?.url);
  if (!check.ok) return { response: fail(400, 'bad_url', check.reason || 'That address cannot be read.') };

  let project = null, record = null;
  if (input.project_id) {
    project = await ownedProject(db, user, input.project_id);
    if (!project) return { response: fail(404, 'not_found', 'Project not found.') };
    if (hostOf(check.url) !== hostOf(project.root_url)) {
      return { response: fail(400, 'wrong_site', 'That page is not on the project\'s site.') };
    }
    const features = await featuresFor(db, user.id);
    if (features?.auth_crawl) record = await loadProjectAuth(db, project.id);
  }

  const claim = await claimCreditFor(db, user.id, check.url, 'api');
  if (claim.response) return claim;
  const slot = await acquireInteractive(user.id);
  if (slot.busy) {
    await releaseCreditFor(db, claim.runId);
    return { response: busyResponse(slot.busy, hostOf(check.url)) };
  }
  try {
    const res = await read({ url: check.url, record });
    if (res.error) {
      await releaseCreditFor(db, claim.runId);
      return { response: fail(res.code === 'blocked' ? 400 : 502, res.code, res.error) };
    }
    let saved = null;
    if (project) {
      const out = await saveDesign({ db, user, project, url: res.url, design: res.design, source: 'api', runId: claim.runId });
      if (out.response) return { response: out.response };   // the read was delivered by the engine; the save refusal says why
      saved = { snapshot_id: out.snapshot.id, duplicate: out.duplicate };
    }
    return { body: { url: res.url, snapshot: toSnapshot(res.design, { url: res.url, viewport: VIEWPORT }), saved, authenticated: !!res.authUsed } };
  } catch (err) {
    await releaseCreditFor(db, claim.runId);
    console.error('[agency] api extract failed', err?.message);
    return { response: fail(500, 'read_failed', 'The read failed. Your credit was returned.') };
  } finally {
    slot.release();
  }
}
