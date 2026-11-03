// Circuit breakers for the third parties we call (archive.org, Dodo, Resend).
//
// closed     calls go through; N failures in a row inside windowMs open it.
// open       calls fail at once with CircuitOpenError until cooldownMs passes,
//            so a dead provider costs nothing and cannot pile up requests.
// half-open  after the cooldown one probe call is let through; success closes
//            the breaker, failure opens it again for another cooldown.

import { shared } from './context.js';
import { getMetrics } from './metrics.js';

export class CircuitOpenError extends Error {
  constructor(name, retryAfterMs) {
    super(`${name} is temporarily unavailable (circuit open)`);
    this.name = 'CircuitOpenError';
    this.code = 'CIRCUIT_OPEN';
    this.breaker = name;
    this.retryAfterMs = retryAfterMs;
  }
}

export function createBreaker({
  name,
  failureThreshold = 5,
  windowMs = 60_000,
  cooldownMs = 30_000,
  now = Date.now,
  onChange = () => {},
} = {}) {
  let state = 'closed';
  let failures = []; // timestamps of consecutive failures
  let openedAt = 0;
  let probing = false;

  function move(next) {
    if (state === next) return;
    const from = state;
    state = next;
    try { onChange({ name, from, to: next }); } catch { /* observer only */ }
  }

  function currentState() {
    if (state === 'open' && now() - openedAt >= cooldownMs) move('half-open');
    return state;
  }

  function onSuccess() {
    failures = [];
    probing = false;
    move('closed');
  }

  function onFailure() {
    const t = now();
    probing = false;
    if (state === 'half-open') { openedAt = t; move('open'); return; }
    failures = failures.filter((f) => t - f < windowMs);
    failures.push(t);
    if (failures.length >= failureThreshold) { openedAt = t; move('open'); }
  }

  return {
    name,
    state: currentState,
    // fn() resolves for success. isFailure(result) can mark a resolved value
    // (an HTTP 503) as a failure; a throw is always a failure.
    async exec(fn, { isFailure = () => false } = {}) {
      const s = currentState();
      if (s === 'open') throw new CircuitOpenError(name, Math.max(0, cooldownMs - (now() - openedAt)));
      if (s === 'half-open') {
        if (probing) throw new CircuitOpenError(name, cooldownMs);
        probing = true;
      }
      let result;
      try {
        result = await fn();
      } catch (err) {
        onFailure();
        throw err;
      }
      if (isFailure(result)) onFailure(); else onSuccess();
      return result;
    },
    snapshot: () => ({ name, state: currentState(), recentFailures: failures.length, openedAt: state === 'closed' ? null : openedAt }),
    _reset() { state = 'closed'; failures = []; probing = false; },
  };
}

const NUM = { archive: [5, 60_000, 60_000], dodo: [4, 60_000, 30_000], resend: [4, 60_000, 30_000] };

export function getBreaker(name) {
  const all = shared('breakers', () => new Map());
  if (!all.has(name)) {
    const [failureThreshold, windowMs, cooldownMs] = NUM[name] || [5, 60_000, 30_000];
    all.set(name, createBreaker({
      name, failureThreshold, windowMs,
      cooldownMs: Number(process.env.BREAKER_COOLDOWN_MS) || cooldownMs,
      onChange: ({ from, to }) => {
        const m = getMetrics();
        m.inc('circuit_transitions_total', { breaker: name, to });
        m.set('circuit_open', to === 'open' ? 1 : 0, { breaker: name });
        console.warn(`[breaker] ${name} ${from} -> ${to}`);
      },
    }));
  }
  return all.get(name);
}

export function breakerSnapshots() {
  const all = shared('breakers', () => new Map());
  for (const n of Object.keys(NUM)) getBreaker(n);
  return [...all.values()].map((b) => b.snapshot());
}

// A fetch that goes through breaker `name`. Network errors, timeouts, 5xx and
// 429 count as failures; other 4xx are the caller's problem, not the provider's.
export function guardedFetch(name, fetchImpl = (...a) => fetch(...a)) {
  return (url, init) => getBreaker(name).exec(
    () => fetchImpl(url, init),
    { isFailure: (res) => res && (res.status >= 500 || res.status === 429) },
  ).catch((err) => {
    if (err instanceof CircuitOpenError) getMetrics().inc('circuit_rejected_total', { breaker: name });
    throw err;
  });
}
