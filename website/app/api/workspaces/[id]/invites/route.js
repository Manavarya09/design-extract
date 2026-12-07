// POST /api/workspaces/:id/invites { email, role }
// Invite someone by email. The seat limit is enforced here (in SQL, under a
// lock): open invites hold a seat. The email carries a link with a one-time
// token that expires in 7 days; only its hash is stored. Sending goes through
// lib/email.js, which logs instead of sending when RESEND_API_KEY is not set.
// In that case the link comes back in the response so an admin can pass it on.

import { sendInvite } from '../../../../../lib/workspace/service.js';
import { fail, readBody, requireUser, rpcFailure, workspaceIdOf } from '../../../../../lib/workspace/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const id = workspaceIdOf((await params).id);
  if (id instanceof Response) return id;
  const body = await readBody(request);
  if (body instanceof Response) return body;

  const out = await sendInvite(auth.db, auth.user, id, { email: body.email, role: body.role });
  if (out.error) return out.error.response || rpcFailure(out.error, 'create_invite');
  return Response.json(out.value, { status: 201 });
}
