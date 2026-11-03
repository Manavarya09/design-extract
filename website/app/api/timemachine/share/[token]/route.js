// GET /api/timemachine/share/:token  the read-only history, no sign-in.

import { adminClient, accountsConfigured } from '../../../../../lib/account.js';
import { fail } from '../../../../../lib/vault/core.js';
import { publicJob } from '../../../../../lib/timemachine/timeline.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{22}$/.test(token)) return fail(404, 'not_found', 'This link is not valid.');
  if (!accountsConfigured()) return fail(503, 'accounts_unavailable', 'Shared histories are unavailable right now.');
  const { data: job } = await adminClient().from('timemachine_jobs')
    .select('host, url, status, created_at, finished_at, summary, rebrands, timeline')
    .eq('share_token', token).eq('status', 'done').maybeSingle();
  if (!job) return fail(404, 'not_found', 'This link is not valid, or the owner turned it off.');
  return Response.json({ job: publicJob(job) }, { headers: { 'cache-control': 'public, max-age=60' } });
}
