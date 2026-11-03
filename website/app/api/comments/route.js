// GET  /api/comments?snapshot=<id>   every comment on a snapshot (and on its tokens and components), oldest first,
//                                    with the people who can be @mentioned. Any member can read.
// POST /api/comments { snapshot_id, kind: 'snapshot' | 'token' | 'component', key?, body, parent_id? }
//                                    add a comment or a reply. Editors and above. @mentions are emailed.

import { snapshotAccess } from '../../../lib/workspace/access.js';
import { handleOf } from '../../../lib/workspace/invites.js';
import { membersWithEmail, postComment } from '../../../lib/workspace/service.js';
import { fail, noStore, readBody, requireUser, rpcFailure } from '../../../lib/workspace/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const snapshotId = new URL(request.url).searchParams.get('snapshot');
  const access = await snapshotAccess(auth.db, auth.user, snapshotId, 'comment.read', 'id, project_id, workspace_id');
  if (access instanceof Response) return access;
  const { snapshot, role } = access;

  const { data, error } = await auth.db.from('comments')
    .select('id, parent_id, target_kind, target_key, author_id, body, mentions, resolved_at, created_at, edited_at')
    .eq('snapshot_id', snapshot.id).order('created_at', { ascending: true }).limit(500);
  if (error) return rpcFailure(error, 'list comments');

  const members = await membersWithEmail(auth.db, snapshot.workspace_id);
  const people = members.map((m) => ({ user_id: m.user_id, handle: handleOf(m.email), role: m.role }));
  const handle = new Map(people.map((p) => [p.user_id, p.handle]));
  return Response.json({
    role,
    you: auth.user.id,
    people: people.filter((p) => p.handle),
    comments: data.map((c) => ({ ...c, author: handle.get(c.author_id) || null })),
  }, { headers: noStore });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (typeof body.snapshot_id !== 'string') return fail(400, 'bad_request', 'snapshot_id is required.');

  const out = await postComment(auth.db, auth.user, body);
  if (out.error) return out.error.response || rpcFailure(out.error, 'add_comment');
  return Response.json(out.value, { status: 201 });
}
