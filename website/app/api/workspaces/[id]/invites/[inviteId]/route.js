// DELETE /api/workspaces/:id/invites/:inviteId   revoke an open invite (frees its seat)
// POST   /api/workspaces/:id/invites/:inviteId   resend: a fresh link replaces the old one

import { resendInvite } from '../../../../../../lib/workspace/service.js';
import { fail, requireUser, rpcFailure, workspaceIdOf } from '../../../../../../lib/workspace/http.js';
import { isUuid } from '../../../../../../lib/vault/files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function ids(params) {
  const { id, inviteId } = await params;
  return { workspaceId: workspaceIdOf(id), inviteId };
}

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { workspaceId, inviteId } = await ids(params);
  if (workspaceId instanceof Response) return workspaceId;
  if (!isUuid(inviteId)) return fail(404, 'not_found', 'Invite not found.');

  // The invite must belong to the workspace in the URL, whatever its id.
  const { data: invite } = await auth.db.from('workspace_invites').select('id').eq('id', inviteId).eq('workspace_id', workspaceId).maybeSingle();
  if (!invite) return fail(404, 'not_found', 'Invite not found.');
  const { data, error } = await auth.db.rpc('revoke_invite', { p_user: auth.user.id, p_invite: inviteId });
  if (error) return rpcFailure(error, 'revoke_invite');
  return Response.json({ ok: true, revoked: !!data });
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { workspaceId, inviteId } = await ids(params);
  if (workspaceId instanceof Response) return workspaceId;
  if (!isUuid(inviteId)) return fail(404, 'not_found', 'Invite not found.');

  const out = await resendInvite(auth.db, auth.user, workspaceId, inviteId);
  if (out.error) return out.error.response || rpcFailure(out.error, 'resend_invite');
  return Response.json(out.value);
}
