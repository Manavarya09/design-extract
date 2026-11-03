// GET /api/vault/stack/:projectId[?snapshot=<id>]
// The Stack X-ray for a project: the stack of one snapshot (the newest by
// default), grouped, and for Pro plans also versions, confidence, evidence and
// the changes between the project's snapshots. Free plans get names and groups.
// Any member of the project's workspace may read it.

import { dbFailure, fail, readLimits, requireUser } from '../../../../../lib/vault/core.js';
import { deepAllowed } from '../../../../../lib/deep.js';
import { buildStackView } from '../../../../../lib/stack-xray/view.js';
import { isUuid } from '../../../../../lib/vault/files.js';
import { projectAccess } from '../../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  const { id } = await params;
  const access = await projectAccess(db, user, id);
  if (access instanceof Response) return access;
  const { project } = access;

  const { data: rows, error } = await db.from('snapshots')
    .select('id, created_at, source, label, stack:data->stack')
    .eq('project_id', project.id).order('created_at', { ascending: true });
  if (error) return dbFailure(error, 'stack history');

  const wanted = new URL(request.url).searchParams.get('snapshot');
  if (wanted && !isUuid(wanted)) return fail(400, 'bad_request', 'Not a snapshot id.');
  const pick = wanted
    ? rows.find((r) => r.id === wanted)
    : [...rows].reverse().find((r) => Array.isArray(r.stack)) || rows[rows.length - 1];
  if (wanted && !pick) return fail(404, 'not_found', 'Snapshot not found.');

  let current = null;
  if (pick) {
    const { data, error: err } = await db.from('snapshots')
      .select('id, stack:data->stack, stackEvidence:data->stackEvidence').eq('id', pick.id).maybeSingle();
    if (err) return dbFailure(err, 'stack snapshot');
    current = data;
  }

  const pro = deepAllowed(await readLimits(db, user, project.workspace_id));
  return Response.json(buildStackView({ rows, current, pro }), { headers: { 'cache-control': 'private, no-store' } });
}
