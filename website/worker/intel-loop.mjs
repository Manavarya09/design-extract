// Picks up Market Intel checks next to the monitor checks. A check takes one
// browser slot in the same `state.running` set the monitor and Time Machine
// loops use, so intel never runs more browsers than WORKER_CONCURRENCY. The
// claim (claim_intel_jobs) is lane-aware: Agency, then Team, then Pro, each
// lane step worth ten minutes of waiting so nobody starves. Intel only takes
// a slot when no monitor is waiting for one this tick (monitors are claimed
// first in index.mjs), and at most one intel check runs at a time.

import { runIntelJob } from './intel.mjs';

const STALL_MS = 8 * 60 * 1000;   // eight pages and a design read never take this long

export async function tickIntel({ state, concurrency, deps, log = () => {}, wrap = (job, fn) => fn(), exit = (code) => process.exit(code) }) {
  if (state.running.size >= concurrency || state.intel) return null;
  let job;
  try {
    [job] = await deps.claimIntel(1);
  } catch (err) {
    log('intel claim failed', err.message);
    return null;
  }
  if (!job) return null;
  const timer = setTimeout(() => { log('intel check stalled, exiting so the container restarts', job.id); exit(1); }, STALL_MS);
  const p = Promise.resolve()
    .then(() => wrap(job, () => runIntelJob(job, deps)))
    .then((outcome) => log('intel', job.host, '->', outcome))
    .catch((err) => log('intel check crashed', job.id, err.message))
    .finally(() => { clearTimeout(timer); state.running.delete(p); state.intel = null; });
  state.running.add(p);
  state.intel = p;
  return job;
}
