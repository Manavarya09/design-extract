// The monitor worker. Runs as its own container next to the API:
//
//   node worker/index.mjs            from website/ (what docker compose runs)
//   node worker/index.mjs --once     claim and finish what is due now, then exit
//
// Every WORKER_TICK_MS (30 s) it claims due monitors from Postgres with
// claim_due_monitors() (FOR UPDATE SKIP LOCKED, 30 minute lease), checks up to
// WORKER_CONCURRENCY (1, at most 2) at a time, and runs the daily jobs
// (digest, sweeper, pruning, size check) and the monthly quota resume.
// It is a `.mjs` because website/package.json has no "type": "module".

import { randomBytes } from 'node:crypto';
import { clampConcurrency } from '../lib/monitor-logic.js';
import { runCheck } from './check.mjs';
import { tick } from './loop.mjs';
import { runDaily, resumeQuotaMonitors } from './daily.mjs';
import { createDeps } from './deps.mjs';
import { createBulkDeps } from './bulk-deps.mjs';
import { bulkTick } from './bulk.mjs';
import { createDeepDeps } from './deep-deps.mjs';
import { deepTick } from './deep-loop.mjs';
import { runDeepJob } from './deep.mjs';
import { DEEP_CAPS } from '../lib/deep/limits.js';
import { createTimemachineDeps } from './timemachine-deps.mjs';
import { tickTimemachine } from './timemachine-loop.mjs';
import { createIntelDeps } from './intel-deps.mjs';
import { tickIntel } from './intel-loop.mjs';
import { createLogger, captureConsole } from '../lib/ops/log.js';
import { shared } from '../lib/ops/context.js';
import { getInflight } from '../lib/ops/inflight.js';
import { getMetrics, getSlowest } from '../lib/ops/metrics.js';
import { getDiskGuard, evictLru, MB } from '../lib/ops/disk.js';
import { createReaper } from '../lib/ops/browser-guard.js';
import { resolveLimits } from '../lib/ops/limits.js';
import { adminClient } from '../lib/account.js';
import { buildWorkerStatus, writeWorkerStatus } from '../lib/ops/status.js';
import { trackJob } from './ops.mjs';

const WATCHDOG_MS = 4 * 60 * 1000; // a check never takes this long; if it does, Chromium is wedged

const once = process.argv.includes('--once');
const logger = shared('logger', () => createLogger({ base: { service: 'worker' } }));
captureConsole(logger); // every console line from here on is redacted JSON
const log = (...a) => console.log('[worker]', ...a);

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  log('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
  process.exit(1);
}
if (!process.env.WORKER_HMAC_SECRET) {
  if (process.env.RESEND_API_KEY) {
    log('WORKER_HMAC_SECRET is required when RESEND_API_KEY is set (it signs unsubscribe links)');
    process.exit(1);
  }
  process.env.WORKER_HMAC_SECRET = randomBytes(24).toString('hex'); // dev only: links die with the process
  log('WORKER_HMAC_SECRET not set; using a throwaway one (fine without email)');
}

const limits = resolveLimits();
const concurrency = Math.min(clampConcurrency(process.env.WORKER_CONCURRENCY), limits.globalCap);
const tickMs = Math.max(5000, Number(process.env.WORKER_TICK_MS) || 30_000);
const digestHour = Number.isFinite(Number(process.env.DIGEST_HOUR_UTC)) ? Number(process.env.DIGEST_HOUR_UTC) : 8;

const deps = await createDeps();
const bulkDeps = createBulkDeps();
const tmDeps = await createTimemachineDeps();
// Market Intel: its checks share the browser slots below; its Monday brief runs from runDaily.
const intelDeps = await createIntelDeps(deps, adminClient());
deps.intel = intelDeps;
const state = { running: new Set() };
const deepDeps = createDeepDeps(deps);
const deepState = { running: null };
const inflight = getInflight();
const metrics = getMetrics();
const disk = getDiskGuard();
const startedAt = new Date().toISOString();
const drainMs = Number(process.env.WORKER_DRAIN_MS) || 60_000;
let tickCount = 0;
let lastError = null;
const refund = async (runId) => {
  const { error } = await adminClient().rpc('release_credits', { p_run_id: runId });
  if (error) throw new Error(error.message);
};
// A wedged browser: hand back the credits the stuck jobs took, then exit so
// Docker restarts the container (their leases return the work).
async function exitWedged() {
  await inflight.drain({ timeoutMs: 0, refund, refundTimeoutMs: 5000 }).catch(() => {});
  process.exit(1);
}
let stopping = false;
let lastHousekeeping = 0;
let wake = () => {};

async function watched(monitor) {
  const timer = setTimeout(() => {
    log('check exceeded the watchdog, exiting so the container restarts', monitor.id);
    exitWedged(); // the 30 minute lease hands the monitor back
  }, WATCHDOG_MS);
  try {
    const outcome = await trackJob('monitor', monitor, () => runCheck(monitor, deps));
    log('checked', monitor.url, '->', outcome);
    return outcome;
  } finally {
    clearTimeout(timer);
  }
}

