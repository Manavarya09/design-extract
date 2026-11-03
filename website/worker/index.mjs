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

const WATCHDOG_MS = 4 * 60 * 1000; // a check never takes this long; if it does, Chromium is wedged

const once = process.argv.includes('--once');
const log = (...a) => console.log(new Date().toISOString(), '[worker]', ...a);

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

const concurrency = clampConcurrency(process.env.WORKER_CONCURRENCY);
const tickMs = Math.max(5000, Number(process.env.WORKER_TICK_MS) || 30_000);
const digestHour = Number.isFinite(Number(process.env.DIGEST_HOUR_UTC)) ? Number(process.env.DIGEST_HOUR_UTC) : 8;

const deps = await createDeps();
const bulkDeps = createBulkDeps();
const tmDeps = await createTimemachineDeps();
const state = { running: new Set() };
const deepDeps = createDeepDeps(deps);
const deepState = { running: null };
let stopping = false;
let lastHousekeeping = 0;
let wake = () => {};

async function watched(monitor) {
  const timer = setTimeout(() => {
    log('check exceeded the watchdog, exiting so the container restarts', monitor.id);
    process.exit(1); // the 30 minute lease hands the monitor back
  }, WATCHDOG_MS);
  try {
    const outcome = await runCheck(monitor, deps);
    log('checked', monitor.url, '->', outcome);
    return outcome;
  } finally {
    clearTimeout(timer);
  }
}

async function watchedDeep(job) {
  const timer = setTimeout(() => {
    log('deep job exceeded the watchdog, exiting so the container restarts', job.id);
    process.exit(1); // the lease hands the job back once
  }, DEEP_CAPS.maxMs + 10 * 60 * 1000);
  try {
    deepDeps.resetRequests();
    const outcome = await runDeepJob(job, deepDeps);
    log('deep job', job.id, '->', outcome);
    return outcome;
  } finally {
    clearTimeout(timer);
  }
}

async function housekeeping() {
  if (Date.now() - lastHousekeeping < 5 * 60 * 1000) return;
  lastHousekeeping = Date.now();
  try {
    const stale = await deepDeps.sweepStale();
    if (stale) log('failed stale deep jobs', stale);
    const resumed = await resumeQuotaMonitors(deps);
    if (resumed) log('resumed quota monitors', resumed);
    const daily = await runDaily(deps, { hourUtc: digestHour });
    if (daily) log('daily jobs', JSON.stringify(daily));
  } catch (err) {
    log('housekeeping failed', err.message);
  }
}

async function main() {
  log(`started: concurrency ${concurrency}, tick ${tickMs} ms, email ${process.env.RESEND_API_KEY ? 'on' : 'logged only'}`);
  do {
    await tick({ state, concurrency, claimDue: (n) => deps.claimDue(n), run: watched, log });
    await bulkTick({ state, concurrency, deps: bulkDeps, log });
    await deepTick({ state: deepState, claim: () => deepDeps.claim(), run: watchedDeep, log });
    await tickTimemachine({ state, concurrency, deps: tmDeps, log });
    if (!once) await housekeeping();
    if (once) {
      await Promise.all([...state.running, deepState.running].filter(Boolean));
      if (!state.running.size && !deepState.running) break;
    } else {
      await new Promise((r) => { wake = r; setTimeout(r, tickMs); });
    }
  } while (!stopping);

  if (state.running.size || deepState.running) {
    log('waiting for', state.running.size, 'running check(s)');
    await Promise.race([Promise.all([...state.running, deepState.running].filter(Boolean)), new Promise((r) => setTimeout(r, 60_000))]);
  }
  log('stopped');
  process.exit(0);
}

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { stopping = true; log(sig, 'received'); wake(); });
process.on('unhandledRejection', (err) => log('unhandled rejection', err?.message || err));

main().catch((err) => { log('fatal', err); process.exit(1); });
