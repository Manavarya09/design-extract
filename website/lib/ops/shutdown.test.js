import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInflight } from './inflight.js';
import { createShutdown } from './shutdown.js';
import { runWithContext } from './context.js';
import { observeRpc } from './supabase-hooks.js';
import { _resetShared } from './context.js';

const tick = () => new Promise((r) => setImmediate(r));

test('drain returns at once when nothing is running', async () => {
  const inf = createInflight();
  const out = await inf.drain({ timeoutMs: 50 });
  assert.deepEqual(out, { waited: 0, finished: 0, forced: 0, refunded: 0, refundFailed: 0 });
  assert.equal(inf.isDraining(), true);
});

test('drain waits for in-flight work to finish and refunds nothing', async () => {
  const inf = createInflight();
  const refunds = [];
  const h = inf.begin({ claims: new Set([11]) });
  const p = inf.drain({ timeoutMs: 5000, refund: async (id) => refunds.push(id) });
  await tick();
  h.done();
  const out = await p;
  assert.equal(out.finished, 1);
  assert.equal(out.forced, 0);
  assert.deepEqual(refunds, []);
});

test('at the deadline, cut-off work has its slot released and its claims refunded', async () => {
  const inf = createInflight();
  const refunds = [];
  let released = 0;
  inf.begin({ claims: new Set([1, 2]), release: () => { released++; } });
  const finishing = inf.begin({ claims: new Set([3]) });
  finishing.done(); // finished normally before the deadline: its claim stays spent
  const out = await inf.drain({ timeoutMs: 10, refund: async (id) => refunds.push(id) });
  assert.equal(out.forced, 1);
  assert.equal(out.refunded, 2);
  assert.equal(released, 1);
  assert.deepEqual(refunds.sort(), [1, 2]);
  assert.equal(inf.size(), 0);
});

test('a failing or hanging refund is counted and does not block shutdown', async () => {
  const inf = createInflight();
  inf.begin({ claims: new Set([1, 2]) });
  const out = await inf.drain({
    timeoutMs: 5, refundTimeoutMs: 20,
    refund: (id) => (id === 1 ? Promise.reject(new Error('db down')) : new Promise(() => {})),
  });
  assert.equal(out.refunded, 0);
  assert.equal(out.refundFailed, 2);
});

test('draining is visible so new work can be refused', async () => {
  const inf = createInflight();
  assert.equal(inf.isDraining(), false);
  inf.startDraining();
  assert.equal(inf.isDraining(), true);
});

test('credit claims made inside a request context are tracked and untracked', () => {
  _resetShared();
  const ctx = { claims: new Set(), host: null };
  runWithContext(ctx, () => {
    observeRpc('claim_credits', { p_url: 'https://example.com/a', p_tool: 'extract', p_units: 1 }, { data: { billed: 'paid', run_id: 42 } });
    assert.deepEqual([...ctx.claims], [42]);
    assert.equal(ctx.host, 'example.com');
    observeRpc('claim_credits', { p_url: 'https://x.io', p_tool: 'extract' }, { data: { billed: 'quota' } });
    assert.deepEqual([...ctx.claims], [42]); // a refused claim holds nothing
    observeRpc('release_credits', { p_run_id: 42 }, { data: null });
    assert.equal(ctx.claims.size, 0);
  });
  _resetShared();
});

test('shutdown runs drain, then the cleanup steps, then exits 0, once', async () => {
  const inf = createInflight();
  const order = [];
  let exitCode = null;
  const refunds = [];
  inf.begin({ claims: new Set([9]), release: () => order.push('release') });
  const shutdown = createShutdown({
    inflight: inf, timeoutMs: 10, refund: async (id) => refunds.push(id),
    beforeDrain: async () => { order.push(`draining=${inf.isDraining()}`); },
    steps: [{ name: 'server', fn: async () => order.push('server') }, { name: 'boom', fn: async () => { throw new Error('x'); } }, { name: 'pool', fn: async () => order.push('pool') }],
    exit: (c) => { exitCode = c; }, log: () => {},
  });
  const a = shutdown('SIGTERM');
  const b = shutdown('SIGTERM');
  assert.equal(a, b);
  const drained = await a;
  assert.equal(drained.forced, 1);
  assert.deepEqual(refunds, [9]);
  assert.deepEqual(order, ['draining=true', 'release', 'server', 'pool']);
  assert.equal(exitCode, 0);
});

test('a second signal while shutting down forces an immediate exit', async () => {
  const inf = createInflight();
  inf.begin({});
  const codes = [];
  const shutdown = createShutdown({ inflight: inf, timeoutMs: 200, exit: (c) => codes.push(c), log: () => {} });
  const first = shutdown('SIGTERM');
  shutdown('SIGINT');
  assert.deepEqual(codes, [1]);
  await first;
  assert.deepEqual(codes, [1, 0]);
});
