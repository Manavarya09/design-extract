import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRate, createSemaphore, laneFor, runTimeoutMs, busyResponse, queueLine, _resetRateLimit,
} from './rate-limit.js';

beforeEach(() => _resetRateLimit());

test('first three requests allowed, fourth blocked', () => {
  const key = 'ip-1';
  assert.equal(checkRate(key).allowed, true);
  assert.equal(checkRate(key).allowed, true);
  assert.equal(checkRate(key).allowed, true);
  assert.equal(checkRate(key).allowed, false);
});

test('remaining counts down', () => {
  const key = 'ip-2';
  assert.equal(checkRate(key).remaining, 2);
  assert.equal(checkRate(key).remaining, 1);
  assert.equal(checkRate(key).remaining, 0);
  assert.equal(checkRate(key).remaining, 0);
});

test('different keys have independent budgets', () => {
  checkRate('a');
  checkRate('a');
  checkRate('a');
  assert.equal(checkRate('a').allowed, false);
  assert.equal(checkRate('b').allowed, true);
});

test('window reset after expiry', async () => {
  const key = 'ip-3';
  const opts = { limit: 2, windowMs: 30 };
  assert.equal(checkRate(key, opts).allowed, true);
  assert.equal(checkRate(key, opts).allowed, true);
  assert.equal(checkRate(key, opts).allowed, false);
  await new Promise((r) => setTimeout(r, 40));
  const after = checkRate(key, opts);
  assert.equal(after.allowed, true);
  assert.equal(after.remaining, 1);
});

test('custom limit respected', () => {
  const key = 'ip-4';
  const opts = { limit: 5, windowMs: 60000 };
  for (let i = 0; i < 5; i++) assert.equal(checkRate(key, opts).allowed, true);
  assert.equal(checkRate(key, opts).allowed, false);
});

test('resetAt advances with the first-seen time', () => {
  const key = 'ip-5';
  const { resetAt: a } = checkRate(key, { limit: 3, windowMs: 60000 });
  const { resetAt: b } = checkRate(key, { limit: 3, windowMs: 60000 });
  assert.equal(a, b);
});

test('semaphore runs up to max, queues the next, refuses past the queue', async () => {
  const sem = createSemaphore({ max: 2, maxQueue: 1 });
  const a = await sem.acquire();
  const b = await sem.acquire();
  let c;
  const pending = sem.acquire().then((r) => { c = r; });
  await Promise.resolve();
  assert.equal(c, undefined, 'third waits');
  assert.deepEqual(sem.stats(), { active: 2, queued: 1 });
  assert.equal((await sem.acquire()).busy, 'full');
  a.release();
  await pending;
  assert.equal(typeof c.release, 'function');
  assert.deepEqual(sem.stats(), { active: 2, queued: 0 });
  b.release();
  c.release();
  assert.deepEqual(sem.stats(), { active: 0, queued: 0 });
});

test('semaphore allows one run per user and release is idempotent', async () => {
  const sem = createSemaphore({ max: 3, maxQueue: 0 });
  const a = await sem.acquire('u1');
  assert.equal((await sem.acquire('u1')).busy, 'user');
  assert.equal(typeof (await sem.acquire('u2')).release, 'function');
  a.release();
  a.release();
  assert.equal(sem.stats().active, 1);
  assert.equal(typeof (await sem.acquire('u1')).release, 'function');
});
