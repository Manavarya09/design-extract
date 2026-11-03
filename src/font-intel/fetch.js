// Fetching one font file into memory, with limits.
//
// The bytes are only ever held in a Buffer for analysis. Nothing here writes
// them to disk, caches them or serves them on.
//
// Every request goes through a host checker (the same { check(host) } shape as
// website/lib/net-guard.js createHostChecker). The checker resolves the name and
// refuses anything that is not a public address, and this module then connects
// to the address the checker returned, never to the name, so a second DNS answer
// cannot move the request onto a private network. Each redirect hop is checked
// again. The hosted server passes net-guard's checker; the local CLI falls back
// to net-guard when it is present and otherwise to a small checker of its own.

import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { isPublicIp } from '../utils/ip-classify.js';

export const DEFAULT_MAX_BYTES = 4 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 12_000;      // idle socket timeout
const DEFAULT_DEADLINE_MS = 20_000;     // total time for one fetch, redirects included
const MAX_REDIRECTS = 3;

// A minimal checker for when net-guard is not on disk (the published package).
export function basicHostChecker() {
  return {
    async check(host) {
      const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '');
      if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) {
        return { ok: false, reason: 'Private hostname' };
      }
      if (net.isIP(h)) return isPublicIp(h) ? { ok: true, addresses: [h] } : { ok: false, reason: 'Private IP address' };
      let answers;
      try { answers = await dns.promises.lookup(h, { all: true, verbatim: true }); } catch { return { ok: false, reason: 'Hostname could not be resolved' }; }
      const addresses = answers.map((a) => a.address);
      if (!addresses.length || !addresses.every(isPublicIp)) return { ok: false, reason: 'Hostname resolves to a non-public address' };
      return { ok: true, addresses };
    },
  };
}

// net-guard's checker when the repo's website tree is there, else the basic one.
let defaultCheckerPromise;
export function defaultHostChecker() {
  if (!defaultCheckerPromise) {
    defaultCheckerPromise = import('../../website/lib/net-guard.js')
      .then((m) => m.createHostChecker())
      .catch(() => basicHostChecker());
  }
  return defaultCheckerPromise;
}

// The page a font is fetched for, sent as Referer and Origin the way a browser
// sends them for a font request. Sites that refuse hotlinking (apple.com answers
// 404 without them) then serve the file they serve their own pages.
function pageHeaders(referer) {
  if (!referer) return {};
  try {
    const r = new URL(referer);
    if (r.protocol !== 'https:' && r.protocol !== 'http:') return {};
    return { referer: `${r.origin}${r.pathname}`, origin: r.origin };
  } catch { return {}; }
}

function once(url, address, { timeoutMs, maxBytes, deadlineMs, referer }) {
  const u = new URL(url);
  const lib = u.protocol === 'https:' ? https : http;
  return new Promise((resolve) => {
    let done = false;
    let timer;
    const finish = (v) => { if (!done) { done = true; clearTimeout(timer); resolve(v); } };
    const req = lib.request({
      protocol: u.protocol,
      hostname: u.hostname,
      port: u.port || undefined,
      path: `${u.pathname}${u.search}`,
      method: 'GET',
      agent: false,
      servername: net.isIP(u.hostname) ? undefined : u.hostname,
      headers: { host: u.host, accept: 'font/woff2,font/woff,font/ttf,font/otf,*/*;q=0.5', 'accept-encoding': 'identity', 'user-agent': 'designlang-font-intel', ...pageHeaders(referer) },
      // Connect to the validated address, keep the name for TLS and Host.
      lookup: (_host, opts, cb) => {
        const family = net.isIP(address);
        if (opts && opts.all) cb(null, [{ address, family }]);
        else cb(null, address, family);
      },
      timeout: timeoutMs,
    }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        finish({ redirect: res.headers.location });
        return;
      }
      if (status !== 200) { res.resume(); finish({ error: `http_${status}` }); return; }
      const declared = Number(res.headers['content-length']);
      if (Number.isFinite(declared) && declared > maxBytes) { res.destroy(); finish({ error: 'too_large' }); return; }
      const chunks = [];
      let size = 0;
      res.on('data', (c) => {
        size += c.length;
        if (size > maxBytes) { res.destroy(); finish({ error: 'too_large' }); return; }
        chunks.push(c);
      });
      res.on('end', () => finish({ bytes: Buffer.concat(chunks, size) }));
      res.on('error', () => finish({ error: 'network' }));
      res.on('close', () => finish({ error: 'network' }));
    });
    // A server that drips bytes keeps the idle timeout alive, so cap the whole request.
    timer = setTimeout(() => { req.destroy(); finish({ error: 'timeout' }); }, Math.max(deadlineMs, 1));
    req.on('timeout', () => { req.destroy(); finish({ error: 'timeout' }); });
    req.on('error', () => finish({ error: 'network' }));
    req.end();
  });
}

/**
 * Fetch a font file.
 *   -> { ok: true, bytes, finalUrl } or { ok: false, reason }
 * reason is one of: bad_url, timeout (idle or total deadline), blocked, too_large, timeout, network, too_many_redirects, http_<status>.
 * `extraPorts` exists for tests that serve fixtures on ephemeral ports. `referer` is
 * the page the font belongs to (sent as Referer and Origin).
 */
export async function fetchFontBytes(url, { checker, maxBytes = DEFAULT_MAX_BYTES, timeoutMs = DEFAULT_TIMEOUT_MS, deadlineMs = DEFAULT_DEADLINE_MS, extraPorts = [], referer } = {}) {
  const endsAt = Date.now() + deadlineMs;
  const guard = checker || await defaultHostChecker();
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let u;
    try { u = new URL(current); } catch { return { ok: false, reason: 'bad_url' }; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, reason: 'bad_url' };
    const portOk = !u.port || u.port === '443' || (u.protocol === 'http:' && u.port === '80') || extraPorts.includes(Number(u.port));
    if (!portOk) return { ok: false, reason: 'blocked' };
    const left = () => endsAt - Date.now();
    if (left() <= 0) return { ok: false, reason: 'timeout' };
    let lookupTimer;
    const verdict = await Promise.race([
      Promise.resolve(guard.check(u.hostname)).catch(() => ({ ok: false })),
      new Promise((r) => { lookupTimer = setTimeout(() => r({ ok: false, timedOut: true }), left()); }),
    ]).finally(() => clearTimeout(lookupTimer));
    if (verdict.timedOut) return { ok: false, reason: 'timeout' };
    if (!verdict.ok || !verdict.addresses?.length) return { ok: false, reason: 'blocked' };
    const r = await once(current, verdict.addresses[0], { timeoutMs, maxBytes, deadlineMs: left(), referer });
    if (r.redirect) {
      try { current = new URL(r.redirect, current).href; } catch { return { ok: false, reason: 'bad_url' }; }
      continue;
    }
    if (r.error) return { ok: false, reason: r.error };
    return { ok: true, bytes: r.bytes, finalUrl: current };
  }
  return { ok: false, reason: 'too_many_redirects' };
}
