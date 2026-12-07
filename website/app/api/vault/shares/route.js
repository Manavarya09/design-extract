// GET  /api/vault/shares  your share links (newest first), live and not
// POST /api/vault/shares  { kind: 'snapshot' | 'compare' | 'project', a?, b?, project?, expires?: '1d' | '7d' | '30d' | 'never' }
//
// The public view is GET /api/share/:token, served at /s?t=. Revoke with
// DELETE /api/vault/shares/:token.

import { dbFailure, fail, requireUser, hostOf } from '../../../../lib/vault/core.js';
import { createShare } from '../../../../lib/dashboard/share-server.js';
import { SHARE_KINDS, expiryFor, ownerShare } from '../../../../lib/dashboard/share.js';
import { isUuid } from '../../../../lib/vault/files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const { data, error } = await db.from('shares').select('*').eq('user_id', user.id)
    .order('created_at', { ascending: false }).limit(100);
  if (error) return dbFailure(error, 'list shares');

  // A readable title for each link: the site, or the project's name.
  const snapIds = [...new Set(data.flatMap((s) => [s.a, s.b]).filter(Boolean))];
  const projIds = [...new Set(data.map((s) => s.project_id).filter(Boolean))];
  const [snaps, projs] = await Promise.all([
    snapIds.length ? db.from('snapshots').select('id, url, project_id, created_at').in('id', snapIds) : { data: [] },
    projIds.length ? db.from('projects').select('id, name').in('id', projIds) : { data: [] },
  ]);
  const snapBy = new Map((snaps.data || []).map((s) => [s.id, s]));
  const projBy = new Map((projs.data || []).map((p) => [p.id, p]));

  return Response.json({
    shares: data.map((s) => {
      const first = snapBy.get(s.a);
      return {
        ...ownerShare(s),
        title: s.kind === 'project' ? projBy.get(s.project_id)?.name || 'Project' : hostOf(first?.url || ''),
        project_id: s.project_id || first?.project_id || null,
      };
    }),
  }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const kind = String(body?.kind || '');
  if (!SHARE_KINDS.includes(kind)) return fail(400, 'bad_request', 'Say what to share.');
  for (const key of ['a', 'b', 'project']) {
    if (body?.[key] != null && !isUuid(String(body[key]))) return fail(400, 'bad_request', 'Bad id.');
  }
  const expiresAt = expiryFor(body?.expires ?? 'never');
  if (expiresAt === undefined) return fail(400, 'bad_expiry', 'That expiry is not allowed.');

  const made = await createShare(auth.db, auth.user, { kind, a: body?.a, b: body?.b, project: body?.project, expiresAt });
  if (made.response) return made.response;
  return Response.json({ share: ownerShare(made.share) }, { status: 201 });
}
