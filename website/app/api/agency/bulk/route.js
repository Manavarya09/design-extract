// GET  /api/agency/bulk                     your recent batches with progress
// POST /api/agency/bulk { urls: [] | csv: "...", project_id?, label? }   queue a batch (Agency plan)
// Each URL costs one credit when the worker runs it, and is given back if the read fails.

import { requireAgency, listBatches, enqueueBulk, readJson } from '../../../../lib/agency/service.js';
import { parseUrlList } from '../../../../lib/agency/csv.js';
import { fail } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ctx = await requireAgency(request, 'bulk_access');
  if (ctx instanceof Response) return ctx;
  const out = await listBatches(ctx.db, ctx.user);
  return out.response || Response.json({ batches: out.batches, max_urls: ctx.features.bulk_max_urls });
}

export async function POST(request) {
  const ctx = await requireAgency(request, 'bulk_access');
  if (ctx instanceof Response) return ctx;
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const max = ctx.features.bulk_max_urls;
  let urls = body.urls, parsed = null;
  if (typeof body.csv === 'string') {
    if (body.csv.length > 200_000) return fail(413, 'too_large', 'That file is too large.');
    parsed = parseUrlList(body.csv, { max });
    urls = parsed.urls;
  } else if (!Array.isArray(urls) || urls.some((u) => typeof u !== 'string')) {
    return fail(400, 'bad_request', 'Send urls as a list of strings, or csv as text.');
  }
  const out = await enqueueBulk(ctx, { urls, project_id: body.project_id || null, label: body.label || null });
  if (out.response) return out.response;
  return Response.json({
    batch_id: out.batch_id, queued: out.queued,
    rejected: [...out.rejected, ...(parsed?.errors || [])],
    duplicates: parsed?.duplicates || 0, truncated: !!parsed?.truncated,
  }, { status: 201 });
}
