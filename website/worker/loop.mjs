// The claim loop: every tick, ask Postgres for as many due monitors as there
// are free browser slots, and start a check for each. The claim itself is
// claim_due_monitors() (FOR UPDATE SKIP LOCKED plus a 30 minute lease), so a
// second worker, or a restart that overlaps the old process, never runs the
// same monitor twice.

import { claimBudget } from '../lib/monitor-logic.js';

/**
 * One pass of the loop. Returns the monitors started.
 *   state    { running: Set<promise> }, owned by the caller
 *   claimDue (limit) => Promise<monitor[]>
 *   run      (monitor) => Promise<string>
 */
export async function tick({ state, concurrency, claimDue, run, log = () => {} }) {
  const limit = claimBudget({ running: state.running.size, concurrency });
  if (limit === 0) return [];
  let monitors;
  try {
    monitors = await claimDue(limit);
  } catch (err) {
    log('claim failed', err.message);
    return [];
  }
  for (const m of monitors) {
    const p = Promise.resolve()
      .then(() => run(m))
      .catch((err) => log('check crashed', m.id, err.message))
      .finally(() => state.running.delete(p));
    state.running.add(p);
  }
  return monitors;
}
