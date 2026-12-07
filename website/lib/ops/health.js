// Liveness and readiness.
//
// liveness   "the process answers": no dependencies, always cheap.
// readiness  "this instance can do its job": Supabase reachable, disk above
//            the floor, a browser can open a page, the egress proxy refuses
//            private targets, and the host firewall flag is set. Anything
//            critical failing, or a shutdown in progress, answers 503.
//
// Checks are injected (defaultChecks() builds the real ones) and results are
// cached for ttlMs so Docker, Caddy and an uptime monitor cannot stampede
// Supabase or Chromium.

import net from 'node:net';
import { hostedGuardEnabled } from '../net-guard.js';
import { getDiskGuard } from './disk.js';
import { sharedBrowserPool } from './browser-guard.js';

const startedAt = Date.now();

export function liveness(now = Date.now) {
  return { ok: true, status: 'alive', uptimeSeconds: Math.round((now() - startedAt) / 1000), pid: process.pid };
}

export const processStartedAt = () => startedAt;

async function timed(name, fn, timeoutMs) {
  const t0 = Date.now();
  let timer;
  try {
    const detail = await Promise.race([
      fn(),
      new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs); }),
    ]);
    return { name, ok: detail?.ok !== false, ms: Date.now() - t0, ...(detail && typeof detail === 'object' ? detail : {}) };
  } catch (err) {
    return { name, ok: false, ms: Date.now() - t0, error: String(err?.message || err).slice(0, 200) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * checks: [{ name, fn, critical = true, timeoutMs }]; fn resolves to nothing,
 * or an object (with ok: false to fail without throwing).
 */
export function createReadiness({ checks, ttlMs = 10_000, now = Date.now, isDraining = () => false } = {}) {
  let cached = null;
  let inflight = null;

  async function compute() {
    const results = await Promise.all(checks.map(async (c) => ({ ...(await timed(c.name, c.fn, c.timeoutMs ?? 5000)), critical: c.critical !== false })));
    const failed = results.filter((r) => !r.ok);
    const critical = failed.filter((r) => r.critical);
    const status = critical.length ? 'not_ready' : failed.length ? 'degraded' : 'ready';
    return { ok: !critical.length, status, checkedAt: new Date(now()).toISOString(), checks: results };
  }

  return {
    async run({ fresh = false } = {}) {
      if (isDraining()) return { ok: false, status: 'draining', checkedAt: new Date(now()).toISOString(), checks: [] };
      if (!fresh && cached && now() - cached.at < ttlMs) return cached.value;
      inflight ||= compute().then((value) => { cached = { at: now(), value }; return value; }).finally(() => { inflight = null; });
      return inflight;
    },
    last: () => cached?.value || null,
  };
}

// ---- the real checks -----------------------------------------------------

async function supabaseCheck() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return process.env.NODE_ENV === 'production' ? { ok: false, error: 'Supabase is not configured' } : { ok: true, skipped: true };
  }
  const { adminClient } = await import('../account.js');
  const { error } = await adminClient().from('plans').select('key').limit(1);
  if (error) return { ok: false, error: error.message };
  return {};
}

function diskCheck() {
  const g = getDiskGuard();
  if (!g) return { ok: true, skipped: true };
  const s = g.snapshot();
  return { ok: !s.paused && !s.error, freeMb: s.freeBytes == null ? null : Math.round(s.freeBytes / 1048576), minFreeMb: Math.round(s.minFreeBytes / 1048576), ...(s.error && { error: s.error }) };
}

async function browserCheck() {
  await sharedBrowserPool().probe();
  return { pool: sharedBrowserPool().stats() };
}

// The proxy must be listening and must refuse a cloud-metadata target.
async function proxyCheck() {
  if (!hostedGuardEnabled()) return { ok: true, skipped: true };
  const { getHostedGuard } = await import('../net-guard.js');
  const { egressProxy } = await getHostedGuard();
  const { port, hostname } = new URL(egressProxy);
  const reply = await new Promise((resolve, reject) => {
    const sock = net.connect({ host: hostname, port }, () => sock.write('CONNECT 169.254.169.254:80 HTTP/1.1\r\nHost: 169.254.169.254:80\r\n\r\n'));
    sock.setTimeout(3000, () => sock.destroy(new Error('proxy did not answer')));
    sock.once('data', (d) => { resolve(d.toString().split('\r\n')[0]); sock.destroy(); });
    sock.once('error', reject);
  });
  return /\s403\s/.test(reply) ? {} : { ok: false, error: `proxy answered "${reply}" for a metadata address` };
}

function firewallCheck() {
  if (!hostedGuardEnabled()) return { ok: true, skipped: true };
  return process.env.EGRESS_FIREWALL === '1' ? {} : { ok: false, error: 'EGRESS_FIREWALL is not 1; run firewall.sh apply' };
}

export function defaultChecks() {
  return [
    { name: 'supabase', fn: supabaseCheck, timeoutMs: 4000 },
    { name: 'disk', fn: diskCheck },
    { name: 'browser', fn: browserCheck, timeoutMs: 15_000 },
    { name: 'egress_proxy', fn: proxyCheck },
    { name: 'firewall', fn: firewallCheck },
  ];
}
