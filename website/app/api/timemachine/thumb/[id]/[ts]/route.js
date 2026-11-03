// GET /api/timemachine/thumb/:jobId/:ts  one capture's thumbnail, for the owner.

import { fail, requireUser } from '../../../../../../lib/vault/core.js';
import { isUuid } from '../../../../../../lib/vault/files.js';
import { readThumb } from '../../../../../../lib/timemachine/images.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id, ts } = await params;
  if (!isUuid(id) || !/^\d{14}$/.test(ts)) return fail(404, 'not_found', 'Not found.');
  const { data: job } = await auth.db.from('timemachine_jobs').select('id').eq('id', id).eq('user_id', auth.user.id).maybeSingle();
  if (!job) return fail(404, 'not_found', 'Not found.');
  const buf = await readThumb(process.env.DATA_DIR, id, ts);
  if (!buf) return fail(410, 'expired', 'This thumbnail is no longer stored.');
  return new Response(buf, { headers: { 'content-type': 'image/webp', 'cache-control': 'private, max-age=3600' } });
}
