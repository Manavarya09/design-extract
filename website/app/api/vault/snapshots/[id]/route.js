// GET  /api/vault/snapshots/:id  one snapshot with its data
// POST /api/vault/snapshots/:id  { label?, pinned? } the only two things that can change

import { dbFailure, fail, ownedSnapshot, requireUser } from '../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const snapshot = await ownedSnapshot(auth.db, auth.user, id);
  if (!snapshot) return fail(404, 'not_found', 'Snapshot not found.');
  return Response.json({ snapshot });
}

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  let body;
  try { body = await request.json(); } catch { return fail(400, 'bad_request', 'Invalid JSON body.'); }

  const patch = {};
  if (typeof body?.pinned === 'boolean') patch.pinned = body.pinned;
  if (body && 'label' in body) patch.label = body.label ? String(body.label).trim().slice(0, 80) : null;
  if (!Object.keys(patch).length) return fail(400, 'bad_request', 'Nothing to change.');

  const { data, error } = await auth.db.from('snapshots').update(patch)
    .eq('id', id).eq('user_id', auth.user.id)
    .select('id, project_id, url, source, label, pinned, has_screenshot, has_bundle, created_at').maybeSingle();
  if (error) return dbFailure(error, 'update snapshot');
  if (!data) return fail(404, 'not_found', 'Snapshot not found.');
  return Response.json({ snapshot: data });
}
