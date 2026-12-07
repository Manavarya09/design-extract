import { test } from 'node:test';
import assert from 'node:assert/strict';
import { interpretClaim } from './account.js';

test('a free claim goes ahead and carries the run id for release', () => {
  const r = interpretClaim({ billed: 'free', run_id: 7, used: 1, limit: 3 });
  assert.deepEqual(r, { ok: true, billed: 'free', runId: 7, used: 1, limit: 3 });
});

test('a paid claim goes ahead', () => {
  const r = interpretClaim({ billed: 'paid', run_id: 12, used: 143, limit: 200 });
  assert.equal(r.ok, true);
  assert.equal(r.runId, 12);
});

test('quota is refused with its own code, not treated as a billed run', () => {
  const r = interpretClaim({ billed: 'quota', used: 200, limit: 200 });
  assert.equal(r.ok, false);
  assert.equal(r.status, 402);
  assert.equal(r.code, 'quota');
});

test('denied asks the user to subscribe', () => {
  const r = interpretClaim({ billed: 'denied', used: 3, limit: 3 });
  assert.equal(r.ok, false);
  assert.equal(r.status, 402);
  assert.equal(r.code, 'subscribe');
});

test('anything unrecognised is refused rather than billed', () => {
  for (const data of [null, undefined, {}, 'paid', { billed: 'surprise', run_id: 1 }, { billed: 'paid' }]) {
    const r = interpretClaim(data);
    assert.equal(r.ok, false, JSON.stringify(data));
    assert.equal(r.status, 503);
  }
});
