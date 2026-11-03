// GET    /api/workspaces/:id  members, roles, open invites (admins), seats, plan, limits and usage
// PATCH  /api/workspaces/:id  { name }  rename (admin or owner)
// DELETE /api/workspaces/:id  delete a team workspace (owner, once its subscription has ended)

import { cleanName, fail, noStore, readBody, requireUser, rpcFailure, workspaceIdOf } from '../../../../lib/workspace/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const id = workspaceIdOf((await params).id);
  if (id instanceof Response) return id;

  const { data, error } = await auth.db.rpc('workspace_overview', { p_user: auth.user.id, p_ws: id });
  if (error) return rpcFailure(error, 'workspace_overview');
  return Response.json({ workspace: data, you: auth.user.id }, { headers: noStore });
}

export async function PATCH(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const id = workspaceIdOf((await params).id);
  if (id instanceof Response) return id;
  const body = await readBody(request);
  if (body instanceof Response) return body;

  const name = cleanName(body.name);
  if (!name) return fail(400, 'bad_request', 'Give the workspace a name (up to 60 characters).');
  const { error } = await auth.db.rpc('rename_workspace', { p_user: auth.user.id, p_ws: id, p_name: name });
  if (error) return rpcFailure(error, 'rename_workspace');
  return Response.json({ ok: true, name });
}

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const id = workspaceIdOf((await params).id);
  if (id instanceof Response) return id;
  const { error } = await auth.db.rpc('delete_workspace', { p_user: auth.user.id, p_ws: id });
  if (error) return rpcFailure(error, 'delete_workspace');
  return Response.json({ ok: true });
}
