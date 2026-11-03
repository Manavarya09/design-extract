// Network-level SSRF guard for the hosted server.
//
//   assertPublicUrl(raw)        async: validateTargetUrl + DNS, for route entry.
//   createRequestGuard(opts)    (url) => Promise<boolean>, for the engine's
//                               `requestGuard` option (every request Chromium
//                               makes, at every redirect hop).
//   hostedGuardEnabled(env)     DESIGNLANG_HOSTED_GUARD=1 opt-in used by the
//                               engine and pdf.js so the CLI is untouched.
//   getSharedRequestGuard()     one process-wide guard (shared DNS cache).
//
// DNS answers are checked with dns.lookup({ all: true }); a name with ANY
// non-public answer is refused. Results are cached per host for cacheMs
// (default 60 s) so a page with 200 sub-requests does not do 200 lookups.
// This narrows but cannot close the rebinding window between our lookup and
// Chromium's own: website/server/firewall.sh is the control that closes it.

import dns from 'node:dns';
import {
  validateTargetUrl, isPublicIp, isIpLiteral, normalizeHost, hostnameProblem,
} from './url-safety.js';

const DEFAULT_CACHE_MS = 60_000;
const MAX_CACHE_ENTRIES = 1000;
const LOOKUP_TIMEOUT_MS = 5000;

export function hostedGuardEnabled(env = process.env) {
  return env.DESIGNLANG_HOSTED_GUARD === '1';
}

function withTimeout(promise, ms) {
  let t;
  const timeout = new Promise((_, rej) => { t = setTimeout(() => rej(new Error('DNS lookup timed out')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t));
}

// Returns { check(host) -> Promise<{ ok, reason?, addresses? }> } with a cache.
export function createHostChecker({
  lookup = (h) => dns.promises.lookup(h, { all: true, verbatim: true }),
  cacheMs = DEFAULT_CACHE_MS,
  now = Date.now,
} = {}) {
  const cache = new Map(); // host -> { at, promise }

  async function resolveHost(host) {
    if (isIpLiteral(host)) {
      return isPublicIp(host)
        ? { ok: true, addresses: [host] }
        : { ok: false, reason: 'Private IP addresses are not allowed' };
    }
    const problem = hostnameProblem(host);
    if (problem) return { ok: false, reason: problem };
    let answers;
    try {
      answers = await withTimeout(Promise.resolve(lookup(host)), LOOKUP_TIMEOUT_MS);
    } catch {
      return { ok: false, reason: 'Hostname could not be resolved' };
    }
    const addresses = (Array.isArray(answers) ? answers : [answers])
      .map((a) => (typeof a === 'string' ? a : a?.address))
      .filter(Boolean);
    if (addresses.length === 0) return { ok: false, reason: 'Hostname could not be resolved' };
    if (!addresses.every(isPublicIp)) {
      return { ok: false, reason: 'Hostname resolves to a non-public address' };
    }
    return { ok: true, addresses };
  }

  return {
    async check(rawHost) {
      const host = normalizeHost(rawHost);
      if (!host) return { ok: false, reason: 'Missing hostname' };
      const t = now();
      const hit = cache.get(host);
      if (hit && t - hit.at < cacheMs) return hit.promise;
      if (cache.size >= MAX_CACHE_ENTRIES) {
        for (const [k, v] of cache) if (t - v.at >= cacheMs) cache.delete(k);
        if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
      }
      const promise = resolveHost(host);
      cache.set(host, { at: t, promise });
      return promise;
    },
    clear() { cache.clear(); },
  };
}

const defaultChecker = createHostChecker();

// Full entry check: syntax rules, then DNS. Same result shape as
// validateTargetUrl. Pass `checker` (or `lookup`) to inject in tests.
export async function assertPublicUrl(raw, { checker, lookup } = {}) {
  const v = validateTargetUrl(raw);
  if (!v.ok) return v;
  const c = checker || (lookup ? createHostChecker({ lookup, cacheMs: 0 }) : defaultChecker);
  const { hostname } = new URL(v.url);
  const r = await c.check(hostname);
  if (!r.ok) return { ok: false, reason: r.reason, status: 400 };
  return v;
}

const REQUEST_SCHEMES = new Set(['http:', 'https:', 'ws:', 'wss:']);
// Schemes with no network egress that pages legitimately use.
const LOCAL_SCHEMES = new Set(['data:', 'blob:', 'about:']);

// Guard for one browser request. Resolves true to allow, false to abort.
// Fails closed on any error.
export function createRequestGuard({ cacheMs = DEFAULT_CACHE_MS, lookup, checker, onBlock } = {}) {
  const c = checker || createHostChecker({ cacheMs, ...(lookup && { lookup }) });
  return async function requestGuard(url) {
    let verdict = false;
    let reason = 'blocked';
    try {
      const u = new URL(url);
      if (LOCAL_SCHEMES.has(u.protocol)) {
        verdict = true;
      } else if (!REQUEST_SCHEMES.has(u.protocol)) {
        reason = `scheme ${u.protocol}`;
      } else {
        const r = await c.check(u.hostname);
        verdict = r.ok;
        if (!r.ok) reason = r.reason;
      }
    } catch {
      reason = 'unparsable url';
    }
    if (!verdict && typeof onBlock === 'function') {
      try { onBlock(url, reason); } catch { /* observer must not break the guard */ }
    }
    return verdict;
  };
}

let shared;
export function getSharedRequestGuard() {
  if (!shared) {
    shared = createRequestGuard({
      checker: defaultChecker,
      onBlock: (url, reason) => console.warn('[net-guard] blocked', { url: String(url).slice(0, 200), reason }),
    });
  }
  return shared;
}

// Spread into extractDesignLanguage options on hosted routes:
//   extractDesignLanguage(url, { ...browserOpts, ...hostedEngineOptions() })
// Always on (a route that calls this wants the guard); the engine itself uses
// the DESIGNLANG_HOSTED_GUARD env when no option is passed.
export function hostedEngineOptions() {
  return { requestGuard: getSharedRequestGuard() };
}
