// Network-level SSRF guard for the hosted server.
//
//   assertPublicUrl(raw)        async: validateTargetUrl + DNS, for route entry.
//   createRequestGuard(opts)    (url) => Promise<boolean>, for the engine's
//                               `requestGuard` option (every request Chromium
//                               makes, at every redirect hop).
//   startEgressProxy(opts)      local forward proxy Chromium is launched behind.
//                               Resolves and validates every name itself and
//                               connects to the validated IP, so redirect hops,
//                               sub-resources, WebSockets and DNS rebinding are
//                               all covered (see below).
//   hostedGuardEnabled(env)     DESIGNLANG_HOSTED_GUARD=1 opt-in used by the
//                               engine and pdf.js so the CLI is untouched.
//   assertHostedReady(env)      refuses hosted mode unless EGRESS_FIREWALL=1.
//   getHostedGuard()            { requestGuard, egressProxy } for the engine.
//
// Why a proxy: Playwright's context.route() is NOT invoked for redirect hops
// (Chromium follows them internally), and the browser resolves DNS again after
// any check we make. The proxy sees every hop and connects to the IP it
// validated, which closes both gaps. The route-level guard stays as a second
// layer (top-level scheme limits, fast aborts). website/server/firewall.sh is
// the third layer. Remote browsers (wsEndpoint) cannot reach the proxy, so the
// engine refuses to run guarded against one.
//
// DNS answers are checked with dns.lookup({ all: true }); a name with ANY
// non-public answer is refused. Results are cached per host for cacheMs
// (default 60 s) so a page with 200 sub-requests does not do 200 lookups.
// This narrows but cannot close the rebinding window between our lookup and
// Chromium's own: website/server/firewall.sh is the control that closes it.

import dns from 'node:dns';
import http from 'node:http';
import net from 'node:net';
import {
  validateTargetUrl, isPublicIp, isIpLiteral, normalizeHost, hostnameProblem,
} from './url-safety.js';

// Short on purpose: the proxy resolves per connection with no cache, and the
// route-level guard only needs to avoid a lookup per sub-request.
const DEFAULT_CACHE_MS = 5_000;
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

// Explicit ports: http/ws may use 80 or 443, https/wss only 443.
function portAllowed(u, extraPorts = []) {
  if (!u.port) return true;
  if (extraPorts.includes(Number(u.port))) return true;
  const secure = u.protocol === 'https:' || u.protocol === 'wss:';
  return u.port === '443' || (!secure && u.port === '80');
}

