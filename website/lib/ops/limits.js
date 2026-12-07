// Concurrency limits tied to the machine. Each running browser wants about a
// core, so the total number of browsers the VM runs at once is capped at the
// core count (GLOBAL_BROWSER_CAP overrides). The worker keeps its share
// (WORKER_CONCURRENCY) and the API's interactive runs get what is left, up
// to MAX_INTERACTIVE, which defaults to half the cores.

import os from 'node:os';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const int = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : null; };

export function cpuCount() {
  return typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length || 1;
}

export function resolveLimits(env = process.env, cores = cpuCount()) {
  const globalCap = clamp(int(env.GLOBAL_BROWSER_CAP) ?? cores, 1, 32);
  const workerConcurrency = clamp(int(env.WORKER_CONCURRENCY) ?? 1, 1, 2);
  const wantInteractive = int(env.MAX_INTERACTIVE) ?? Math.max(1, Math.floor(cores / 2));
  const interactive = clamp(wantInteractive, 1, Math.max(1, globalCap - workerConcurrency));
  const interactiveQueue = int(env.MAX_INTERACTIVE_QUEUE) ?? 6;
  return { cores, globalCap, workerConcurrency: Math.min(workerConcurrency, globalCap), interactive, interactiveQueue };
}

// Chromium flags that bound each browser's JS heap. The reaper (browser-guard)
// enforces the total per-browser RSS cap.
export function browserMemoryArgs(env = process.env) {
  const heap = int(env.BROWSER_HEAP_MB) ?? 1024;
  return [`--js-flags=--max-old-space-size=${heap}`];
}
