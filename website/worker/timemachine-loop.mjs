// Picks up Time Machine jobs next to the monitor checks. A job takes one
// browser slot, counted in the same `state.running` set the monitor loop uses,
// so monitors and histories share the worker's concurrency limit.

import { runTimemachineJob } from './timemachine.mjs';

const STALL_MS = 6 * 60 * 1000; // a capture never takes this long; if the job goes quiet, Chromium is wedged

/**
 * One pass. Starts at most one job when a slot is free. Returns the job started, or null.
 *   state { running: Set<promise> }  shared with the monitor loop
 */
export async function tickTimemachine({ state, concurrency, deps, log = () => {}, wrap = (job, fn) => fn(), exit = (code) => process.exit(code) }) {
  if (state.running.size >= concurrency) return null;
  let job;
  try {
    job = await deps.claim();
  } catch (err) {
    log('timemachine claim failed', err.message);
    return null;
  }
  if (!job) return null;

  let timer;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      log('timemachine job stalled, exiting so the container restarts', job.id);
      exit(1); // the 15 minute lease hands the job back
    }, STALL_MS);
  };
  arm();
  const watched = { ...deps, progress: async (...a) => { arm(); return deps.progress(...a); } };

  log('timemachine job', job.id, job.host, `${job.picks?.length || 0} captures`);
  const p = Promise.resolve()
    .then(() => wrap(job, () => runTimemachineJob(job, watched)))
    .then((outcome) => log('timemachine job finished', job.id, outcome))
    .catch((err) => log('timemachine job crashed', job.id, err.message))
    .finally(() => { clearTimeout(timer); state.running.delete(p); });
  state.running.add(p);
  return job;
}
