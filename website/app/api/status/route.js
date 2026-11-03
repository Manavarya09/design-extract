// GET /api/status: the small public JSON behind designlang.app/status.
// Uptime, queue depth, the worker's last tick and p50/p95 run time. Nothing
// per-user. Cached for 15 seconds, with an ETag from the request layer.

import { buildPublicStatus, getQueueDepth, getReadiness, readWorkerStatus } from '../../../lib/ops/status.js';
import { getInflight } from '../../../lib/ops/inflight.js';
import { getMetrics } from '../../../lib/ops/metrics.js';
import { interactiveStats } from '../../../lib/rate-limit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const [worker, queue] = await Promise.all([readWorkerStatus(process.env.DATA_DIR), getQueueDepth()]);
  const readiness = getReadiness();
  const status = buildPublicStatus({
    ready: readiness.last() || (await readiness.run()),
    worker,
    queue,
    interactive: interactiveStats(),
    apiSamples: getMetrics().samples('run_duration_ms'),
    draining: getInflight().isDraining(),
  });
  return Response.json(status, {
    headers: { 'cache-control': 'public, max-age=15, stale-while-revalidate=30', 'access-control-allow-origin': '*' },
  });
}