// Guard for one browser request. Resolves true to allow, false to abort.
// Fails closed on any error.
// `extraPorts` exists for tests that serve fixtures on ephemeral ports.
export function createRequestGuard({ cacheMs = DEFAULT_CACHE_MS, lookup, checker, onBlock, extraPorts = [] } = {}) {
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
      } else if (!portAllowed(u, extraPorts)) {
        reason = `port ${u.port} not allowed`;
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

const PROXY_HOP_HEADERS = ['proxy-connection', 'proxy-authorization', 'proxy-authenticate', 'connection', 'keep-alive'];

// Start a forward proxy on 127.0.0.1 that only reaches validated public IPs.
// `checker.check(host)` must return { ok, addresses }; the proxy connects to
// addresses[0..] directly, never by name, so a second DNS answer cannot matter.
export async function startEgressProxy({
  checker = createHostChecker({ cacheMs: 0 }),
  allowedPorts = [80, 443],
  listenHost = '127.0.0.1',
  connectTimeoutMs = 15_000,
  onBlock,
} = {}) {
  const sockets = new Set();
  const track = (sock) => { sockets.add(sock); sock.on('close', () => sockets.delete(sock)); sock.on('error', () => {}); };
  const block = (what, reason) => {
    if (typeof onBlock === 'function') { try { onBlock(what, reason); } catch { /* observer only */ } }
  };

  async function target(host, portStr) {
    const port = Number(portStr);
    if (!allowedPorts.includes(port)) return { reason: `port ${portStr} not allowed` };
    const r = await checker.check(host);
    if (!r.ok) return { reason: r.reason };
    return { port, addresses: r.addresses };
  }

  // Try each validated address in order; resolves a connected socket.
  async function dial(addresses, port) {
    let last;
    for (const host of addresses) {
      try {
        return await new Promise((resolve, reject) => {
          const sock = net.connect({ host, port });
          sock.setTimeout(connectTimeoutMs, () => sock.destroy(new Error('connect timeout')));
          sock.once('connect', () => { sock.setTimeout(0); resolve(sock); });
          sock.once('error', reject);
        });
      } catch (e) { last = e; }
    }
    throw last || new Error('no address');
  }

  const server = http.createServer(async (req, res) => {
    track(req.socket);
    let u;
    try { u = new URL(req.url); } catch { res.writeHead(400).end(); return; }
    if (u.protocol !== 'http:') { res.writeHead(400).end(); return; }
    const t = await target(u.hostname, u.port || '80').catch(() => ({ reason: 'check failed' }));
    if (!t.addresses) { block(req.url, t.reason); req.socket.destroy(); return; }
    const headers = { ...req.headers };
    for (const h of PROXY_HOP_HEADERS) delete headers[h];
    // Connect to the validated IP, never the name (the Host header keeps the name).
    const upstream = http.request({
      host: t.addresses[0],
      port: t.port,
      method: req.method,
      path: `${u.pathname}${u.search}`,
      headers,
      setHost: false,
      agent: false,
      timeout: connectTimeoutMs,
    }, (ures) => {
      res.writeHead(ures.statusCode, ures.headers); // 3xx are passed through, never followed.
      ures.pipe(res);
    });
    upstream.on('socket', track);
    upstream.on('timeout', () => upstream.destroy(new Error('upstream timeout')));
    upstream.on('error', () => { try { res.writeHead(502).end(); } catch { req.socket.destroy(); } });
    req.on('aborted', () => upstream.destroy());
    req.pipe(upstream);
  });

  server.on('connect', async (req, clientSocket, head) => {
    track(clientSocket);
    const m = /^(?:\[([^\]]+)\]|([^:]+)):(\d+)$/.exec(req.url || '');
    if (!m) { clientSocket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return; }
    const t = await target(m[1] || m[2], m[3]).catch(() => ({ reason: 'check failed' }));
    if (!t.addresses) {
      block(req.url, t.reason);
      clientSocket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
      return;
    }
    let upstream;
    try { upstream = await dial(t.addresses, t.port); } catch {
      clientSocket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n');
      return;
    }
    track(upstream);
    clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head?.length) upstream.write(head);
    upstream.pipe(clientSocket);
    clientSocket.pipe(upstream);
    upstream.on('close', () => clientSocket.destroy());
    clientSocket.on('close', () => upstream.destroy());
  });

  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, listenHost, resolve); });
  server.unref();
  const { port } = server.address();
  return {
    port,
    url: `http://${listenHost}:${port}`,
    close() {
      for (const s of sockets) s.destroy();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}

// Hosted mode is only allowed once the host egress firewall is in place; the
// setup script (website/server/firewall.sh) writes EGRESS_FIREWALL=1 to .env.
export function assertHostedReady(env = process.env) {
  if (hostedGuardEnabled(env) && env.EGRESS_FIREWALL !== '1') {
    throw new Error('Hosted mode (DESIGNLANG_HOSTED_GUARD=1) requires the egress firewall: run website/server/firewall.sh apply, which sets EGRESS_FIREWALL=1.');
  }
}

let sharedGuard;
let sharedProxy;
export function getSharedRequestGuard() {
  if (!sharedGuard) {
    sharedGuard = createRequestGuard({
      checker: defaultChecker,
      onBlock: (url, reason) => console.warn('[net-guard] blocked', { url: String(url).slice(0, 200), reason }),
    });
  }
  return sharedGuard;
}

// What the engine uses in hosted mode: route guard plus the pinned egress proxy.
export async function getHostedGuard() {
  assertHostedReady();
  if (!sharedProxy) {
    sharedProxy = startEgressProxy({
      onBlock: (what, reason) => console.warn('[net-guard] proxy blocked', { target: String(what).slice(0, 200), reason }),
    });
  }
  return { requestGuard: getSharedRequestGuard(), egressProxy: (await sharedProxy).url };
}

// Spread into extractDesignLanguage options on hosted routes:
//   extractDesignLanguage(url, { ...browserOpts, ...(await hostedEngineOptions()) })
// Routes need not call this when DESIGNLANG_HOSTED_GUARD=1 is set; the engine
// then does the same thing itself.
export async function hostedEngineOptions() {
  return getHostedGuard();
}
