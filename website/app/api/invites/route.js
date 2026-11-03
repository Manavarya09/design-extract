// GET  /api/invites?token=...   what an invite is for (workspace, role, masked address). No sign-in needed,
//                               so the join page can say what you are signing in for.
// POST /api/invites { token }   accept it. Sign-in required, and the signed-in email must be the invited one.

import { accountsConfigured, adminClient } from '../../../lib/account.js';
import { acceptInvite, previewInvite } from '../../../lib/workspace/service.js';
import { fail, noStore, readBody, requireUser, rpcFailure } from '../../../lib/workspace/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!accountsConfigured()) return fail(503, 'accounts_unavailable', 'Invites are unavailable right now.');
  const out = await previewInvite(adminClient(), new URL(request.url).searchParams.get('token'));
  if (out.error) return out.error.response;
  return Response.json(out.value, { headers: noStore });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const out = await acceptInvite(auth.db, auth.user, body.token);
  if (out.error) return out.error.response || rpcFailure(out.error, 'accept_invite');
  return Response.json(out.value);
}
