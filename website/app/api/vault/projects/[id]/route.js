// GET /api/vault/projects/:id  the project, its snapshot timeline (newest first)
// and the full newest snapshot (or the one named by ?snapshot=).

import {
  SNAPSHOT_LIST_COLUMNS, dbFailure, fail, ownedProject, ownedSnapshot, readLimits, requireUser,
} from '../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const { id } = await params;
  const project = await ownedProject(db, user, id);
  if (!project) return fail(404, 'not_found', 'Project not found.');

  const { data: timeline, error } = await db.from('snapshots').select(SNAPSHOT_LIST_COLUMNS)
    .eq('project_id', project.id).eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) return dbFailure(error, 'project timeline');

  const wanted = new URL(request.url).searchParams.get('snapshot');
  const pick = wanted ? timeline.find((s) => s.id === wanted) : timeline[0];
  const current = pick ? await ownedSnapshot(db, user, pick.id) : null;

  return Response.json({ project, timeline, current, limits: await readLimits(db, user) });
}
