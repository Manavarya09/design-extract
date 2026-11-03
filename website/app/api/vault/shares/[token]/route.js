// DELETE /api/vault/shares/:token  revoke a link. It stops working at once.

import { dbFailure, fail, requireUser } from '../../../../../lib/vault/core.js';
import { isShareToken } from '../../../../../lib/dashboard/share.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { token } = await params;
  if (!isShareToken(token)) return fail(404, 'not_found', 'Link not found.');

  const { data, error } = await auth.db.rpc('revoke_share', { p_user: auth.user.id, p_token: token });
  if (error) return dbFailure(error, 'revoke_share');
  if (!data) return fail(404, 'not_found', 'Link not found.');
  return Response.json({ revoked: true });
}
