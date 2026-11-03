// The worker's heartbeat file, the public status JSON and the admin snapshot.
//
// The worker is a separate container that shares the /data volume with the
// API. Every tick it writes DATA_DIR/ops/worker.json (atomically); the API
// reads it for the status page, /api/metrics and /admin/ops. A heartbeat older
// than STALE_MS means the worker is down or wedged.

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { shared } from './context.js';
import { createReadiness, defaultChecks, processStartedAt } from './health.js';
import { getInflight } from './inflight.js';
import { getMetrics, getSlowest, quantile } from './metrics.js';
import { breakerSnapshots } from './breaker.js';
import { getDiskGuard } from './disk.js';
import { sharedBrowserPool } from './browser-guard.js';

export const WORKER_FILE = 'ops/worker.json';
export const STALE_MS = 3 * 60_000;

export async function writeWorkerStatus(dataDir, status) {
  if (!dataDir) return false;
  const file = join(dataDir, WORKER_FILE);
  await mkdir(join(dataDir, 'ops'), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(status));
  await rename(tmp, file);
  return true;
}

export async function readWorkerStatus(dataDir, now = Date.now()) {
  if (!dataDir) return null;
  try {
    const s = JSON.parse(await readFile(join(dataDir, WORKER_FILE), 'utf8'));
    const ageMs = s.lastTickAt ? now - Date.parse(s.lastTickAt) : null;
    return { ...s, ageMs, healthy: ageMs != null && ageMs < STALE_MS && !s.fatal };
  } catch {
    return null;
  }
}

// What the worker puts in its heartbeat: enough for the status page and the
// admin view, nothing about users.
export function buildWorkerStatus({ startedAt, lastTickAt, tickCount, running, concurrency, draining, diskPaused, metrics, slowest, lastError }) {
  const samples = metrics.samples('worker_job_duration_ms').slice(-200);
  return {
    pid: process.pid, startedAt, lastTickAt, tickCount, running, concurrency, draining, diskPaused,
    jobs: {
      done: metrics.counterValue('worker_jobs_total', { outcome: 'ok' }),
      failed: metrics.counterValue('worker_jobs_total', { outcome: 'failed' }),
    },
    failuresHourly: metrics.hourly('worker_job_failures_total'),
    samples,
    slowest,
    lastError: lastError || null,
    rssMb: Math.round(process.memoryUsage().rss / 1048576),
  };
}

export function getReadiness() {
  return shared('readiness', () => createReadiness({
    checks: defaultChecks(), ttlMs: 15_000, isDraining: () => getInflight().isDraining(),
  }));
}

// ---- queue depth (cached, from Postgres) ----------------------------------

async function countRows(db, table, apply) {
  const q = db.from(table).select('id', { count: 'exact', head: true });
  const { count, error } = await apply(q);
  return error ? null : count;
}

export async function queueDepthFromDb(db, nowIso = new Date().toISOString()) {
  const [monitorsDue, deepQueued, bulkQueued, timemachineQueued] = await Promise.all([
    countRows(db, 'monitors', (q) => q.in('status', ['active', 'failing']).lte('next_run_at', nowIso)),
    countRows(db, 'deep_jobs', (q) => q.eq('status', 'queued')),
    countRows(db, 'bulk_jobs', (q) => q.eq('status', 'queued')),
    countRows(db, 'timemachine_jobs', (q) => q.eq('status', 'queued')),
  ]);
  return { monitorsDue, deepQueued, bulkQueued, timemachineQueued };
}

let queueCache = { at: 0, value: null };
export async function getQueueDepth({ ttlMs = 15_000, now = Date.now, load } = {}) {
  if (now() - queueCache.at < ttlMs) return queueCache.value;
  let value = null;
  try {
    const loader = load || (async () => {
      const { accountsConfigured, adminClient } = await import('../account.js');
      return accountsConfigured() ? queueDepthFromDb(adminClient()) : null;
    });
    value = await loader();
  } catch { value = null; }
  queueCache = { at: now(), value };
  return value;
}

// ---- public status ---------------------------------------------------------

export function combineDurations(apiSamples, workerSamples) {
  const all = [...apiSamples, ...(workerSamples || [])].sort((a, b) => a - b);
  return { count: all.length, p50Ms: quantile(all, 0.5), p95Ms: quantile(all, 0.95) };
}

/**
 * The small public JSON behind /status. Nothing here is per-user or secret.
 * state: 'operational' | 'degraded' | 'down'
 */
