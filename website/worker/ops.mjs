// The worker's side of the ops layer: job tracking, heartbeat and refunds.

import { runWithContext } from '../lib/ops/context.js';
import { getInflight } from '../lib/ops/inflight.js';
import { getMetrics, getSlowest } from '../lib/ops/metrics.js';

const FAILED = /fail|error|crash|blocked/i;

function hostOf(job) {
  try { return new URL(job?.url).hostname; } catch { return null; }
}

/**
 * Run one job as tracked work: it gets a request-style context (so credit
 * claims made by its rpc calls are recorded), an in-flight handle (so a
 * shutdown waits for it and refunds it if cut off), and duration/outcome
 * metrics. Returns whatever fn returns.
 */
export function trackJob(kind, job, fn, { inflight = getInflight(), metrics = getMetrics(), slowest = getSlowest(), now = Date.now } = {}) {
  const host = hostOf(job);
  const ctx = { reqId: `${kind}-${String(job?.id ?? '').slice(0, 8)}`, route: `worker/${kind}`, userHash: null, host, claims: new Set() };
  const handle = inflight.begin({ kind, route: ctx.route, host, claims: ctx.claims });
  const t0 = now();
  return runWithContext(ctx, async () => {
    let outcome = 'ok';
    try {
      const result = await fn();
      if (typeof result === 'string' && FAILED.test(result)) outcome = 'failed';
      return result;
    } catch (err) {
      outcome = 'failed';
      throw err;
    } finally {
      const ms = now() - t0;
      handle.done();
      metrics.inc('worker_jobs_total', { kind, outcome });
      if (outcome === 'failed') metrics.incWindowed('worker_job_failures_total', { kind });
      metrics.observe('worker_job_duration_ms', ms, { kind });
      if (host) slowest.add(host, ms);
    }
  });
}

export const noWrap = (job, fn) => fn();
