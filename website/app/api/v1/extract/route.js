// POST /api/v1/extract  { url, project_id? }
// Reads one page and returns its snapshot. Authorization: Bearer dla_...

import { authenticateApi, apiJson, readJson } from '../../../../lib/agency/service.js';
import { apiExtract } from '../../../../lib/agency/api-extract.js';
import { fail } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function POST(request) {
  const ctx = await authenticateApi(request);
  if (ctx instanceof Response) return ctx;
  const body = await readJson(request);
  if (!body || typeof body.url !== 'string') return fail(400, 'bad_request', 'Send JSON like {"url":"https://example.com"}.');
  const out = await apiExtract(ctx, body);
  return out.response || apiJson(out.body, ctx);
}
