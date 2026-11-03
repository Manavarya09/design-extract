// Per-key rate limit: a fixed window of one minute. State is in memory, which
// is right for the single API server this runs on; with several servers each
// would allow its own limit, so a scale-out would need a shared counter.

export function createKeyLimiter({ now = Date.now, windowMs = 60_000, maxKeys = 5000 } = {}) {
  const hits = new Map();
  return function take(keyId, limit) {
    const t = now();
    if (!(limit > 0)) return { allowed: false, limit: 0, remaining: 0, resetMs: windowMs };
    let e = hits.get(keyId);
    if (!e || t - e.start >= windowMs) {
      if (hits.size >= maxKeys) for (const [k, v] of hits) if (t - v.start >= windowMs) hits.delete(k);
      e = { start: t, count: 0 };
      hits.set(keyId, e);
    }
    e.count += 1;
    return {
      allowed: e.count <= limit, limit, remaining: Math.max(0, limit - e.count), resetMs: e.start + windowMs - t,
    };
  };
}

export const apiLimiter = createKeyLimiter();
