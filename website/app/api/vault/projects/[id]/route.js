// GET /api/vault/projects/:id  the project, its snapshot timeline (newest first)
// and the full newest snapshot (or the one named by ?snapshot=).

import {
  SNAPSHOT_LIST_COLUMNS, dbFailure, ownedSnapshot, readLimits, requireUser,
} from '../../../../../lib/vault/core.js';
import { projectAccess } from '../../../../../lib/workspace/access.js';
import { deepAllowed } from '../../../../../lib/deep.js';
import { stripStackForFree } from '../../../../../lib/stack-xray/view.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const { id } = await params;
  const access = await projectAccess(db, user, id);
  if (access instanceof Response) return access;
  const { project, role } = access;

  const { data: timeline, error } = await db.from('snapshots').select(SNAPSHOT_LIST_COLUMNS)
    .eq('project_id', project.id).order('created_at', { ascending: false });
  if (error) return dbFailure(error, 'project timeline');

  const wanted = new URL(request.url).searchParams.get('snapshot');
  const pick = wanted ? timeline.find((s) => s.id === wanted) : timeline[0];
  const found = pick ? await ownedSnapshot(db, user, pick.id) : null;

  const limits = await readLimits(db, user, project.workspace_id);
  // Stack versions and evidence are a Pro part of the Stack X-ray, same check as /api/vault/stack.
  const current = found && !deepAllowed(limits) ? stripStackForFree(found) : found;
  return Response.json({ project, role, timeline, current, limits });
}
