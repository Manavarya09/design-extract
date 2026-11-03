import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runBulkJob } from './agency/bulk-job.js';

function fakes(over = {}) {
  const log = { finished: [], released: [], read: [] };
  const deps = {
    assertPublicUrl: async (u) => ({ ok: true, url: u }),
    claimCredit: async () => ({ runId: 7 }),
    setRun: async () => {},
    projectFor: async () => ({ id: 'p1' }),
    hasAuthCrawl: async () => true,
    loadAuth: async () => ({ host: 'a.test', kind: 'header', secret: { name: 'X-K', value: 'topsecretvalue' } }),
    read: async (a) => { log.read.push(a); return { design: {}, url: a.url }; },
    save: async () => ({ snapshotId: 's1' }),
    releaseCredit: async (id) => { log.released.push(id); },
    finishJob: async (id, patch) => { log.finished.push({ id, ...patch }); },
    ...over,
  };
  return { deps, log };
}
const job = { id: 1, user_id: 'u', url: 'https://a.test/' };

test('a good job saves a snapshot and keeps its credit', async () => {
  const { deps, log } = fakes();
  assert.equal(await runBulkJob(job, deps), 'done');
  assert.equal(log.finished[0].status, 'done');
  assert.equal(log.finished[0].snapshot_id, 's1');
  assert.deepEqual(log.released, []);
  assert.ok(log.read[0].record, 'stored login used');
});

test('no stored login is used when the plan lacks authenticated crawls', async () => {
  const { deps, log } = fakes({ hasAuthCrawl: async () => false });
  await runBulkJob(job, deps);
  assert.equal(log.read[0].record, null);
});

test('a failed read gives the credit back and records why', async () => {
  const { deps, log } = fakes({ read: async () => ({ error: 'timed out', code: 'timeout' }) });
  assert.equal(await runBulkJob(job, deps), 'failed');
  assert.deepEqual(log.released, [7]);
  assert.equal(log.finished[0].error_code, 'timeout');
});

test('out of credits fails the job without reading', async () => {
  const { deps, log } = fakes({ claimCredit: async () => ({ error: 'no credits', code: 'quota' }), read: async () => { throw new Error('should not read'); } });
  assert.equal(await runBulkJob(job, deps), 'quota');
  assert.equal(log.finished[0].status, 'failed');
  assert.deepEqual(log.released, []);
});

test('a thrown error never escapes and returns the credit', async () => {
  const { deps, log } = fakes({ save: async () => { throw new Error('db down'); } });
  assert.equal(await runBulkJob(job, deps), 'failed');
  assert.deepEqual(log.released, [7]);
});

test('a non-public address is blocked before a credit is spent', async () => {
  const { deps, log } = fakes({ assertPublicUrl: async () => ({ ok: false, reason: 'private address' }), claimCredit: async () => { throw new Error('no claim'); } });
  assert.equal(await runBulkJob(job, deps), 'blocked');
  assert.equal(log.finished[0].error_code, 'blocked');
});
