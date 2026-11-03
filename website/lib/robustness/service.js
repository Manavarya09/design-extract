// One robustness-matrix run for a project, after the route has checked who is
// asking: claim credits, wait for a browser slot, run the engine behind the
// network guard with a time cap, store the result, compare with the run before
// it. Every side effect comes in through `deps`, so robustness.test.js runs the
// whole flow against fakes. The real deps are built in deps.js.
//
// Credits: one claim of ROBUSTNESS_COST. It is handed back if the browser slot
// is refused, the engine throws or times out, nothing could be measured, or the
// result could not be stored.

import { robustnessSignal } from '../../../src/robustness/score.js';
import { ROBUSTNESS_COST, ROBUSTNESS_ENGINE_MS, ROBUSTNESS_RUN_MS, summarizeRun } from '../robustness.js';

function failure(status, code, error) {
  return Response.json({ error, code }, { status });
}

function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Did the run measure anything worth the credits? */
export function delivered(result) {
  return !!(result && result.score && result.score.score != null && result.baseline);
}

/**
 * @returns a Response (refusal or failure) or { status, body }.
 */
export async function executeMatrix({ project, url, userId, conditions = [], deps }) {
  const claim = await deps.claim(ROBUSTNESS_COST, url);
  if (claim instanceof Response) return claim;
  const refund = () => deps.release(claim);
  const lane = deps.laneFor(claim);

  const slot = await deps.acquire(userId, { lane });
  if (slot.busy) {
    await refund();
    return deps.busy(slot);
  }

  let tmp = null;
  try {
    tmp = await deps.mkTmp();
    const engine = await deps.engineOptions();
    const result = await withTimeout(
      deps.run(url, { ...engine, tier: 'pro', conditions, outDir: tmp, limits: { totalMs: ROBUSTNESS_ENGINE_MS } }),
      deps.runMs || ROBUSTNESS_RUN_MS,
      'The matrix took too long.',
    );
    if (!delivered(result)) {
      await refund();
      return failure(502, 'nothing_measured', `Could not load that page, so nothing was measured. Your ${ROBUSTNESS_COST} credits were returned.`);
    }
    const before = (await deps.listRuns(project.id))[0] || null;
    let stored;
    try {
      stored = await deps.store(project.id, { srcDir: tmp, result });
    } catch (err) {
      console.error('[robustness] storing failed', err?.message);
      await refund();
      return failure(500, 'store_failed', `Could not save the run. Your ${ROBUSTNESS_COST} credits were returned.`);
    }
    const run = summarizeRun(result, stored.runId);
    return {
      status: 201,
      body: {
        run, result, stored: stored.stored,
        signal: robustnessSignal(before, run),
        used: claim.used ?? null, limit: claim.limit ?? null,
      },
    };
  } catch (err) {
    console.error('[robustness] run failed', { url, message: err?.message });
    await refund();
    return failure(502, 'run_failed', `The matrix could not run. Your ${ROBUSTNESS_COST} credits were returned.`);
  } finally {
    slot.release?.();
    if (tmp) await deps.rmTmp(tmp);
  }
}

/** History for a project: runs newest first, and the signal of the latest against the one before. */
export function historyView(runs) {
  const latest = runs[0] || null;
  return { runs, signal: latest ? robustnessSignal(runs[1] || null, latest) : null };
}
