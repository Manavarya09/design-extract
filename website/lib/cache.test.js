import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cacheKey, getCached, putCached } from './cache.js';

let dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'designlang-cache-'));
  process.env.DATA_DIR = dir;
});
after(async () => { await rm(dir, { recursive: true, force: true }); });

test('the viewport screenshot survives the cache, still out of JSON.stringify', async () => {
  const design = { meta: { url: 'https://example.com/' }, colors: { all: [] } };
  const shot = Buffer.from('webp-bytes');
  Object.defineProperty(design.meta, 'viewportShot', { value: shot, enumerable: false });
  const key = cacheKey('https://example.com/');
  await putCached(key, { design });
  const back = await getCached(key);
  assert.deepEqual(back.design.meta.viewportShot, shot);
  assert.ok(!JSON.stringify(back.design).includes('webp'), 'not serialised with the design');
});

test('a design without a screenshot reads back without one', async () => {
  const key = cacheKey('https://no-shot.example/');
  await putCached(key, { design: { meta: { url: 'https://no-shot.example/' } } });
  const back = await getCached(key);
  assert.equal(back.design.meta.viewportShot, undefined);
});
