// Retries with exponential backoff and full jitter, and a fetch wrapper for
// the Supabase client so a blip on the free tier does not fail a user's run.
//
// Safety first: a write must never be applied twice. resilientFetch therefore
//   - retries GET/HEAD on network errors, 429 and 502/503/504;
//   - retries anything else only when the request provably never left (the
//     connection was refused or the name did not resolve) or the server said
//     429 (it refused the request unprocessed).
// claim_credits is a POST, so a timeout after it was sent is never retried.

import { setTimeout as sleepMs } from 'node:timers/promises';

export function backoffDelay(attempt, { baseMs = 200, maxMs = 5000, factor = 2, random = Math.random } = {}) {
  const ceiling = Math.min(maxMs, baseMs * factor ** attempt);
  return Math.floor(random() * ceiling);
}

export async function withRetry(fn, {
  retries = 3,
  baseMs = 200,
  maxMs = 5000,
  isRetryable = () => true,
  sleep = (ms) => sleepMs(ms),
  random = Math.random,
  onRetry = () => {},
} = {}) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (attempt >= retries || !isRetryable(err)) throw err;
      const delay = backoffDelay(attempt, { baseMs, maxMs, random });
      onRetry({ attempt: attempt + 1, delay, err });
      await sleep(delay);
      attempt += 1;
    }
  }
}

const NEVER_SENT = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT']);
const RETRY_STATUS = new Set([429, 502, 503, 504]);

export function errorCode(err) {
  return err?.cause?.code || err?.code || null;
}

export function resilientFetch(baseFetch = (...a) => fetch(...a), {
  retries = 3, baseMs = 250, maxMs = 4000, timeoutMs = 20_000,
  sleep, random, onRetry = () => {},
} = {}) {
  return async function supabaseFetch(input, init = {}) {
    const method = String(init.method || (typeof input === 'object' && input?.method) || 'GET').toUpperCase();
    const idempotent = method === 'GET' || method === 'HEAD';
    let attempt = 0;
    for (;;) {
      const signals = [AbortSignal.timeout(timeoutMs)];
      if (init.signal) signals.push(init.signal);
      let res;
      try {
        res = await baseFetch(input, { ...init, signal: signals.length > 1 ? AbortSignal.any(signals) : signals[0] });
      } catch (err) {
        const code = errorCode(err);
        const retryable = !init.signal?.aborted && (idempotent || NEVER_SENT.has(code));
        if (attempt >= retries || !retryable) throw err;
        const delay = backoffDelay(attempt, { baseMs, maxMs, random });
        onRetry({ attempt: attempt + 1, delay, err, method });
        await (sleep ? sleep(delay) : sleepMs(delay));
        attempt += 1;
        continue;
      }
      const retryableStatus = res.status === 429 || (idempotent && RETRY_STATUS.has(res.status));
      if (!retryableStatus || attempt >= retries) return res;
      const retryAfter = Number(res.headers?.get?.('retry-after'));
      const delay = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, maxMs)
        : backoffDelay(attempt, { baseMs, maxMs, random });
      onRetry({ attempt: attempt + 1, delay, status: res.status, method });
      await (sleep ? sleep(delay) : sleepMs(delay));
      attempt += 1;
    }
  };
}
