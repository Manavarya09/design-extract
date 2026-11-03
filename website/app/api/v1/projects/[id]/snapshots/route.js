// GET /api/v1/projects/:id/snapshots   the project's snapshots, newest first (no data; fetch one for that)

import { authenticateApi, apiJson } from '../../../../../../lib/agency/service.js';
import { SNAPSHOT_LIST_COLUMNS, dbFailure, fail, ownedProject } from '../../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const ctx = await authenticateApi(request);
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const project = await ownedProject(ctx.db, ctx.user, id);
  if (!project) return fail(404, 'not_found', 'Project not found.');
  const { data, error } = await ctx.db.from('snapshots').select(SNAPSHOT_LIST_COLUMNS)
    .eq('project_id', project.id).eq('user_id', ctx.user.id).order('created_at', { ascending: false }).limit(200);
  if (error) return dbFailure(error, 'api snapshots');
  return apiJson({ project, snapshots: data }, ctx);
}
