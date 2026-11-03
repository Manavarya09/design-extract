// The API server: Next (built with `next build`) behind the ops request layer.
//
//   node server/api-server.mjs          from website/ (the Dockerfile CMD)
//
// Why a custom server instead of `next start`: request ids, JSON access logs,
// metrics, ETags, graceful shutdown (drain runs, refund cut-off claims) and
// boot warm-up apply to every route without touching each one. Route code
// runs in this same process, so it shares the ops singletons (lib/ops/context.js).

import http from 'node:http';
import next from 'next';
import { createLogger, captureConsole } from '../lib/ops/log.js';
import { shared } from '../lib/ops/context.js';
import { getMetrics } from '../lib/ops/metrics.js';
import { getInflight } from '../lib/ops/inflight.js';
import { createHttpLayer } from '../lib/ops/http-layer.js';
import { createShutdown } from '../lib/ops/shutdown.js';
import { liveness } from '../lib/ops/health.js';
import { getDiskGuard, evictLru, MB } from '../lib/ops/disk.js';
import { createReaper, sharedBrowserPool } from '../lib/ops/browser-guard.js';
import { resolveLimits } from '../lib/ops/limits.js';

const logger = shared('logger', () => createLogger({ base: { service: 'api' } }));
captureConsole(logger);

const port = Number(process.env.PORT) || 3000;
const dev = process.env.NODE_ENV !== 'production';
const drainMs = Number(process.env.DRAIN_TIMEOUT_MS) || 60_000;
const metrics = getMetrics();
const inflight = getInflight();
const limits = resolveLimits();

const app = next({ dev, hostname: '0.0.0.0', port });
await app.prepare();
const handle = app.getRequestHandler();

const server = http.createServer(createHttpLayer({ logger, metrics, inflight, handle, livenessBody: liveness }));
// Longer than Caddy's idle timeout, so Caddy never reuses a connection we just closed.
server.keepAliveTimeout = 75_000;
server.headersTimeout = 80_000;

await new Promise((resolve) => server.listen(port, '0.0.0.0', resolve));
logger.info('listening', { port, dev, limits });

// ---- background guards -----------------------------------------------------

const disk = getDiskGuard();
const cacheMaxBytes = (Number(process.env.CACHE_MAX_MB) || 2048) * MB;
async function trimCaches(reason) {
  if (!process.env.DATA_DIR) return;
  try {
    const snap = disk?.snapshot();
    const res = await evictLru({
      root: process.env.DATA_DIR,
      maxBytes: cacheMaxBytes,
      freeBytes: snap?.freeBytes ?? null,
      freeTargetBytes: snap?.paused ? snap.minFreeBytes * 1.25 : null,
    });
    if (res.removed) logger.info('cache evicted', { reason, ...res });
    metrics.set('cache_bytes', res.remainingBytes);
  } catch (err) {
    logger.warn('cache eviction failed', { err });
  }
}
if (disk) {
  disk.start();
  const trim = setInterval(() => trimCaches('timer'), 10 * 60_000);
  trim.unref();
}

const capMb = Number(process.env.BROWSER_MEM_MB) || 1800;
const reaper = createReaper({
  capBytes: capMb * MB,
  onKill: (b) => {
    metrics.inc('browser_reaped_total');
    logger.warn('browser killed for exceeding its memory cap', { pid: b.pid, rssMb: Math.round(b.rssBytes / MB), capMb });
  },
});
reaper.start();

// ---- warm-up ---------------------------------------------------------------
// Hitting /api/ready from inside compiles the routes it uses, starts the
// egress proxy and launches the pooled Chromium before the first visitor.

setTimeout(async () => {
  const t0 = Date.now();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/ready?fresh=1`);
    await fetch(`http://127.0.0.1:${port}/api/status`).catch(() => {});
    logger.info('warm-up done', { ready: res.status, ms: Date.now() - t0 });
  } catch (err) {
    logger.warn('warm-up failed', { err });
  }
}, 500).unref();

// ---- shutdown --------------------------------------------------------------

async function refund(runId) {
  const { adminClient, accountsConfigured } = await import('../lib/account.js');
  if (!accountsConfigured()) return;
  const { error } = await adminClient().rpc('release_credits', { p_run_id: runId });
  if (error) throw new Error(error.message);
}

const shutdown = createShutdown({
  inflight,
  refund,
  timeoutMs: drainMs,
  log: (msg, f) => logger.info(msg, f),
  steps: [
    { name: 'server', fn: () => new Promise((resolve) => { server.close(resolve); server.closeIdleConnections?.(); setTimeout(() => { server.closeAllConnections?.(); resolve(); }, 3000).unref(); }) },
    { name: 'browser pool', fn: () => sharedBrowserPool().close() },
    { name: 'reaper', fn: () => reaper.stop() },
  ],
});
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { shutdown(sig); });
process.on('unhandledRejection', (err) => logger.error('unhandled rejection', { err }));
process.on('uncaughtException', (err) => { logger.error('uncaught exception', { err }); shutdown('uncaughtException'); });
