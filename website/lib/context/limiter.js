// Fixed-window in-memory limiter. Per server process, which is the API
// server's single container. Bounded so a flood of distinct keys (an attacker
// sending random tokens) cannot grow it without limit.

export function createLimiter({ now = () => Date.now(), maxKeys = 20000 } = {}) {
  const hits = new Map();

  function prune(t) {
    for (const [k, e] of hits) if (e.resetAt <= t) hits.delete(k);
    // Still too big: drop the oldest entries.
    while (hits.size > maxKeys) hits.delete(hits.keys().next().value);
  }

  return {
    // Count one hit. { allowed, remaining, retryAfter (seconds) }.
    take(key, limit, windowMs) {
      const t = now();
      let e = hits.get(key);
      if (!e || e.resetAt <= t) {
        if (hits.size >= maxKeys) prune(t);
        e = { count: 0, resetAt: t + windowMs };
        hits.set(key, e);
      }
      e.count += 1;
      return {
        allowed: e.count <= limit,
        remaining: Math.max(0, limit - e.count),
        retryAfter: Math.max(1, Math.ceil((e.resetAt - t) / 1000)),
      };
    },
    // Look without counting.
    peek(key, limit) {
      const e = hits.get(key);
      const t = now();
      if (!e || e.resetAt <= t) return { allowed: true, retryAfter: 0 };
      return { allowed: e.count < limit, retryAfter: Math.max(1, Math.ceil((e.resetAt - t) / 1000)) };
    },
    size: () => hits.size,
    clear: () => hits.clear(),
  };
}

export const limiter = createLimiter();
