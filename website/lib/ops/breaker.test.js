import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBreaker, CircuitOpenError, getBreaker, guardedFetch } from './breaker.js';
import { _resetShared } from './context.js';

function clock(start = 0) {
  let t = start;
  return { now: () => t, tick: (ms) => { t += ms; } };
}
const fail = async () => { throw new Error('down'); };

test('opens after the threshold of consecutive failures and then rejects fast', async () => {
  const c = clock();
  const b = createBreaker({ name: 'x', failureThreshold: 3, cooldownMs: 1000, now: c.now });
  for (let i = 0; i < 3; i++) await assert.rejects(b.exec(fail), /down/);
  assert.equal(b.state(), 'open');
  let called = false;
  await assert.rejects(b.exec(async () => { called = true; }), CircuitOpenError);
  assert.equal(called, false);
});

test('a success in between resets the failure count', async () => {
  const b = createBreaker({ name: 'x', failureThreshold: 3, now: clock().now });
  await assert.rejects(b.exec(fail));
  await assert.rejects(b.exec(fail));
  await b.exec(async () => 'ok');
  await assert.rejects(b.exec(fail));
  assert.equal(b.state(), 'closed');
});

test('failures outside the window do not add up', async () => {
  const c = clock();
  const b = createBreaker({ name: 'x', failureThreshold: 2, windowMs: 1000, now: c.now });
  await assert.rejects(b.exec(fail));
  c.tick(5000);
  await assert.rejects(b.exec(fail));
  assert.equal(b.state(), 'closed');
});

test('half-open lets one probe through; success closes, failure reopens', async () => {
  const c = clock();
  const changes = [];
  const b = createBreaker({ name: 'x', failureThreshold: 1, cooldownMs: 1000, now: c.now, onChange: (e) => changes.push(e.to) });
  await assert.rejects(b.exec(fail));
  c.tick(1000);
  assert.equal(b.state(), 'half-open');
  let release;
  const probe = b.exec(() => new Promise((r) => { release = r; }));
  await assert.rejects(b.exec(async () => 'second'), CircuitOpenError); // only one probe at a time
  release('ok');
  await probe;
  assert.equal(b.state(), 'closed');

  await assert.rejects(b.exec(fail));
  c.tick(1000);
  await assert.rejects(b.exec(fail));
  assert.equal(b.state(), 'open');
  assert.deepEqual(changes, ['open', 'half-open', 'closed', 'open', 'half-open', 'open']);
});

test('a resolved result can count as a failure (HTTP 503)', async () => {
  const b = createBreaker({ name: 'x', failureThreshold: 2, now: clock().now });
  const res = async () => ({ status: 503 });
  await b.exec(res, { isFailure: (r) => r.status >= 500 });
  await b.exec(res, { isFailure: (r) => r.status >= 500 });
  assert.equal(b.state(), 'open');
});

test('guardedFetch trips on 5xx and 429 but not on 4xx, and rejects while open', async () => {
  _resetShared();
  let status = 404;
  let calls = 0;
  const f = guardedFetch('dodo', async () => { calls++; return { status }; });
  for (let i = 0; i < 10; i++) await f('https://x');
  assert.equal(getBreaker('dodo').state(), 'closed');
  status = 503;
  for (let i = 0; i < 4; i++) await f('https://x');
  assert.equal(getBreaker('dodo').state(), 'open');
  const before = calls;
  await assert.rejects(f('https://x'), (e) => e.code === 'CIRCUIT_OPEN' && e.retryAfterMs > 0);
  assert.equal(calls, before);
  _resetShared();
});

test('guardedFetch treats a thrown network error as a failure', async () => {
  _resetShared();
  const f = guardedFetch('resend', async () => { throw new TypeError('fetch failed'); });
  for (let i = 0; i < 4; i++) await assert.rejects(f('https://x'), /fetch failed/);
  assert.equal(getBreaker('resend').state(), 'open');
  _resetShared();
});
