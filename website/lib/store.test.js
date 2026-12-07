import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hasStore, readJson, writeJson, listKeys } from './store.js';

let dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'designlang-store-'));
  process.env.DATA_DIR = dir;
});
after(async () => {
  delete process.env.DATA_DIR;
  await rm(dir, { recursive: true, force: true });
});

test('disk store round-trips JSON and reports missing keys as null', async () => {
  assert.equal(hasStore(), true);
  await writeJson('extract-cache/abc.json', { design: { a: 1 } });
  assert.deepEqual(await readJson('extract-cache/abc.json'), { design: { a: 1 } });
  assert.equal(await readJson('extract-cache/missing.json'), null);
});

test('listKeys returns newest first under a prefix', async () => {
  await writeJson('theatre-reel/one.json', { n: 1 });
  await new Promise((r) => setTimeout(r, 20));
  await writeJson('theatre-reel/two.json', { n: 2 });
  const keys = await listKeys('theatre-reel/', 10);
  assert.deepEqual(keys.map((k) => k.key), ['theatre-reel/two.json', 'theatre-reel/one.json']);
  assert.deepEqual(await listKeys('nothing-here/', 10), []);
});

test('keys cannot escape DATA_DIR', async () => {
  await assert.rejects(() => writeJson('../escape.json', {}), /bad store key/);
});
