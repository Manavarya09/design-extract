import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHttpLayer, routeName, outcomeFor, etagMatches, etagOf } from './http-layer.js';
import { createLogger } from './log.js';
import { createMetrics } from './metrics.js';
import { createInflight } from './inflight.js';
import { currentContext } from './context.js';

const jwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: 'user-1' })).toString('base64url')}.sigsigsig`;

async function serve(handle, { inflight = createInflight(), maxEtagBytes } = {}) {
  const lines = [];
  const metrics = createMetrics();
  const logger = createLogger({ write: (l) => lines.push(JSON.parse(l)) });
  const server = http.createServer(createHttpLayer({ logger, metrics, inflight, handle, maxEtagBytes, livenessBody: () => ({ ok: true }) }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, lines, metrics, inflight, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}
const json = (res, body, status = 200, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(body)); };
const settle = () => new Promise((r) => setTimeout(r, 20));

test('route names collapse ids so metric labels stay bounded', () => {
  assert.equal(routeName('/api/vault/snapshots/3f2b8c9e-1111-4222-8333-444455556666'), '/api/vault/snapshots/:id');
  assert.equal(routeName('/api/badge/stripe.com'), '/api/badge/:id');
  assert.equal(routeName('/api/r/Abcdefghijklmnopqrstuvwx'), '/api/r/:id');
  assert.equal(routeName('/api/Extract'), '/api/extract');
  assert.equal(outcomeFor(200, false), 'ok');
  assert.equal(outcomeFor(404, false), 'client_error');
  assert.equal(outcomeFor(429, false), 'rate_limited');
  assert.equal(outcomeFor(503, false), 'server_error');
  assert.equal(outcomeFor(200, true), 'aborted');
});

test('ETag matching is weak and handles lists and *', () => {
  const e = etagOf(Buffer.from('x'));
  assert.equal(etagMatches(e, e), true);
  assert.equal(etagMatches(`"other", ${e}`, e), true);
  assert.equal(etagMatches(e.replace('W/', ''), e), true);
  assert.equal(etagMatches('*', e), true);
  assert.equal(etagMatches('"nope"', e), false);
  assert.equal(etagMatches(undefined, e), false);
});

test('every response carries a request id, and a sane incoming one is kept', async () => {
  const s = await serve(async (req, res) => json(res, { id: currentContext().reqId }));
  try {
    const a = await fetch(`${s.base}/api/x`);
    assert.match(a.headers.get('x-request-id'), /^[0-9a-f]{16}$/);
    assert.equal((await a.json()).id, a.headers.get('x-request-id')); // the route sees it too
    const b = await fetch(`${s.base}/api/x`, { headers: { 'x-request-id': 'edge-1234-abcd' } });
    assert.equal(b.headers.get('x-request-id'), 'edge-1234-abcd');
    const c = await fetch(`${s.base}/api/x`, { headers: { 'x-request-id': 'bad id with spaces!' } });
    assert.match(c.headers.get('x-request-id'), /^[0-9a-f]{16}$/);
  } finally { await s.close(); }
});

test('access log: route, status, duration, outcome, hashed user, no token', async () => {
  const s = await serve(async (req, res) => json(res, { error: 'nope' }, 402));
  try {
    await fetch(`${s.base}/api/vault/snapshots/3f2b8c9e-1111-4222-8333-444455556666?token=abc`, { headers: { authorization: `Bearer ${jwt}`, 'x-forwarded-for': '203.0.113.9' } });
    await settle();
    const rec = s.lines.find((l) => l.msg === 'request');
    assert.equal(rec.route, '/api/vault/snapshots/:id');
    assert.equal(rec.status, 402);
    assert.equal(rec.outcome, 'client_error');
    assert.equal(typeof rec.durationMs, 'number');
    assert.match(rec.user, /^[0-9a-f]{12}$/);
    assert.match(rec.ip, /^[0-9a-f]{12}$/);
    const raw = JSON.stringify(rec);
    for (const leak of [jwt, 'user-1', '203.0.113.9', 'token=abc']) assert.ok(!raw.includes(leak), `leaked ${leak}`);
    assert.equal(s.metrics.counterTotal('http_requests_total'), 1);
    assert.equal(s.metrics.gaugeValue('http_in_flight'), 0);
  } finally { await s.close(); }
});

test('a 5xx is logged at error level and counted', async () => {
  const s = await serve(async (req, res) => json(res, {}, 500));
  try {
    await fetch(`${s.base}/api/boom`);
    await settle();
    assert.equal(s.lines.find((l) => l.msg === 'request').level, 'error');
    assert.equal(s.metrics.counterTotal('http_5xx_total'), 1);
  } finally { await s.close(); }
});

test('GET /api responses get an ETag and cache headers; If-None-Match gives a 304', async () => {
  let handled = 0;
  const s = await serve(async (req, res) => { handled++; json(res, { hello: 'world' }); });
  try {
    const first = await fetch(`${s.base}/api/stats`);
    const etag = first.headers.get('etag');
    assert.match(etag, /^W\/"/);
    assert.equal(first.headers.get('cache-control'), 'no-cache');
    assert.deepEqual(await first.json(), { hello: 'world' });
    assert.equal(first.headers.get('content-length'), String(JSON.stringify({ hello: 'world' }).length));

    const second = await fetch(`${s.base}/api/stats`, { headers: { 'if-none-match': etag } });
    assert.equal(second.status, 304);
    assert.equal(await second.text(), '');
    assert.equal(second.headers.get('etag'), etag);
    assert.equal(handled, 2);

    const other = await fetch(`${s.base}/api/stats`, { headers: { 'if-none-match': '"stale"' } });
    assert.equal(other.status, 200);
  } finally { await s.close(); }
});

test('authenticated GETs are private; a route that set its own cache-control keeps it', async () => {
  const s = await serve(async (req, res) => json(res, { a: 1 }, 200, req.url.includes('own') ? { 'cache-control': 'public, max-age=15' } : {}));
  try {
    const priv = await fetch(`${s.base}/api/dashboard`, { headers: { authorization: 'Bearer x' } });
    assert.equal(priv.headers.get('cache-control'), 'private, no-cache');
    assert.match(priv.headers.get('vary'), /Authorization/);
    const own = await fetch(`${s.base}/api/own`);
    assert.equal(own.headers.get('cache-control'), 'public, max-age=15');
    assert.ok(own.headers.get('etag'));
  } finally { await s.close(); }
});

test('streams, no-store responses, errors and POSTs are passed through untouched', async () => {
  const s = await serve(async (req, res) => {
    if (req.url.startsWith('/api/stream')) {
      res.writeHead(200, { 'content-type': 'application/x-ndjson' });
      res.write('{"a":1}\n');
      setTimeout(() => res.end('{"b":2}\n'), 30);
    } else if (req.url.startsWith('/api/nostore')) json(res, { x: 1 }, 200, { 'cache-control': 'no-store' });
    else if (req.url.startsWith('/api/missing')) json(res, { error: 'no' }, 404);
    else json(res, { posted: true });
  });
  try {
    const t0 = Date.now();
    const res = await fetch(`${s.base}/api/stream`);
    const reader = res.body.getReader();
    const firstChunk = await reader.read();
    assert.equal(new TextDecoder().decode(firstChunk.value), '{"a":1}\n');
    assert.ok(Date.now() - t0 < 25, 'first line must arrive before the stream ends');
    await reader.read();
    assert.equal(res.headers.get('etag'), null);

    assert.equal((await fetch(`${s.base}/api/nostore`)).headers.get('etag'), null);
    const nf = await fetch(`${s.base}/api/missing`);
    assert.equal(nf.status, 404);
    assert.equal(nf.headers.get('etag'), null);
    const post = await fetch(`${s.base}/api/thing`, { method: 'POST', body: '{}' });
    assert.equal(post.headers.get('etag'), null);
    assert.deepEqual(await post.json(), { posted: true });
  } finally { await s.close(); }
});

test('a body over the limit streams through without an ETag', async () => {
  const big = 'x'.repeat(5000);
  const s = await serve(async (req, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.write(big.slice(0, 2500)); res.end(big.slice(2500)); }, { maxEtagBytes: 1000 });
  try {
    const res = await fetch(`${s.base}/api/big`);
    assert.equal(res.headers.get('etag'), null);
    assert.equal((await res.text()).length, 5000);
  } finally { await s.close(); }
});

test('Next-style handlers (setHeader + statusCode + write/end) work', async () => {
  const s = await serve(async (req, res) => { res.statusCode = 200; res.setHeader('content-type', 'application/json'); res.write('{"a"'); res.end(':1}'); });
  try {
    const r = await fetch(`${s.base}/api/y`);
    assert.deepEqual(await r.json(), { a: 1 });
    assert.ok(r.headers.get('etag'));
  } finally { await s.close(); }
});

test('liveness is answered without the app, and draining refuses new API work with 503', async () => {
  let reached = 0;
  const s = await serve(async (req, res) => { reached++; json(res, {}); });
  try {
    assert.deepEqual(await (await fetch(`${s.base}/api/health`)).json(), { ok: true });
    assert.equal(reached, 0);
    s.inflight.startDraining();
    const r = await fetch(`${s.base}/api/extract`, { method: 'POST', body: '{}' });
    assert.equal(r.status, 503);
    assert.equal(r.headers.get('retry-after'), '5');
    assert.equal(reached, 0);
    assert.equal((await fetch(`${s.base}/api/status`)).status, 200); // exempt, so probes still see it
    assert.equal((await fetch(`${s.base}/some-page`)).status, 200);
  } finally { await s.close(); }
});

test('an API request in progress is in-flight work until it finishes', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const s = await serve(async (req, res) => { await gate; json(res, {}); });
  try {
    const p = fetch(`${s.base}/api/slow`);
    // Wait for the request to reach the server rather than guessing a delay;
    // on a loaded machine one tick is not always enough.
    const until = async (ok) => { for (let i = 0; i < 200 && !ok(); i++) await new Promise((r) => setTimeout(r, 10)); };
    await until(() => s.inflight.size() === 1);
    assert.equal(s.inflight.size(), 1);
    release();
    await (await p).text();
    await until(() => s.inflight.size() === 0);
    assert.equal(s.inflight.size(), 0);
  } finally { await s.close(); }
});
