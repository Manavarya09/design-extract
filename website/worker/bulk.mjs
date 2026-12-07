// One pass of the bulk queue, sharing the monitor worker's browser slots:
// whatever the monitors leave free is filled with queued bulk jobs.

import { tick } from './loop.mjs';
import { runBulkJob } from '../lib/agency/bulk-job.js';

export function bulkTick({ state, concurrency, deps, log, wrap = (job, fn) => fn() }) {
  return tick({
    state, concurrency, log,
    claimDue: (n) => deps.claim(n),
    run: async (job) => {
      const outcome = await wrap(job, () => runBulkJob(job, deps));
      log('bulk', job.url, '->', outcome);
      return outcome;
    },
  });
}
