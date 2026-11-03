// Per-key in-memory rate limiter.
//
// Vercel Fluid Compute reuses function instances across concurrent requests
// within a region, so this Map is *per-instance*, not global. An attacker can
// spread requests across regions to bypass it — that's acceptable for Wave 2
// because we pair this at the middleware layer with Vercel BotID (out of scope
// for PR B). The per-instance bound still blunts accidental hammering.

const hits = new Map();

export function checkRate(key, { limit = 3, windowMs = 24 * 60 * 60 * 1000 } = {}) {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || now - entry.firstAt >= windowMs) {
    hits.set(key, { count: 1, firstAt: now });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt: now + windowMs };
  }

  entry.count += 1;
  const resetAt = entry.firstAt + windowMs;
  const allowed = entry.count <= limit;
  const remaining = Math.max(0, limit - entry.count);
  return { allowed, remaining, resetAt };
}

// Test-only: wipe state. Safe to call from production code — no-op effect.
export function _resetRateLimit() {
  hits.clear();
}

// ─── Blob-backed persistent rate limiter ─────────────────────
//
// The in-memory limiter above resets on every cold start, so on Vercel Fluid
// it doesn't actually bound traffic. checkRateBlob persists per-key state in
// Vercel Blob (already used for the extraction cache), giving a real
// cross-instance counter without adding Upstash/KV.
//
// Layout: ratelimit/{sha256(key)}.json containing { count, firstAt }.
// Cost: a few hundred bytes per IP per day. Negligible.

import { createHash } from 'node:crypto';
import { hasStore, readJson, writeJson } from './store.js';
import { resolveLimits } from './ops/limits.js';
import { getInflight } from './ops/inflight.js';
import { currentContext } from './ops/context.js';
import { getMetrics, getSlowest } from './ops/metrics.js';
import { heavyJobsPaused } from './ops/disk.js';
export { queueLine } from './queue-copy.js';

function rlPath(key) {
  return `ratelimit/${createHash('sha256').update(String(key)).digest('hex')}.json`;
}

// null: no counter yet. undefined: Blob couldn't be read.
async function readCounter(path) {
  if (!hasStore()) return null;
  try {
    return await readJson(path, { fresh: true });
  } catch { return undefined; }
}

// Returns whether the write landed.
async function writeBlobJson(path, payload) {
  if (!hasStore()) return false;
  try {
    await writeJson(path, payload);
    return true;
  } catch { return false; /* swallow — better to allow than 500 on Blob outage */ }
}

export async function checkRateBlob(
  key,
  // failClosed: deny when Blob can't be read or written, instead of letting the
  // count silently restart at 1 (used for the site-wide budget).
  { limit = 1, windowMs = 24 * 60 * 60 * 1000, failClosed = false } = {}
) {
  const now = Date.now();
  const path = rlPath(key);

  // No store configured (local dev) → permissive fallback.
  if (!hasStore()) {
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs, persistent: false };
  }

  const entry = await readCounter(path);
  const denied = { allowed: false, remaining: 0, resetAt: now + windowMs, persistent: true };
  if (entry === undefined && failClosed) return denied;

  if (!entry || typeof entry.firstAt !== 'number' || now - entry.firstAt >= windowMs) {
    if (!(await writeBlobJson(path, { count: 1, firstAt: now })) && failClosed) return denied;
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt: now + windowMs, persistent: true };
  }

  const newCount = (entry.count || 0) + 1;
  const resetAt = entry.firstAt + windowMs;
  const allowed = newCount <= limit;

  // Only write back if we're allowing — denies don't need state updates.
  if (allowed) {
    const written = await writeBlobJson(path, { count: newCount, firstAt: entry.firstAt });
    if (!written && failClosed) return denied;
  }

  return {
    allowed,
    remaining: Math.max(0, limit - newCount),
    resetAt,
    persistent: true,
  };
}


// Concurrency limit for reads that launch a browser (extract, motion, studio).
// There is no site-wide daily cap any more: credits bound each user's usage,
// and this bounds how many browsers run at once on the one machine. Up to
// MAX_INTERACTIVE run together (default 2), up to MAX_QUEUE wait (default 6),
// and anything beyond that is refused so the route can answer 429 with
// Retry-After. One run per user at a time, when the caller passes a key.
//
// Priority lanes. Lane 0 is free, lane 1 is Pro (higher lanes are for plans
// above Pro). A waiting run is ranked by `lane * boostMs + time waited`, so a
// Pro run jumps ahead of free runs that arrived less than boostMs earlier, but
// a free run that has waited longer than that is served first (aging, so free
// users are never starved). Equal lanes are first come, first served. The last
// `reserve` queue places are kept for paid lanes, so a burst of free runs can
// never fill the whole queue.
export const LANE_BOOST_MS = 30_000;

// Which lane a claimLiveRun() result runs in: paid credits mean Pro or higher.
export function laneFor(claim) {
  return claim?.billed === 'paid' ? 1 : 0;
}

