// GET /api/agency/brand   your agency brand (null until set)
// PUT /api/agency/brand   { name, logo?, primary_color, accent_color, footer?, show_credit? }
// White-label is on the Agency plan; reading it is open to any signed-in user.

import { requireAgency, getBrand, saveBrand, readJson } from '../../../../lib/agency/service.js';
import { fail } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ctx = await requireAgency(request);
  if (ctx instanceof Response) return ctx;
  return Response.json({ brand: await getBrand(ctx.db, ctx.user), features: ctx.features });
}

export async function PUT(request) {
  const ctx = await requireAgency(request, 'white_label');
  if (ctx instanceof Response) return ctx;
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const out = await saveBrand(ctx.db, ctx.user, body);
  return out.response || Response.json({ brand: out.brand });
}
