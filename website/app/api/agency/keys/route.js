// GET  /api/agency/keys             your keys (prefix only, never the secret)
// POST /api/agency/keys { label }   make one; the key is in this answer and never again

import { requireAgency, listKeys, createKey, readJson } from '../../../../lib/agency/service.js';
import { fail } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ctx = await requireAgency(request, 'api_access');
  if (ctx instanceof Response) return ctx;
  const out = await listKeys(ctx.db, ctx.user);
  return out.response || Response.json({ keys: out.keys, rate_per_min: ctx.features.api_rate_per_min });
}

export async function POST(request) {
  const ctx = await requireAgency(request, 'api_access');
  if (ctx instanceof Response) return ctx;
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const out = await createKey(ctx.db, ctx.user, body.label);
  if (out.response) return out.response;
  return Response.json({ id: out.id, key: out.key, prefix: out.prefix, label: out.label }, { status: 201, headers: { 'cache-control': 'no-store' } });
}