// Pro gets a longer budget for heavy sites; free keeps the base.
export const PRO_TIMEOUT_FACTOR = 2;
export function runTimeoutMs(lane, baseMs = 120_000) {
  return lane > 0 ? baseMs * PRO_TIMEOUT_FACTOR : baseMs;
}

export function createSemaphore({
  max = 2, maxQueue = 6, boostMs = LANE_BOOST_MS, reserve = Math.floor(maxQueue / 3), now = Date.now,
} = {}) {
  let active = 0;
  const waiting = [];
  const holders = new Set();

  const score = (w, t) => w.lane * boostMs + (t - w.at);

  function grant(key) {
    active += 1;
    if (key) holders.add(key);
    let done = false;
    return () => {
      if (done) return;
      done = true;
      active -= 1;
      if (key) holders.delete(key);
      if (!waiting.length) return;
      const t = now();
      let best = 0;
      for (let i = 1; i < waiting.length; i++) if (score(waiting[i], t) > score(waiting[best], t)) best = i;
      const [next] = waiting.splice(best, 1);
      next.resolve(grant(next.key));
    };
  }

  // 1-based place a newcomer in `lane` would take in the queue right now.
  function positionFor(lane = 0) {
    const t = now();
    const mine = lane * boostMs;
    return waiting.filter((w) => score(w, t) >= mine).length + 1;
  }

  const queueInfo = (lane) => ({ position: positionFor(lane), size: waiting.length, max: maxQueue, lane, active });

  return {
    // Resolves to { release } to go ahead, or { busy: 'full' | 'user', queue } to
    // refuse (queue.position is the place the run would have had).
    // `onQueue({ position, size, lane })` is called when the run has to wait.
    acquire(key, { lane = 0, onQueue } = {}) {
      if (key && (holders.has(key) || waiting.some((w) => w.key === key))) return Promise.resolve({ busy: 'user', queue: queueInfo(lane) });
      if (active < max) return Promise.resolve({ release: grant(key) });
      const limit = lane > 0 ? maxQueue : Math.max(maxQueue - reserve, 0);
      if (waiting.length >= limit) return Promise.resolve({ busy: 'full', queue: queueInfo(lane) });
      const position = positionFor(lane);
      return new Promise((resolve) => {
        waiting.push({ key, lane, at: now(), resolve: (release) => resolve({ release, waited: true, position }) });
        if (typeof onQueue === 'function') {
          try { onQueue({ position, size: waiting.length, lane }); } catch { /* observer only */ }
        }
      });
    },
    position: positionFor,
    stats: () => ({ active, queued: waiting.length }),
  };
}

export const RETRY_AFTER_S = 15;

// Sized from the machine's cores (lib/ops/limits.js); MAX_INTERACTIVE still wins.
const limits = resolveLimits();
const interactive = createSemaphore({ max: limits.interactive, maxQueue: limits.interactiveQueue });

export function interactiveStats() {
  return { ...interactive.stats(), max: limits.interactive, maxQueue: limits.interactiveQueue, globalCap: limits.globalCap };
}

// `opts.lane`: 0 free (default), 1 Pro. See laneFor().
// Refuses with busy 'draining' during shutdown and 'disk' when the disk is
// nearly full. A granted slot is tracked as in-flight work, so shutdown can
// wait for it, or refund its credits and free it if it has to cut it off.
export async function acquireInteractive(key, opts) {
  if (getInflight().isDraining()) return { busy: 'draining', queue: null };
  if (heavyJobsPaused()) return { busy: 'disk', queue: null };
  const result = await interactive.acquire(key, opts);
  if (!result.release) return result;
  const ctx = currentContext();
  const started = Date.now();
  const handle = getInflight().begin({
    kind: 'live', route: ctx?.route, userHash: ctx?.userHash, claims: ctx?.claims || new Set(), release: result.release,
  });
  const metrics = getMetrics();
  metrics.inc('runs_started_total');
  const release = () => {
    handle.done();
    const ms = Date.now() - started;
    metrics.observe('run_duration_ms', ms, {}, { buckets: [1000, 2500, 5000, 10_000, 20_000, 40_000, 60_000, 120_000, 240_000] });
    if (ctx?.host) getSlowest().add(ctx.host, ms);
    result.release();
  };
  return { ...result, release };
}

// The 429 for a refused acquireInteractive() result. `queue` (from the refused
// result) tells the page where the run stood, so it can say "5th in line".
export function busyResponse(busy, host, queue) {
  const cli = `npx designlang ${host}`;
  const unavailable = busy === 'draining' || busy === 'disk';
  const error = busy === 'user'
    ? 'You already have a run in progress. Wait for it to finish, then try again.'
    : unavailable
      ? `Live reads are paused for a moment${busy === 'disk' ? ' (maintenance)' : ' (the server is restarting)'}. Try again shortly, or run it locally: ${cli}`
      : `The site is busy with live reads right now. Try again in a moment, or run it locally: ${cli}`;
  const headers = { 'retry-after': String(RETRY_AFTER_S) };
  if (queue?.position) headers['x-queue-position'] = String(queue.position);
  return Response.json({ error, cli, ...(queue && { queue }) }, { status: unavailable ? 503 : 429, headers });
}
