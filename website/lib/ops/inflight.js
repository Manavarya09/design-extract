// The registry of work in flight: browser runs holding a slot, worker jobs.
// It exists for graceful shutdown. On SIGTERM the process stops taking new
// work, waits for these to finish, and for anything still running at the
// deadline it refunds the credits that run claimed and frees its slot.

import { shared } from './context.js';

export function createInflight({ now = Date.now } = {}) {
  const handles = new Map();
  const waiters = new Set();
  let seq = 0;
  let draining = false;

  function notify() { if (!handles.size) for (const w of waiters) w(); }

  return {
    /**
     * Register a unit of work.
     *   claims   Set of run ids it has claimed (shared with the request context)
     *   release  () => void, frees its slot; called when it is cut off
     * Returns { id, done() }.
     */
    begin({ kind = 'run', route = null, userHash = null, host = null, claims = new Set(), release = () => {} } = {}) {
      const id = ++seq;
      const handle = { id, kind, route, userHash, host, claims, release, startedAt: now(), finished: false };
      handles.set(id, handle);
      return {
        id,
        claims,
        done() {
          if (handle.finished) return;
          handle.finished = true;
          handles.delete(id);
          notify();
        },
      };
    },
    size: () => handles.size,
    list: () => [...handles.values()].map(({ id, kind, route, host, startedAt, claims }) => ({ id, kind, route, host, ageMs: now() - startedAt, claims: claims.size })),
    startDraining() { draining = true; },
    isDraining: () => draining,
    _resetDraining() { draining = false; },

    /**
     * Wait up to timeoutMs for everything to finish. Whatever is left is cut
     * off: its slot is released and each claimed run is refunded through
     * `refund(runId)`. Returns { waited, finished, forced, refunded, refundFailed }.
     */
    async drain({ timeoutMs = 60_000, refund = async () => {}, refundTimeoutMs = 8000, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
      draining = true;
      const startCount = handles.size;
      if (handles.size) {
        await new Promise((resolve) => {
          const w = () => { clearTimer(t); waiters.delete(w); resolve(); };
          const t = setTimer(w, timeoutMs);
          waiters.add(w);
        });
      }
      const left = [...handles.values()];
      const out = { waited: startCount, finished: startCount - left.length, forced: left.length, refunded: 0, refundFailed: 0 };
      const refunds = [];
      for (const h of left) {
        try { h.release(); } catch { /* slot already gone */ }
        for (const runId of h.claims) {
          refunds.push(
            Promise.race([
              Promise.resolve().then(() => refund(runId)),
              new Promise((_, rej) => setTimer(() => rej(new Error('refund timed out')), refundTimeoutMs)),
            ]).then(() => { out.refunded += 1; }, () => { out.refundFailed += 1; }),
          );
        }
        h.claims.clear();
        h.finished = true;
        handles.delete(h.id);
      }
      await Promise.all(refunds);
      return out;
    },
  };
}

export function getInflight() {
  return shared('inflight', () => createInflight());
}
