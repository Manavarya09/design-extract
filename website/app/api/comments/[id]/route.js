// PATCH  /api/comments/:id { body }       edit your own comment (new @mentions are emailed)
// PATCH  /api/comments/:id { resolved }   resolve a thread or open it again (editors and above)
// DELETE /api/comments/:id                delete your own comment; admins and owners can delete any

import { changeComment } from '../../../../lib/workspace/service.js';
import { fail, readBody, requireUser, rpcFailure } from '../../../../lib/workspace/http.js';
import { isUuid } from '../../../../lib/vault/files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isUuid(id)) return fail(404, 'not_found', 'Comment not found.');
  const body = await readBody(request);
  if (body instanceof Response) return body;

  if (typeof body.resolved === 'boolean') {
    const { data, error } = await auth.db.rpc('resolve_comment', { p_user: auth.user.id, p_comment: id, p_resolved: body.resolved });
    if (error) return rpcFailure(error, 'resolve_comment');
    return Response.json({ comment: data });
  }
  const out = await changeComment(auth.db, auth.user, id, body.body);
  if (out.error) return out.error.response || rpcFailure(out.error, 'edit_comment');
  return Response.json(out.value);
}

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isUuid(id)) return fail(404, 'not_found', 'Comment not found.');
  const { error } = await auth.db.rpc('delete_comment', { p_user: auth.user.id, p_comment: id });
  if (error) return rpcFailure(error, 'delete_comment');
  return Response.json({ ok: true });
}
