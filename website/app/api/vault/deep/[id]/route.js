// GET /api/vault/deep/:snapshotId           the deep manifest (responsive deltas,
//                                           tokens, interactions, animations), with
//                                           which stored files are still there
// GET /api/vault/deep/:snapshotId?f=<file>  one stored screenshot or the scroll video
// Only members of the snapshot's workspace can fetch. A file that has expired is a 410, and a
// snapshot with no deep run is a 404.

import { fail, requireUser } from '../../../../../lib/vault/core.js';
import { isUuid } from '../../../../../lib/vault/files.js';
import { snapshotAccess } from '../../../../../lib/workspace/access.js';
import { isSafeDeepFile, manifestFiles, readDeepFile, readDeepManifest } from '../../../../../lib/vault/deep-files.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isUuid(id)) return fail(404, 'not_found', 'Snapshot not found.');

  // Any member of the snapshot's workspace may read what was captured with it.
  const access = await snapshotAccess(auth.db, auth.user, id, 'workspace.view', 'id, workspace_id');
  if (access instanceof Response) return fail(404, 'not_found', 'Snapshot not found.');

  const manifest = await readDeepManifest(id);
  if (!manifest) return fail(404, 'no_deep', 'No responsive or interaction capture was saved with this snapshot.');

  const name = new URL(request.url).searchParams.get('f');
  if (!name) return Response.json(manifest, { headers: { 'cache-control': 'private, no-store' } });

  // Only files the manifest names can be read.
  if (!isSafeDeepFile(name) || !manifestFiles(manifest).includes(name)) return fail(404, 'not_found', 'No such file.');
  const file = await readDeepFile(id, name);
  if (!file) return fail(410, 'expired', 'This file has expired.');
  return new Response(file.buffer, {
    headers: { 'content-type': file.type, 'cache-control': 'private, max-age=3600', 'content-length': String(file.buffer.length) },
  });
}
