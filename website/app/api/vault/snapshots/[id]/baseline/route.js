// POST /api/vault/snapshots/:id/baseline
// Make this snapshot the baseline of its page: the monitor on that page diffs
// against it from now on. This is the rollback: pick the version you trust.
// Needs the editor role.

import { dbFailure, requireUser, sqlRefusal } from '../../../../../../lib/vault/core.js';
import { snapshotAccess } from '../../../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  const access = await snapshotAccess(auth.db, auth.user, id, 'snapshot.baseline', 'id');
  if (access instanceof Response) return access;

  const { data, error } = await auth.db.rpc('set_baseline', { p_user: auth.user.id, p_snapshot: id });
  if (error) return sqlRefusal(error) || dbFailure(error, 'set_baseline');
  return Response.json({ snapshot_id: id, monitors_updated: data?.monitors_updated ?? 0 });
}
