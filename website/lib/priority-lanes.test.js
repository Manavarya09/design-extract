import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSemaphore, laneFor, runTimeoutMs, busyResponse, queueLine } from './rate-limit.js';

function clock(start = 1_000_000) {
  let t = start;
  const now = () => t;
  now.advance = (ms) => { t += ms; };
  return now;
}

function waiter(sem, key, lane, order) {
  return sem.acquire(key, { lane }).then((r) => { order.push(key); return r; });
}

test('a Pro run jumps ahead of free runs that queued just before it', async () => {
  const now = clock();
  const sem = createSemaphore({ max: 1, maxQueue: 6, boostMs: 30_000, now });
  const first = await sem.acquire('holder');
  const order = [];
  const free1 = waiter(sem, 'free1', 0, order);
  now.advance(1000);
  const free2 = waiter(sem, 'free2', 0, order);
  now.advance(1000);
  const pro = waiter(sem, 'pro', 1, order);
  first.release();
  (await pro).release();
  (await free1).release();
  (await free2).release();
  assert.deepEqual(order, ['pro', 'free1', 'free2']);
});

test('aging: a free run that waited past the boost beats a fresh Pro run', async () => {
  const now = clock();
  const sem = createSemaphore({ max: 1, maxQueue: 6, boostMs: 30_000, now });
  const holder = await sem.acquire('holder');
  const order = [];
  const free = waiter(sem, 'old-free', 0, order);
  now.advance(45_000);
  const pro = waiter(sem, 'new-pro', 1, order);
  holder.release();
  (await free).release();
  (await pro).release();
  assert.deepEqual(order, ['old-free', 'new-pro']);
});

test('the same lane is first come, first served', async () => {
  const now = clock();
  const sem = createSemaphore({ max: 1, maxQueue: 6, now });
  const holder = await sem.acquire('holder');
  const order = [];
  const ps = ['a', 'b', 'c'].map((k) => { now.advance(10); return waiter(sem, k, 1, order); });
  holder.release();
  for (const p of ps) (await p).release();
  assert.deepEqual(order, ['a', 'b', 'c']);
});

test('free runs cannot take the places reserved for paid lanes', async () => {
  const sem = createSemaphore({ max: 1, maxQueue: 3, reserve: 1 });
  await sem.acquire('holder');
  sem.acquire('f1', { lane: 0 });
  sem.acquire('f2', { lane: 0 });
  assert.equal((await sem.acquire('f3', { lane: 0 })).busy, 'full');
  sem.acquire('p1', { lane: 1 });
  assert.equal(sem.stats().queued, 3, 'the reserved place is still open to Pro');
  assert.equal((await sem.acquire('p2', { lane: 1 })).busy, 'full');
});

test('the queue position accounts for lanes and rides on the refusal', async () => {
  const now = clock();
  const sem = createSemaphore({ max: 1, maxQueue: 4, reserve: 0, boostMs: 30_000, now });
  await sem.acquire('holder');
  sem.acquire('f1', { lane: 0 });
  sem.acquire('f2', { lane: 0 });
  assert.equal(sem.position(0), 3);
  assert.equal(sem.position(1), 1);
  const seen = [];
  sem.acquire('p1', { lane: 1, onQueue: (q) => seen.push(q) });
  assert.deepEqual(seen, [{ position: 1, size: 3, lane: 1 }]);
  sem.acquire('p2', { lane: 1 });
  const refused = await sem.acquire('f9', { lane: 0 });
  assert.equal(refused.busy, 'full');
  assert.equal(refused.queue.position, 5);
  assert.equal(refused.queue.size, 4);
});

test('a refusal is a 429 that carries the queue position', async () => {
  const res = busyResponse('full', 'example.com', { position: 3, size: 6, max: 6, lane: 0, active: 2 });
  assert.equal(res.status, 429);
  assert.equal(res.headers.get('x-queue-position'), '3');
  const body = await res.json();
  assert.equal(body.queue.position, 3);
  assert.match(queueLine(body.queue), /3rd in line \(6 waiting\)/);
  assert.match(queueLine(body.queue), /Pro runs go ahead/);
  assert.doesNotMatch(queueLine({ ...body.queue, lane: 1 }), /Pro runs/);
  assert.match(queueLine({ position: 11, size: 0, lane: 1 }), /11th/);
  assert.equal(queueLine(null), '');
});

test('paid credits mean the Pro lane, and Pro gets a longer timeout', () => {
  assert.equal(laneFor({ billed: 'paid' }), 1);
  assert.equal(laneFor({ billed: 'free' }), 0);
  assert.equal(laneFor(undefined), 0);
  assert.equal(runTimeoutMs(0), 120_000);
  assert.equal(runTimeoutMs(1), 240_000);
});
