// Docker HEALTHCHECK for the api and worker containers. Exits 0 when healthy.
//
//   node server/healthcheck.mjs api      GET /api/health on the local port
//   node server/healthcheck.mjs worker   the heartbeat file is fresh
//
// The api check is liveness only (is the process answering); readiness, which
// also needs Supabase and Chromium, is /api/ready and is used by deploy.sh
// and the uptime monitor, not by Docker, so a Supabase blip never restarts
// the container.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const kind = process.argv[2] || 'api';
const fail = (msg) => { console.error(`unhealthy: ${msg}`); process.exit(1); };

if (kind === 'api') {
  const port = Number(process.env.PORT) || 3000;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) fail(`status ${res.status}`);
  } catch (err) {
    fail(err.message);
  }
} else if (kind === 'worker') {
  const maxAgeMs = Number(process.env.WORKER_HEALTH_MAX_AGE_MS) || 3 * 60_000;
  try {
    const status = JSON.parse(await readFile(join(process.env.DATA_DIR || '/data', 'ops/worker.json'), 'utf8'));
    const age = Date.now() - Date.parse(status.lastTickAt);
    if (!Number.isFinite(age) || age > maxAgeMs) fail(`last tick ${Math.round(age / 1000)}s ago`);
  } catch (err) {
    fail(err.message);
  }
} else {
  fail(`unknown check "${kind}"`);
}
