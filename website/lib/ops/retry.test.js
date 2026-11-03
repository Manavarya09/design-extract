import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backoffDelay, withRetry, resilientFetch } from './retry.js';

const noSleep = () => Promise.resolve();
const netErr = (code) => Object.assign(new TypeError('fetch failed'), { cause: { code } });
const res = (status, headers = {}) => ({ status, ok: status < 400, headers: new Headers(headers) });

test('backoff is jittered inside an exponential ceiling', () => {
  assert.equal(backoffDelay(0, { baseMs: 100, random: () => 0.999 }), 99);
  assert.equal(backoffDelay(3, { baseMs: 100, maxMs: 5000, random: () => 0.5 }), 400);
  assert.equal(backoffDelay(10, { baseMs: 100, maxMs: 1000, random: () => 1 - 1e-9 }), 999);
  assert.equal(backoffDelay(2, { baseMs: 100, random: () => 0 }), 0);
});

test('withRetry retries up to the limit and honours isRetryable', async () => {
  let n = 0;
  const delays = [];
  const out = await withRetry(async () => { if (++n < 3) throw new Error('flaky'); return 'ok'; }, { sleep: async (ms) => delays.push(ms), random: () => 0.5, baseMs: 100 });
  assert.equal(out, 'ok');
  assert.deepEqual(delays, [50, 100]);

  n = 0;
  await assert.rejects(withRetry(async () => { n++; throw new Error('always'); }, { retries: 2, sleep: noSleep }), /always/);
  assert.equal(n, 3);

  n = 0;
  await assert.rejects(withRetry(async () => { n++; throw new Error('fatal'); }, { isRetryable: () => false, sleep: noSleep }), /fatal/);
  assert.equal(n, 1);
});

test('GET is retried on network errors and 503', async () => {
  const seq = [netErr('ECONNRESET'), res(503), res(200)];
  let i = 0;
  const f = resilientFetch(async () => { const r = seq[i++]; if (r instanceof Error) throw r; return r; }, { sleep: noSleep, random: () => 0 });
  const r = await f('https://db/rest', { method: 'GET' });
  assert.equal(r.status, 200);
  assert.equal(i, 3);
});

test('a POST is never retried after it may have been sent', async () => {
  let calls = 0;
  const f = resilientFetch(async () => { calls++; throw netErr('ECONNRESET'); }, { sleep: noSleep });
  await assert.rejects(f('https://db/rpc/claim_credits', { method: 'POST', body: '{}' }));
  assert.equal(calls, 1);

  calls = 0;
  const g = resilientFetch(async () => { calls++; return res(503); }, { sleep: noSleep });
  const r = await g('https://db/rpc/claim_credits', { method: 'POST', body: '{}' });
  assert.equal(r.status, 503);
  assert.equal(calls, 1);
});

test('a POST is retried when the request provably never left, or on 429', async () => {
  let calls = 0;
  const f = resilientFetch(async () => { calls++; if (calls < 3) throw netErr('ECONNREFUSED'); return res(200); }, { sleep: noSleep });
  assert.equal((await f('https://db/rpc/x', { method: 'POST', body: '{}' })).status, 200);
  assert.equal(calls, 3);

  calls = 0;
  const g = resilientFetch(async () => (++calls === 1 ? res(429, { 'retry-after': '1' }) : res(201)), { sleep: noSleep });
  assert.equal((await g('https://db/rest', { method: 'POST', body: '{}' })).status, 201);
});

test('gives up after the retry budget and returns the last response', async () => {
  let calls = 0;
  const f = resilientFetch(async () => { calls++; return res(502); }, { retries: 2, sleep: noSleep });
  assert.equal((await f('https://db/rest')).status, 502);
  assert.equal(calls, 3);
});

test('the caller can abort and the attempt carries a timeout signal', async () => {
  const ctl = new AbortController();
  ctl.abort();
  let calls = 0;
  let signal;
  const f = resilientFetch(async (u, init) => { calls++; signal = init.signal; throw Object.assign(new Error('aborted'), { name: 'AbortError' }); }, { sleep: noSleep });
  await assert.rejects(f('https://db/rest', { signal: ctl.signal }));
  assert.equal(calls, 1);
  assert.ok(signal.aborted);
});
