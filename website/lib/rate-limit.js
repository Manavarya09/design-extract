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
export function createSemaphore({ max = 2, maxQueue = 6 } = {}) {
  let active = 0;
  const waiting = [];
  const holders = new Set();

  function grant(key) {
    active += 1;
    if (key) holders.add(key);
    let done = false;
    return () => {
      if (done) return;
      done = true;
      active -= 1;
      if (key) holders.delete(key);
      const next = waiting.shift();
      if (next) next.resolve(grant(next.key));
    };
  }

  return {
    // Resolves to { release } to go ahead, or { busy: 'full' | 'user' } to refuse.
    acquire(key) {
      if (key && (holders.has(key) || waiting.some((w) => w.key === key))) return Promise.resolve({ busy: 'user' });
      if (active < max) return Promise.resolve({ release: grant(key) });
      if (waiting.length >= maxQueue) return Promise.resolve({ busy: 'full' });
      return new Promise((resolve) => {
        waiting.push({ key, resolve: (release) => resolve({ release }) });
      });
    },
    stats: () => ({ active, queued: waiting.length }),
  };
}

export const RETRY_AFTER_S = 15;

const interactive = createSemaphore({
  max: Number(process.env.MAX_INTERACTIVE) || 2,
  maxQueue: Number(process.env.MAX_INTERACTIVE_QUEUE) || 6,
});

export function acquireInteractive(key) {
  return interactive.acquire(key);
}

// The 429 for a refused acquireInteractive() result.
export function busyResponse(busy, host) {
  const cli = `npx designlang ${host}`;
  const error = busy === 'user'
    ? 'You already have a run in progress. Wait for it to finish, then try again.'
    : `The site is busy with live reads right now. Try again in a moment, or run it locally: ${cli}`;
  return Response.json({ error, cli }, { status: 429, headers: { 'retry-after': String(RETRY_AFTER_S) } });
}
