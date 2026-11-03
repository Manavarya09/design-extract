// GET /api/metrics: Prometheus text (or ?format=json). Needs
// `Authorization: Bearer $METRICS_TOKEN`; 404 when METRICS_TOKEN is unset or
// the token is wrong.

import { getMetrics } from '../../../lib/ops/metrics.js';
import { getInflight } from '../../../lib/ops/inflight.js';
import { tokenMatches, notFound } from '../../../lib/ops/admin.js';
import { getDiskGuard } from '../../../lib/ops/disk.js';
import { sharedBrowserPool } from '../../../lib/ops/browser-guard.js';
import { breakerSnapshots } from '../../../lib/ops/breaker.js';
import { readWorkerStatus } from '../../../lib/ops/status.js';
import { interactiveStats } from '../../../lib/rate-limit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!tokenMatches(request.headers.get('authorization'), process.env.METRICS_TOKEN)) return notFound();
  const m = getMetrics();
  m.set('process_resident_memory_bytes', process.memoryUsage().rss, {}, 'Resident set size of the API process.');
  m.set('process_uptime_seconds', Math.round(process.uptime()));
  m.set('inflight_work', getInflight().size(), {}, 'API requests and browser runs in flight.');
  const sem = interactiveStats();
  m.set('interactive_active', sem.active);
  m.set('interactive_queued', sem.queued);
  const disk = getDiskGuard()?.snapshot();
  if (disk?.freeBytes != null) m.set('disk_free_bytes', disk.freeBytes);
  if (disk) m.set('disk_paused', disk.paused ? 1 : 0);
  m.set('browser_pool_leases', sharedBrowserPool().stats().leases);
  for (const b of breakerSnapshots()) m.set('circuit_open', b.state === 'open' ? 1 : 0, { breaker: b.name });
  const worker = await readWorkerStatus(process.env.DATA_DIR);
  if (worker) {
    m.set('worker_last_tick_age_seconds', Math.round((worker.ageMs ?? 0) / 1000));
    m.set('worker_healthy', worker.healthy ? 1 : 0);
    m.set('worker_jobs_done', worker.jobs?.done ?? 0);
    m.set('worker_jobs_failed', worker.jobs?.failed ?? 0);
  }
  if (new URL(request.url).searchParams.get('format') === 'json') {
    return Response.json(m.snapshot(), { headers: { 'cache-control': 'no-store' } });
  }
  return new Response(m.render(), { headers: { 'content-type': 'text/plain; version=0.0.4; charset=utf-8', 'cache-control': 'no-store' } });
}
