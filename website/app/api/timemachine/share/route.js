// POST /api/timemachine/share  { id, revoke? }
// Turn a read-only link on (returns the token) or off. The link shows the
// timeline and thumbnails of one history. It shows nothing about the account.

import { randomBytes } from 'node:crypto';
import { dbFailure, fail, requireUser } from '../../../../lib/vault/core.js';
import { isUuid } from '../../../../lib/vault/files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }
  if (!isUuid(body?.id)) return fail(404, 'not_found', 'History not found.');

  const { data: job } = await db.from('timemachine_jobs').select('id, status, share_token')
    .eq('id', body.id).eq('user_id', user.id).maybeSingle();
  if (!job) return fail(404, 'not_found', 'History not found.');

  if (body.revoke) {
    const { error } = await db.from('timemachine_jobs').update({ share_token: null }).eq('id', job.id);
    if (error) return dbFailure(error, 'revoke share');
    return Response.json({ token: null });
  }
  if (job.status !== 'done') return fail(409, 'not_ready', 'Share the history once it has finished reading.');
  if (job.share_token) return Response.json({ token: job.share_token });
  const token = randomBytes(16).toString('base64url');
  const { error } = await db.from('timemachine_jobs').update({ share_token: token }).eq('id', job.id);
  if (error) return dbFailure(error, 'create share');
  return Response.json({ token }, { status: 201 });
}
