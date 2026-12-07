import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trackJob } from './ops.mjs';
import { createInflight } from '../lib/ops/inflight.js';
import { createMetrics, createSlowest } from '../lib/ops/metrics.js';
import { observeRpc } from '../lib/ops/supabase-hooks.js';

function env() {
  return { inflight: createInflight(), metrics: createMetrics(), slowest: createSlowest(), now: (() => { let t = 0; return () => (t += 500); })() };
}

test('a job is in flight while it runs and its claims are visible to a drain', async () => {
  const e = env();
  let release;
  const job = trackJob('monitor', { id: 'abcdef123456', url: 'https://example.com/x' }, async () => {
    observeRpc('claim_credits', { p_url: 'https://example.com/x', p_tool: 'extract' }, { data: { billed: 'paid', run_id: 77 } });
    await new Promise((r) => { release = r; });
    return 'done';
  }, e);
  await new Promise((r) => setImmediate(r));
  assert.equal(e.inflight.size(), 1);
  const refunds = [];
  const drain = e.inflight.drain({ timeoutMs: 5, refund: async (id) => refunds.push(id) });
  const out = await drain;
  assert.deepEqual(refunds, [77]);
  assert.equal(out.refunded, 1);
  release();
  await job;
});

test('a finished job leaves nothing to refund and records metrics', async () => {
  const e = env();
  const result = await trackJob('deep', { id: 'j1', url: 'https://slow.example.org' }, async () => 'done', e);
  assert.equal(result, 'done');
  assert.equal(e.inflight.size(), 0);
  assert.equal(e.metrics.counterValue('worker_jobs_total', { kind: 'deep', outcome: 'ok' }), 1);
  assert.equal(e.metrics.quantiles('worker_job_duration_ms').count, 1);
  assert.equal(e.slowest.list()[0].host, 'slow.example.org');
});

test('failed outcomes and throws are counted as failures', async () => {
  const e = env();
  assert.equal(await trackJob('monitor', { url: 'https://a.com' }, async () => 'failed', e), 'failed');
  await assert.rejects(trackJob('monitor', { url: 'https://a.com' }, async () => { throw new Error('x'); }, e), /x/);
  assert.equal(e.metrics.counterValue('worker_jobs_total', { kind: 'monitor', outcome: 'failed' }), 2);
  assert.equal(e.metrics.hourly('worker_job_failures_total').at(-1).value, 2);
  assert.equal(e.inflight.size(), 0);
});

test('concurrent jobs keep their claims separate', async () => {
  const e = env();
  const gates = [];
  const mk = (id, runId) => trackJob('monitor', { id, url: 'https://a.com' }, async () => {
    observeRpc('claim_credits', { p_url: 'https://a.com' }, { data: { billed: 'free', run_id: runId } });
    await new Promise((r) => gates.push(r));
  }, e);
  const a = mk('a', 1);
  const b = mk('b', 2);
  await new Promise((r) => setImmediate(r));
  gates[0](); // job a finishes normally
  await a;
  const refunds = [];
  await e.inflight.drain({ timeoutMs: 5, refund: async (id) => refunds.push(id) });
  assert.deepEqual(refunds, [2]); // only the job still running is refunded
  gates[1]();
  await b;
});
