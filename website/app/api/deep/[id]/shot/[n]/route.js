// GET /api/deep/:id/shot/:n   page screenshot number n of a finished Deep Crawl (WebP)
// Only the job's owner can fetch. They live with the snapshot on the server
// disk and age out with it (410).

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fail, requireUser } from '../../../../../../lib/vault/core.js';
import { filesEnabled } from '../../../../../../lib/vault/files.js';
import { ownedJob } from '../../../../../../lib/deep/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id, n } = await params;
  const job = await ownedJob(auth.db, auth.user, id, 'id, snapshot_id, status');
  if (!job || !job.snapshot_id) return fail(404, 'not_found', 'Screenshot not found.');
  if (!/^\d{1,3}$/.test(n)) return fail(404, 'not_found', 'Screenshot not found.');
  if (!filesEnabled()) return fail(410, 'expired', 'This screenshot has expired.');
  try {
    const buf = await readFile(join(process.env.DATA_DIR, 'vault', job.snapshot_id, `deep-${Number(n)}.webp`));
    return new Response(buf, { headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=3600' } });
  } catch {
    return fail(410, 'expired', 'This screenshot has expired.');
  }
}
