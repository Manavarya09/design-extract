// PATCH  /api/workspaces/:id/members/:userId  { role }  change someone's role.
//        role 'owner' hands the workspace over (owner only; you become an admin).
// DELETE /api/workspaces/:id/members/:userId  remove someone, or leave when it is you.
//
// The SQL functions apply the rules (see lib/workspace/permissions.js for the
// same rules in JavaScript) and take back what the person made with a role they
// no longer have: invites, share links and Brand Context tokens.

import { canChangeRole, canRemoveMember, isRole } from '../../../../../../lib/workspace/permissions.js';
import { workspaceRole } from '../../../../../../lib/workspace/access.js';
import { fail, readBody, requireUser, rpcFailure, workspaceIdOf } from '../../../../../../lib/workspace/http.js';
import { isUuid } from '../../../../../../lib/vault/files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function context(request, params) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return { res: auth };
  const { id, userId } = await params;
  const workspaceId = workspaceIdOf(id);
  if (workspaceId instanceof Response) return { res: workspaceId };
  if (!isUuid(userId)) return { res: fail(404, 'not_found', 'Member not found.') };
  const actor = await workspaceRole(auth.db, auth.user.id, workspaceId);
  if (!actor) return { res: fail(404, 'not_found', 'Workspace not found.') };
  const target = await workspaceRole(auth.db, userId, workspaceId);
  if (!target) return { res: fail(404, 'not_found', 'That person is not in this workspace.') };
  return { auth, workspaceId, userId, actor, target, self: userId === auth.user.id };
}

export async function PATCH(request, { params }) {
  const c = await context(request, params);
  if (c.res) return c.res;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (!isRole(body.role)) return fail(400, 'bad_request', 'Unknown role.');
  if (!canChangeRole(c.actor, c.target, body.role, { self: c.self })) {
    return fail(403, 'forbidden', 'You cannot change that person to that role.');
  }
  const { error } = await c.auth.db.rpc('change_member_role', {
    p_user: c.auth.user.id, p_ws: c.workspaceId, p_target: c.userId, p_role: body.role,
  });
  if (error) return rpcFailure(error, 'change_member_role');
  return Response.json({ ok: true, role: body.role });
}

export async function DELETE(request, { params }) {
  const c = await context(request, params);
  if (c.res) return c.res;
  if (!canRemoveMember(c.actor, c.target, { self: c.self })) {
    return c.self
      ? fail(409, 'owner_cannot_leave', 'Hand the workspace to someone else before you leave it.')
      : fail(403, 'forbidden', 'You cannot remove that person.');
  }
  const { error } = await c.auth.db.rpc('remove_member', {
    p_user: c.auth.user.id, p_ws: c.workspaceId, p_target: c.userId,
  });
  if (error) return rpcFailure(error, 'remove_member');
  return Response.json({ ok: true });
}
