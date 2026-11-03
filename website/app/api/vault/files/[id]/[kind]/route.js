// GET /api/vault/files/:snapshotId/shot            the screenshot (WebP)
// GET /api/vault/files/:snapshotId/bundle?f=<name> one export file as a download
// GET /api/vault/files/:snapshotId/bundle          which export files exist
// Only the snapshot's owner can fetch. A file that has aged out is a 410.

import { BUNDLE_FILES } from '../../../../../../lib/vault/bundle.js';
import { readBundle, readShot } from '../../../../../../lib/vault/files.js';
import { fail, requireUser } from '../../../../../../lib/vault/core.js';
import { isUuid } from '../../../../../../lib/vault/files.js';
import { snapshotAccess } from '../../../../../../lib/workspace/access.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TYPES = { json: 'application/json', css: 'text/css', md: 'text/markdown' };

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id, kind } = await params;
  if (!isUuid(id)) return fail(404, 'not_found', 'Snapshot not found.');

  const access = await snapshotAccess(auth.db, auth.user, id, 'workspace.view', 'id, url, workspace_id');
  if (access instanceof Response) return access;

  if (kind === 'shot') {
    const buf = await readShot(id);
    if (!buf) return fail(410, 'expired', 'This screenshot has expired.');
    return new Response(buf, { headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=3600' } });
  }

  if (kind === 'bundle') {
    const bundle = await readBundle(id);
    if (!bundle) return fail(410, 'expired', 'These export files have expired.');
    const name = new URL(request.url).searchParams.get('f');
    if (!name) return Response.json({ files: Object.keys(bundle.files).filter((f) => Object.hasOwn(BUNDLE_FILES, f)).map((f) => ({ name: f, label: BUNDLE_FILES[f] || f })) });
    if (!Object.hasOwn(BUNDLE_FILES, name) || typeof bundle.files[name] !== 'string') return fail(404, 'not_found', 'No such file.');
    const ext = name.split('.').pop();
    return new Response(bundle.files[name], {
      headers: {
        'content-type': `${TYPES[ext] || 'text/plain'}; charset=utf-8`,
        'content-disposition': `attachment; filename="${name}"`,
        'cache-control': 'private, no-store',
      },
    });
  }
  return fail(404, 'not_found', 'Unknown file.');
}
