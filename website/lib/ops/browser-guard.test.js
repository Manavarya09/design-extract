import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createBrowserPool, overCap, createReaper, PoolUnavailableError } from './browser-guard.js';
import { resolveLimits, browserMemoryArgs } from './limits.js';

function fakeBrowser() {
  const b = new EventEmitter();
  b.closed = false;
  b.pages = [];
  b.newPage = async () => { const p = { closed: false, close: async () => { p.closed = true; }, setContent: async () => {} }; b.pages.push(p); return p; };
  b.close = async () => { b.closed = true; };
  return b;
}
function pool(opts = {}) {
  const launched = [];
  const p = createBrowserPool({ launch: async () => { const b = fakeBrowser(); launched.push(b); return b; }, ...opts });
  return { p, launched };
}

test('leases share one browser; every page is closed when its lease is released', async () => {
  const { p, launched } = pool();
  const a = await p.lease();
  const b = await p.lease();
  assert.equal(launched.length, 1);
  assert.equal(a.browser, b.browser);
  const pageA = await a.newPage();
  const pageB = await b.newPage();
  assert.notEqual(pageA, pageB); // separate pages, hence separate contexts
  await a.release();
  assert.equal(pageA.closed, true);
  assert.equal(pageB.closed, false); // another job's page is untouched
  await b.release();
  assert.equal(pageB.closed, true);
  await a.release(); // idempotent
  assert.equal(p.stats().leases, 0);
});

test('a crashed browser is replaced on the next lease', async () => {
  const { p, launched } = pool();
  const l1 = await p.lease();
  launched[0].emit('disconnected');
  await l1.release();
  const l2 = await p.lease();
  assert.equal(launched.length, 2);
  assert.notEqual(l2.browser, l1.browser);
  await l2.release();
});

test('a crash loop trips a cooldown instead of relaunching forever', async () => {
  let t = 0;
  const { p, launched } = pool({ maxRestarts: 3, restartWindowMs: 60_000, cooldownMs: 10_000, now: () => t });
  for (let i = 0; i < 3; i++) {
    const l = await p.lease();
    launched.at(-1).emit('disconnected');
    await l.release();
  }
  await assert.rejects(p.lease(), PoolUnavailableError);
  assert.equal(p.stats().blocked, true);
  t += 61_000; // window and cooldown pass
  const l = await p.lease();
  assert.equal(launched.length, 4);
  await l.release();
});

test('a browser is recycled after maxLeases, closing once its last lease ends', async () => {
  const { p, launched } = pool({ maxLeases: 2 });
  const a = await p.lease();
  const b = await p.lease();
  const c = await p.lease(); // third lease: the first browser is retired
  assert.equal(launched.length, 2);
  assert.equal(launched[0].closed, false); // a and b still use it
  await a.release();
  assert.equal(launched[0].closed, false);
  await b.release();
  assert.equal(launched[0].closed, true);
  assert.equal(launched[1].closed, false);
  await c.release();
});

test('an old idle browser is recycled by age', async () => {
  let t = 0;
  const { p, launched } = pool({ maxAgeMs: 1000, now: () => t });
  await (await p.lease()).release();
  t += 2000;
  const l = await p.lease();
  assert.equal(launched.length, 2);
  assert.equal(launched[0].closed, true);
  await l.release();
});

test('concurrent first leases launch one browser; probe and close work', async () => {
  const { p, launched } = pool();
  const ls = await Promise.all([p.lease(), p.lease(), p.lease()]);
  assert.equal(launched.length, 1);
  for (const l of ls) await l.release();
  assert.equal(await p.probe(), true);
  await p.close();
  assert.equal(launched[0].closed, true);
});

test('overCap groups processes under their browser and flags only the ones over the cap', () => {
  const MB = 1024 * 1024;
  const procs = [
    { pid: 10, ppid: 1, rssBytes: 200 * MB, isRoot: true },
    { pid: 11, ppid: 10, rssBytes: 900 * MB, isRoot: false },
    { pid: 12, ppid: 11, rssBytes: 500 * MB, isRoot: false }, // grandchild
    { pid: 20, ppid: 1, rssBytes: 100 * MB, isRoot: true },
    { pid: 21, ppid: 20, rssBytes: 300 * MB, isRoot: false },
  ];
  const hit = overCap(procs, 1500 * MB);
  assert.equal(hit.length, 1);
  assert.equal(hit[0].pid, 10);
  assert.equal(hit[0].rssBytes, 1600 * MB);
  assert.deepEqual(overCap(procs, 2000 * MB), []);
});

test('the reaper kills a whole over-cap browser, children first, and reports it', async () => {
  const MB = 1024 * 1024;
  const killed = [];
  const reported = [];
  const r = createReaper({
    capBytes: 1000 * MB,
    read: async () => [
      { pid: 10, ppid: 1, rssBytes: 100 * MB, isRoot: true },
      { pid: 11, ppid: 10, rssBytes: 1200 * MB, isRoot: false },
    ],
    kill: (pid) => killed.push(pid),
    onKill: (b) => reported.push(b.pid),
  });
  const out = await r.sweep();
  assert.deepEqual(killed, [11, 10]);
  assert.deepEqual(reported, [10]);
  assert.equal(out.length, 1);
});

test('limits tie browser concurrency to the cores', () => {
  assert.deepEqual(resolveLimits({}, 4), { cores: 4, globalCap: 4, workerConcurrency: 1, interactive: 2, interactiveQueue: 6 });
  assert.equal(resolveLimits({}, 2).interactive, 1);
  assert.equal(resolveLimits({}, 1).interactive, 1);
  // asking for more than the machine has is clamped to what is left after the worker
  assert.equal(resolveLimits({ MAX_INTERACTIVE: '10', WORKER_CONCURRENCY: '2' }, 4).interactive, 2);
  assert.equal(resolveLimits({ GLOBAL_BROWSER_CAP: '2', MAX_INTERACTIVE: '5' }, 16).interactive, 1);
  assert.equal(resolveLimits({ WORKER_CONCURRENCY: '9' }, 4).workerConcurrency, 2);
  assert.deepEqual(browserMemoryArgs({ BROWSER_HEAP_MB: '512' }), ['--js-flags=--max-old-space-size=512']);
  assert.deepEqual(browserMemoryArgs({}), ['--js-flags=--max-old-space-size=1024']);
});
