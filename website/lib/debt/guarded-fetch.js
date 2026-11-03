// fetchText for hosted debt scans. Every hop (the page, each redirect, each
// stylesheet) goes through net-guard: the URL syntax is checked, the host is
// resolved and every answer must be public, and the connection is made to the
// validated address itself, so a second DNS answer cannot redirect it.
// Redirects are followed by hand and re-validated. Responses are size-capped.

import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import { createHostChecker } from '../net-guard.js';
import { validateTargetUrl } from '../url-safety.js';

const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 5;

function once({ url, address, family, maxBytes, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === 'https:' ? https : http;
    const req = mod.request({
      protocol: url.protocol,
      hostname: url.hostname,
      port: url.port || undefined,
      path: `${url.pathname}${url.search}`,
      method: 'GET',
      agent: false,
      timeout: timeoutMs,
      servername: url.hostname,
      headers: { host: url.host, 'user-agent': 'designlang-debt/1 (+https://designlang.app)', accept: 'text/html,text/css,*/*;q=0.5', 'accept-encoding': 'gzip, deflate, br' },
      // Connect to the address we validated, whatever DNS says now.
      lookup: (_host, opts, cb) => (opts?.all ? cb(null, [{ address, family }]) : cb(null, address, family)),
    }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        resolve({ redirect: res.headers.location, status });
        return;
      }
      const enc = String(res.headers['content-encoding'] || '').toLowerCase();
      const stream = enc === 'gzip' ? res.pipe(zlib.createGunzip())
        : enc === 'br' ? res.pipe(zlib.createBrotliDecompress())
          : enc === 'deflate' ? res.pipe(zlib.createInflate()) : res;
      const chunks = [];
      let size = 0;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve({ status, text: Buffer.concat(chunks).subarray(0, maxBytes).toString('utf8'), contentType: String(res.headers['content-type'] || '') });
      };
      stream.on('data', (c) => {
        size += c.length;
        chunks.push(c);
        if (size >= maxBytes) { finish(); res.destroy(); }
      });
      stream.on('end', finish);
      stream.on('error', () => finish());
      res.on('error', () => finish());
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end();
  });
}

/**
 * createGuardedFetchText({ checker, validate }) -> fetchText(url, { maxBytes })
 * `validate` and `checker` are injectable for tests.
 */
export function createGuardedFetchText({ checker = createHostChecker({ cacheMs: 0 }), validate = validateTargetUrl, timeoutMs = TIMEOUT_MS } = {}) {
  return async function fetchText(raw, { maxBytes = 2 * 1024 * 1024 } = {}) {
    let current = raw;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const v = validate(current);
      if (!v.ok) return { ok: false, status: 0, url: current, text: '', blocked: v.reason };
      const url = new URL(v.url);
      const r = await checker.check(url.hostname);
      if (!r.ok || !r.addresses?.length) return { ok: false, status: 0, url: current, text: '', blocked: r.reason || 'blocked' };
      const address = r.addresses[0];
      let res;
      try {
        res = await once({ url, address, family: address.includes(':') ? 6 : 4, maxBytes, timeoutMs });
      } catch {
        return { ok: false, status: 0, url: current, text: '' };
      }
      if (res.redirect) {
        try { current = new URL(res.redirect, url).href; } catch { return { ok: false, status: res.status, url: current, text: '' }; }
        continue;
      }
      return { ok: res.status >= 200 && res.status < 300, status: res.status, url: current, text: res.text, contentType: res.contentType };
    }
    return { ok: false, status: 0, url: current, text: '' };
  };
}

/** guard(url) for stylesheet links: public hosts only. */
export function createUrlGuard({ checker = createHostChecker({ cacheMs: 0 }), validate = validateTargetUrl } = {}) {
  return async (raw) => {
    const v = validate(raw);
    if (!v.ok) return false;
    const r = await checker.check(new URL(v.url).hostname);
    return !!r.ok;
  };
}
