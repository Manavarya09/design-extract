// The request layer around Next's handler (used by server/api-server.mjs).
// One place for everything that applies to every request:
//
//   - a request id (honours a sane incoming x-request-id) in x-request-id and
//     in the request context every log line and run inherits;
//   - one access-log line per request: route, status, duration, outcome and a
//     hashed user id (never the token, never an e-mail);
//   - request/duration metrics per route;
//   - cache headers and an ETag on GET /api/* responses, with 304 handling;
//   - /api/health answered here, so liveness never depends on Next;
//   - 503 for new /api requests while the server is draining for shutdown.

import { createHash, randomBytes } from 'node:crypto';
import { runWithContext } from './context.js';
import { hashId, userHashFromAuthHeader } from './redact.js';

const STREAMING = /(ndjson|event-stream|octet-stream|zip|video|audio)/i;
const DRAIN_EXEMPT = new Set(['/api/health', '/api/ready', '/api/status']);
const SEG_PARAM = /^(?:[0-9a-f]{8}-[0-9a-f-]{27}|[0-9a-f]{16,}|\d+|[\w-]{22,}|[^/]*\.[^/]*)$/i;

// /api/vault/snapshots/<uuid> -> /api/vault/snapshots/:id (bounded label cardinality)
export function routeName(pathname) {
  const parts = String(pathname || '/').split('?')[0].split('/').filter(Boolean).slice(0, 7);
  return `/${parts.map((p) => (SEG_PARAM.test(p) ? ':id' : p.toLowerCase().slice(0, 40))).join('/')}`;
}

export function outcomeFor(status, aborted) {
  if (aborted) return 'aborted';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'server_error';
  if (status >= 400) return 'client_error';
  return 'ok';
}

export function etagOf(buf) {
  return `W/"${createHash('sha1').update(buf).digest('base64url').slice(0, 27)}"`;
}

