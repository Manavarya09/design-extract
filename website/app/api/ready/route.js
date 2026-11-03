// GET /api/ready: readiness. Checks Supabase, disk, the browser, the egress
// proxy and the firewall flag. 200 when this instance can serve live runs, 503
// when not (or while it is draining for a restart). The per-check detail is
// only included for a caller with the METRICS_TOKEN; everyone else gets the
// verdict and which checks failed.

import { getReadiness } from '../../../lib/ops/status.js';
import { tokenMatches } from '../../../lib/ops/admin.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const fresh = new URL(request.url).searchParams.get('fresh') === '1';
  const r = await getReadiness().run({ fresh });
  const detailed = tokenMatches(request.headers.get('authorization'), process.env.METRICS_TOKEN);
  const body = detailed
    ? r
    : { ok: r.ok, status: r.status, checkedAt: r.checkedAt, failing: r.checks.filter((c) => !c.ok).map((c) => c.name) };
  return Response.json(body, { status: r.ok ? 200 : 503, headers: { 'cache-control': 'no-store' } });
}
