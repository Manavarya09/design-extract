// DELETE /api/agency/keys/:id   revoke a key; it stops working at once

import { requireAgency, revokeKey } from '../../../../../lib/agency/service.js';
import { fail } from '../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request, { params }) {
  const ctx = await requireAgency(request);
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  if (!(await revokeKey(ctx.db, ctx.user, id))) return fail(404, 'not_found', 'Key not found, or already revoked.');
  return Response.json({ ok: true });
}