// If-None-Match against our ETag, using weak comparison.
export function etagMatches(header, etag) {
  if (!header) return false;
  if (header.trim() === '*') return true;
  const strip = (t) => t.trim().replace(/^W\//, '');
  return header.split(',').some((t) => strip(t) === strip(etag));
}

// Buffers small, non-streaming GET responses to give them an ETag and answer
// If-None-Match with a 304; everything else is passed through untouched (and
// streams are never held back).
function withEtag(req, res, { maxBytes, authed }) {
  const origWriteHead = res.writeHead.bind(res);
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  const origFlush = res.flushHeaders?.bind(res);
  let head = null;           // deferred writeHead(status, headers)
  let mode = 'undecided';    // 'buffer' | 'pass'
  let chunks = [];
  let size = 0;

  const header = (n) => {
    if (head?.headers) for (const k of Object.keys(head.headers)) if (k.toLowerCase() === n) return head.headers[k];
    return res.getHeader(n);
  };

  function commitHead() {
    if (head) { const h = head; head = null; origWriteHead(h.status, h.reason, h.headers); }
  }

  function decide() {
    if (mode !== 'undecided') return;
    const status = head?.status ?? res.statusCode;
    const type = String(header('content-type') || '');
    const cc = String(header('cache-control') || '');
    const ok = status === 200 && !header('etag') && !header('content-range') && !header('content-encoding')
      && !STREAMING.test(type) && !/no-store/i.test(cc) && !res.headersSent;
    mode = ok ? 'buffer' : 'pass';
    if (mode === 'pass') commitHead();
  }

  const toBuf = (c, enc) => (Buffer.isBuffer(c) ? c : Buffer.from(c, typeof enc === 'string' ? enc : 'utf8'));

  res.writeHead = (status, reason, headers) => {
    if (typeof reason !== 'string') { headers = reason; reason = undefined; }
    if (mode === 'pass' || res.headersSent) return origWriteHead(status, reason, headers);
    head = { status, reason, headers: Array.isArray(headers) ? undefined : headers };
    res.statusCode = status;
    if (head.headers) { for (const [k, v] of Object.entries(head.headers)) res.setHeader(k, v); head.headers = undefined; }
    return res;
  };
  res.flushHeaders = () => { decide(); if (mode === 'pass') { commitHead(); origFlush?.(); } };
  res.write = (chunk, enc, cb) => {
    decide();
    if (mode === 'pass') { commitHead(); return origWrite(chunk, enc, cb); }
    const b = toBuf(chunk, enc);
    size += b.length;
    chunks.push(b);
    if (size > maxBytes) { // too big to hold: flush what we have and stream on
      mode = 'pass';
      commitHead();
      const held = Buffer.concat(chunks); chunks = [];
      origWrite(held);
    }
    if (typeof enc === 'function') enc(); else if (typeof cb === 'function') cb();
    return true;
  };
  res.end = (chunk, enc, cb) => {
    if (typeof chunk === 'function') { cb = chunk; chunk = undefined; enc = undefined; }
    else if (typeof enc === 'function') { cb = enc; enc = undefined; }
    decide();
    if (mode === 'pass') { commitHead(); return origEnd(chunk, enc, cb); }
    if (chunk != null && chunk !== '') { const b = toBuf(chunk, enc); size += b.length; chunks.push(b); }
    const body = Buffer.concat(chunks);
    chunks = [];
    const etag = etagOf(body);
    res.setHeader('ETag', etag);
    if (!res.getHeader('cache-control')) res.setHeader('Cache-Control', authed ? 'private, no-cache' : 'no-cache');
    if (authed) res.setHeader('Vary', [res.getHeader('vary'), 'Authorization'].filter(Boolean).join(', '));
    mode = 'pass';
    if (etagMatches(req.headers['if-none-match'], etag)) {
      res.statusCode = 304;
      res.removeHeader('content-length');
      res.removeHeader('content-type');
      res.removeHeader('transfer-encoding');
      head = null;
      return origEnd(cb);
    }
    res.setHeader('Content-Length', body.length);
    commitHead();
    return origEnd(body, cb);
  };
}

export function createHttpLayer({ logger, metrics, inflight, handle, now = Date.now, maxEtagBytes = 1024 * 1024, livenessBody }) {
  const hash = (v) => hashId(v);

  return async function handler(req, res) {
    const t0 = now();
    let pathname = '/';
    try { pathname = new URL(req.url, 'http://x').pathname; } catch { /* keep '/' */ }
    const incoming = String(req.headers['x-request-id'] || '');
    const reqId = /^[\w.-]{8,64}$/.test(incoming) ? incoming : randomBytes(8).toString('hex');
    const route = routeName(pathname);
    const isApi = pathname.startsWith('/api/');
    const auth = req.headers.authorization;
    const ctx = { reqId, route, method: req.method, userHash: userHashFromAuthHeader(auth), host: null, claims: new Set() };
    res.setHeader('x-request-id', reqId);

    metrics.set('http_in_flight', (metrics.gaugeValue('http_in_flight') ?? 0) + 1);
    let finished = false;
    let unit = null; // this request as in-flight work, so a shutdown drain waits for it
    const finish = () => {
      if (finished) return;
      finished = true;
      unit?.done();
      const aborted = !res.writableFinished;
      const status = res.statusCode;
      const ms = now() - t0;
      const klass = `${Math.floor(status / 100)}xx`;
      metrics.set('http_in_flight', Math.max(0, (metrics.gaugeValue('http_in_flight') ?? 1) - 1));
      metrics.inc('http_requests_total', { route, method: req.method, class: klass });
      if (status >= 500) metrics.incWindowed('http_5xx_total', {});
      metrics.observe('http_request_duration_ms', ms, { route });
      const outcome = outcomeFor(status, aborted);
      logger[status >= 500 ? 'error' : 'info']('request', {
        reqId, method: req.method, route, status, durationMs: ms, outcome,
        user: ctx.userHash, bytes: Number(res.getHeader('content-length')) || undefined,
        ip: hash(req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress),
        ...(ctx.claims.size && { openClaims: ctx.claims.size }),
      });
    };
    res.on('close', finish);

    if (pathname === '/api/health' && livenessBody) {
      const body = JSON.stringify(livenessBody());
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(body) });
      res.end(body);
      return;
    }

    if (isApi && inflight.isDraining() && !DRAIN_EXEMPT.has(pathname) && req.method !== 'OPTIONS') {
      const body = JSON.stringify({ error: 'The server is restarting. Try again in a few seconds.' });
      res.writeHead(503, { 'content-type': 'application/json', 'retry-after': '5', connection: 'close', 'content-length': Buffer.byteLength(body) });
      res.end(body);
      return;
    }

    if (isApi) unit = inflight.begin({ kind: 'http', route });
    if (isApi && req.method === 'GET') withEtag(req, res, { maxBytes: maxEtagBytes, authed: !!auth });

    await runWithContext(ctx, () => handle(req, res));
  };
}
