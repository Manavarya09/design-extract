// GET    /api/agency/bulk/:id   the batch with each URL's status (poll this for progress)
// DELETE /api/agency/bulk/:id   skip everything that has not started

import { requireAgency, getBatch, cancelBatch } from '../../../../../lib/agency/service.js';
import { fail } from '../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const ctx = await requireAgency(request, 'bulk_access');
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const out = await getBatch(ctx.db, ctx.user, id);
  return out.response || Response.json({ batch: out.batch, jobs: out.jobs, progress: out.progress });
}

export async function DELETE(request, { params }) {
  const ctx = await requireAgency(request, 'bulk_access');
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const out = await cancelBatch(ctx.db, ctx.user, id);
  return out ? Response.json(out) : fail(404, 'not_found', 'Batch not found.');
}