export function buildPublicStatus({ now = Date.now(), ready, worker, queue, interactive, apiSamples, draining = false }) {
  const workerKnown = worker != null;
  const workerOk = !workerKnown || worker.healthy;
  let state = 'operational';
  if (ready && !ready.ok) state = 'down';
  else if (draining || !workerOk || (ready && ready.status === 'degraded')) state = 'degraded';
  const pending = queue ? (queue.monitorsDue ?? 0) + (queue.deepQueued ?? 0) + (queue.bulkQueued ?? 0) + (queue.timemachineQueued ?? 0) : null;
  const dur = combineDurations(apiSamples, worker?.samples);
  return {
    state,
    updatedAt: new Date(now).toISOString(),
    uptimeSeconds: Math.round((now - processStartedAt()) / 1000),
    startedAt: new Date(processStartedAt()).toISOString(),
    queue: {
      live: { active: interactive?.active ?? 0, waiting: interactive?.queued ?? 0 },
      background: pending,
    },
    worker: workerKnown
      ? { healthy: worker.healthy, lastTickAt: worker.lastTickAt || null, lastTickAgeSeconds: worker.ageMs == null ? null : Math.round(worker.ageMs / 1000) }
      : { healthy: null, lastTickAt: null, lastTickAgeSeconds: null },
    extraction: { p50Ms: dur.p50Ms, p95Ms: dur.p95Ms, samples: dur.count },
  };
}

// ---- admin snapshot --------------------------------------------------------

function aggregateRuns(rows, now = Date.now()) {
  const HOUR = 3_600_000;
  const end = Math.floor(now / HOUR) * HOUR;
  const buckets = new Map();
  const byTool = {};
  let credits = 0;
  for (const r of rows) {
    const h = Math.floor(Date.parse(r.created_at) / HOUR) * HOUR;
    buckets.set(h, (buckets.get(h) || 0) + 1);
    const units = Number(r.units) || 1;
    credits += units;
    byTool[r.tool] = (byTool[r.tool] || 0) + units;
  }
  const perHour = [];
  for (let i = 23; i >= 0; i--) perHour.push({ hour: new Date(end - i * HOUR).toISOString(), runs: buckets.get(end - i * HOUR) || 0 });
  return { perHour, creditBurn24h: credits, creditsByTool: byTool, truncated: rows.length >= 5000 };
}

export async function runsFromDb(db, now = Date.now()) {
  const since = new Date(now - 24 * 3_600_000).toISOString();
  const { data, error } = await db.from('runs').select('created_at, tool, units').gte('created_at', since).limit(5000);
  if (error) return { error: error.message, perHour: [], creditBurn24h: null, creditsByTool: {} };
  return aggregateRuns(data || [], now);
}
export { aggregateRuns };

export async function buildAdminSnapshot({ dataDir = process.env.DATA_DIR, now = Date.now() } = {}) {
  const m = getMetrics();
  const sem = (await import('../rate-limit.js')).interactiveStats();
  let runs = null;
  try {
    const { accountsConfigured, adminClient } = await import('../account.js');
    runs = accountsConfigured() ? await runsFromDb(adminClient(), now) : null;
  } catch (err) { runs = { error: String(err?.message || err), perHour: [] }; }
  const worker = await readWorkerStatus(dataDir, now);
  const slowest = [...getSlowest().list(), ...(worker?.slowest || [])].sort((a, b) => b.ms - a.ms).slice(0, 15);
  return {
    generatedAt: new Date(now).toISOString(),
    queues: { interactive: sem, background: await getQueueDepth() },
    runs,
    failures: {
      api: m.hourly('credits_refunded_total'), // a failed live run hands its credits back
      http5xx: m.hourly('http_5xx_total'),
      worker: worker?.failuresHourly || null,
    },
    slowest,
    worker: worker && { ...worker, samples: undefined, slowest: undefined },
    ready: getReadiness().last(),
    breakers: breakerSnapshots(),
    disk: getDiskGuard()?.snapshot() || null,
    browser: sharedBrowserPool().stats(),
    process: { uptimeSeconds: Math.round((now - processStartedAt()) / 1000), rssMb: Math.round(process.memoryUsage().rss / 1048576), inflight: getInflight().list() },
    http: { requests: m.counterTotal('http_requests_total'), errors5xx: m.counterTotal('http_5xx_total') },
  };
}
