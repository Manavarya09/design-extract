// DELETE /api/agency/links/:id   revoke a share link right away

import { requireAgency, revokeLink } from '../../../../../lib/agency/service.js';
import { fail } from '../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request, { params }) {
  const ctx = await requireAgency(request, 'white_label');
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  if (!(await revokeLink(ctx.db, ctx.user, id))) return fail(404, 'not_found', 'Link not found, or already revoked.');
  return Response.json({ ok: true });
}
