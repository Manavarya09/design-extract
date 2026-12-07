// GET  /api/workspaces         the workspaces you belong to, personal one first, each with your role and plan
// POST /api/workspaces { name } make a team workspace. You are its owner.
//      It starts on Free limits (one seat) until the owner buys Team or Agency.

import { cleanName, fail, noStore, readBody, requireUser, rpcFailure } from '../../../lib/workspace/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { data, error } = await auth.db.rpc('my_workspaces', { p_user: auth.user.id });
  if (error) return rpcFailure(error, 'my_workspaces');
  return Response.json({ workspaces: data || [] }, { headers: noStore });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const body = await readBody(request);
  if (body instanceof Response) return body;

  const name = cleanName(body.name);
  if (!name) return fail(400, 'bad_request', 'Give the workspace a name (up to 60 characters).');
  const { data, error } = await auth.db.rpc('create_team_workspace', { p_user: auth.user.id, p_name: name });
  if (error) return rpcFailure(error, 'create_team_workspace');
  return Response.json({ id: data, name }, { status: 201 });
}
