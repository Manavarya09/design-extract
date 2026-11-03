// GET /api/v1/snapshots/:id   one snapshot with its full data

import { authenticateApi, apiJson } from '../../../../../lib/agency/service.js';
import { fail, ownedSnapshot, snapshotForPlan } from '../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const ctx = await authenticateApi(request);
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const snap = await ownedSnapshot(ctx.db, ctx.user, id);
  if (!snap) return fail(404, 'not_found', 'Snapshot not found.');
  return apiJson({ snapshot: await snapshotForPlan(ctx.db, ctx.user, snap) }, ctx);
}