async function watchedDeep(job) {
  const timer = setTimeout(() => {
    log('deep job exceeded the watchdog, exiting so the container restarts', job.id);
    exitWedged(); // the lease hands the job back once
  }, DEEP_CAPS.maxMs + 10 * 60 * 1000);
  try {
    deepDeps.resetRequests();
    const outcome = await trackJob('deep', job, () => runDeepJob(job, deepDeps));
    log('deep job', job.id, '->', outcome);
    return outcome;
  } finally {
    clearTimeout(timer);
  }
}

async function heartbeat() {
  try {
    await writeWorkerStatus(process.env.DATA_DIR, buildWorkerStatus({
      startedAt, lastTickAt: new Date().toISOString(), tickCount,
      running: { jobs: state.running.size, deep: deepState.running ? 1 : 0 },
      concurrency, draining: inflight.isDraining(), diskPaused: !!disk?.paused(),
      metrics, slowest: getSlowest().list(), lastError,
    }));
  } catch (err) {
    log('heartbeat failed', err.message);
  }
}

async function trimCaches() {
  if (!process.env.DATA_DIR) return;
  const snap = disk?.snapshot();
  const res = await evictLru({
    root: process.env.DATA_DIR,
    maxBytes: (Number(process.env.CACHE_MAX_MB) || 2048) * MB,
    freeBytes: snap?.freeBytes ?? null,
    freeTargetBytes: snap?.paused ? snap.minFreeBytes * 1.25 : null,
  });
  if (res.removed) log('cache evicted', JSON.stringify(res));
}

async function housekeeping() {
  if (Date.now() - lastHousekeeping < 5 * 60 * 1000) return;
  lastHousekeeping = Date.now();
  try {
    await trimCaches().catch((e) => log('cache eviction failed', e.message));
    getSlowest().prune();
    const stale = await deepDeps.sweepStale();
    if (stale) log('failed stale deep jobs', stale);
    const resumed = await resumeQuotaMonitors(deps);
    if (resumed) log('resumed quota monitors', resumed);
    const daily = await runDaily(deps, { hourUtc: digestHour });
    if (daily) log('daily jobs', JSON.stringify(daily));
  } catch (err) {
    lastError = `housekeeping: ${err.message}`;
    log('housekeeping failed', err.message);
  }
}

async function main() {
  log(`started: concurrency ${concurrency}, tick ${tickMs} ms, email ${process.env.RESEND_API_KEY ? 'on' : 'logged only'}`);
  disk?.start();
  const reaper = createReaper({
    capBytes: (Number(process.env.BROWSER_MEM_MB) || 1800) * MB,
    onKill: (b) => { metrics.inc('browser_reaped_total'); log('browser killed for exceeding its memory cap', b.pid, Math.round(b.rssBytes / MB), 'MB'); },
  });
  reaper.start();
  do {
    tickCount += 1;
    // Under the disk floor no new heavy job is claimed; running ones finish.
    if (disk?.paused()) {
      log('disk is low, not claiming new jobs');
    } else if (!inflight.isDraining()) {
      await tick({ state, concurrency, claimDue: (n) => deps.claimDue(n), run: watched, log });
      await bulkTick({ state, concurrency, deps: bulkDeps, log, wrap: (job, fn) => trackJob('bulk', job, fn) });
      await deepTick({ state: deepState, claim: () => deepDeps.claim(), run: watchedDeep, log });
      await tickTimemachine({ state, concurrency, deps: tmDeps, log, wrap: (job, fn) => trackJob('timemachine', job, fn) });
      await tickIntel({ state, concurrency, deps: intelDeps, log, wrap: (job, fn) => trackJob('intel', job, fn), exit: () => exitWedged() });
    }
    if (!once) { await housekeeping(); await heartbeat(); }
    if (once) {
      await Promise.all([...state.running, deepState.running].filter(Boolean));
      if (!state.running.size && !deepState.running) break;
    } else {
      await new Promise((r) => { wake = r; setTimeout(r, tickMs); });
    }
  } while (!stopping);

  // Drain: let running jobs finish; whatever is left at the deadline is cut off
  // and its claimed credits are refunded (the lease hands the job back later).
  log('draining', inflight.size(), 'job(s)');
  const drained = await inflight.drain({
    timeoutMs: drainMs,
    refund,
  });
  log('drained', JSON.stringify(drained));
  await intelDeps.closeBrowser().catch(() => {});
  if (!once) await heartbeat();
  log('stopped');
  process.exit(0);
}

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { stopping = true; inflight.startDraining(); log(sig, 'received'); wake(); });
process.on('unhandledRejection', (err) => { lastError = `unhandled: ${err?.message || err}`; log('unhandled rejection', err?.message || err); });

main().catch((err) => { log('fatal', err); process.exit(1); });
