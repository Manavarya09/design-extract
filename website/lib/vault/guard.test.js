import test from 'node:test';
import assert from 'node:assert/strict';
import { assertPublicUrl, createRequestGuard } from './guard.js';

const saved = { env: process.env.NODE_ENV, allow: process.env.STUB_ALLOW };
const restore = () => {
  for (const [k, v] of [['NODE_ENV', saved.env], ['STUB_ALLOW', saved.allow]]) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
};

test('the stub guard fails closed by default', async () => {
  process.env.NODE_ENV = 'production';
  delete process.env.STUB_ALLOW;
  try {
    const r = await assertPublicUrl('https://example.com');
    assert.equal(r.ok, false);
    assert.equal(r.status, 503);
    assert.equal(await createRequestGuard()('https://example.com'), false);
  } finally { restore(); }
});

test('the stub guard opens only for tests or STUB_ALLOW=1', async () => {
  try {
    process.env.NODE_ENV = 'test';
    assert.equal((await assertPublicUrl('https://example.com')).ok, true);
    assert.equal((await assertPublicUrl('http://127.0.0.1')).ok, false);
    process.env.NODE_ENV = 'production';
    process.env.STUB_ALLOW = '1';
    assert.equal(await createRequestGuard()('https://example.com'), true);
  } finally { restore(); }
});
