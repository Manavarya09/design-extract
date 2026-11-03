// Graceful shutdown, shared by the API server and the worker.
//
//   1. mark draining: /api/ready turns 503, new browser runs are refused;
//   2. drain: wait for in-flight runs up to timeoutMs;
//   3. cut off what is left: refund its claimed credits, release its slot;
//   4. close listeners and browsers, then exit.
//
// It runs once; a second signal while it is running forces an immediate exit.

export function createShutdown({
  inflight,
  refund,
  timeoutMs = 60_000,
  steps = [],          // [{ name, fn }] cleanup run after the drain (close server, pool, ...)
  beforeDrain = async () => {},
  log = () => {},
  exit = (code) => process.exit(code),
} = {}) {
  let running = null;
  let signals = 0;

  async function run(signal) {
    log('shutdown: started', { signal, inflight: inflight.size() });
    inflight.startDraining();
    try { await beforeDrain(); } catch (err) { log('shutdown: beforeDrain failed', { err }); }
    const drained = await inflight.drain({ timeoutMs, refund });
    log('shutdown: drained', drained);
    for (const { name, fn } of steps) {
      try { await fn(); } catch (err) { log(`shutdown: ${name} failed`, { err }); }
    }
    log('shutdown: done');
    exit(0);
    return drained;
  }

  return function shutdown(signal = 'SIGTERM') {
    signals += 1;
    if (running) {
      if (signals > 1) { log('shutdown: second signal, exiting now'); exit(1); }
      return running;
    }
    running = run(signal);
    return running;
  };
}
