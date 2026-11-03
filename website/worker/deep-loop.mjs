// Claim loop for Deep Crawl jobs. One job runs at a time (each uses three
// browsers); claim_deep_job() picks the oldest job, lane-adjusted, and leases it.

/**
 * One pass. `state.running` holds the promise of the job in flight, or null.
 * Returns the job started, or null.
 *   claim  () => Promise<job | null>
 *   run    (job) => Promise<string>
 */
export async function deepTick({ state, claim, run, log = () => {} }) {
  if (state.running) return null;
  let job;
  try {
    job = await claim();
  } catch (err) {
    log('deep claim failed', err.message);
    return null;
  }
  if (!job) return null;
  const p = Promise.resolve()
    .then(() => run(job))
    .catch((err) => log('deep job crashed', job.id, err.message))
    .finally(() => { if (state.running === p) state.running = null; });
  state.running = p;
  return job;
}
