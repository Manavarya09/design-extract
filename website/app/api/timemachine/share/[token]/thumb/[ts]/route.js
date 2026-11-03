// GET /api/timemachine/share/:token/thumb/:ts  one capture's thumbnail, no sign-in.

import { adminClient, accountsConfigured } from '../../../../../../../lib/account.js';
import { fail } from '../../../../../../../lib/vault/core.js';
import { readThumb } from '../../../../../../../lib/timemachine/images.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { token, ts } = await params;
  if (!/^[A-Za-z0-9_-]{22}$/.test(token) || !/^\d{14}$/.test(ts)) return fail(404, 'not_found', 'Not found.');
  if (!accountsConfigured()) return fail(503, 'accounts_unavailable', 'Unavailable right now.');
  const { data: job } = await adminClient().from('timemachine_jobs').select('id')
    .eq('share_token', token).eq('status', 'done').maybeSingle();
  if (!job) return fail(404, 'not_found', 'Not found.');
  const buf = await readThumb(process.env.DATA_DIR, job.id, ts);
  if (!buf) return fail(410, 'expired', 'This thumbnail is no longer stored.');
  return new Response(buf, { headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=3600' } });
}
