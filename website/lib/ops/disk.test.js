import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, utimes, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDiskGuard, evictLru, GB, MB } from './disk.js';

const free = (bytes) => async () => ({ bavail: bytes, bsize: 1, blocks: 100 * GB });

test('the guard pauses under the floor and resumes only with headroom', async () => {
  let bytes = 5 * GB;
  const changes = [];
  const g = createDiskGuard({ path: '/data', minFreeBytes: 2 * GB, statfsImpl: async () => ({ bavail: bytes, bsize: 1, blocks: 100 * GB }), onChange: (c) => changes.push(c.paused) });
  await g.check();
  assert.equal(g.paused(), false);
  bytes = 1.9 * GB;
  await g.check();
  assert.equal(g.paused(), true);
  bytes = 2.1 * GB; // above the floor but inside the hysteresis band
  await g.check();
  assert.equal(g.paused(), true);
  bytes = 2.6 * GB;
  await g.check();
  assert.equal(g.paused(), false);
  assert.deepEqual(changes, [true, false]);
  assert.equal(g.snapshot().freeBytes, 2.6 * GB);
});

test('an unreadable disk reports the error without pausing work', async () => {
  const g = createDiskGuard({ path: '/nope', statfsImpl: async () => { throw new Error('ENOENT'); } });
  const s = await g.check();
  assert.equal(s.paused, false);
  assert.match(s.error, /ENOENT/);
});

async function cacheDir() {
  const root = await mkdtemp(join(tmpdir(), 'dl-evict-'));
  await mkdir(join(root, 'extract-cache'), { recursive: true });
  await mkdir(join(root, 'vault', 'snap1'), { recursive: true });
  return root;
}
async function put(root, rel, size, ageSec) {
  const p = join(root, rel);
  await writeFile(p, Buffer.alloc(size, 1));
  const t = new Date(Date.now() - ageSec * 1000);
  await utimes(p, t, t);
  return p;
}

test('eviction removes the least recently used cache files first, down to 90% of the cap', async () => {
  const root = await cacheDir();
  try {
    await put(root, 'extract-cache/old.json', 400, 3000);
    await put(root, 'extract-cache/mid.json', 400, 2000);
    await put(root, 'extract-cache/new.json', 400, 100);
    const res = await evictLru({ root, maxBytes: 1000 });
    assert.equal(res.removed, 1);
    assert.deepEqual((await readdir(join(root, 'extract-cache'))).sort(), ['mid.json', 'new.json']);
    assert.equal(res.remainingBytes, 800);
    assert.equal(res.freedBytes, 400);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('a recently touched old file survives (use, not age of creation, decides)', async () => {
  const root = await cacheDir();
  try {
    const a = await put(root, 'extract-cache/a.json', 400, 5000);
    await put(root, 'extract-cache/b.json', 400, 1000);
    await put(root, 'extract-cache/c.json', 400, 900);
    const now = new Date();
    await utimes(a, now, now); // a cache hit touches it
    await evictLru({ root, maxBytes: 1000 });
    assert.deepEqual((await readdir(join(root, 'extract-cache'))).sort(), ['a.json', 'c.json']);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('user data and backups are never touched, and nothing is removed under the cap', async () => {
  const root = await cacheDir();
  try {
    await mkdir(join(root, 'backups'), { recursive: true });
    await put(root, 'vault/snap1/shot.webp', 5000, 99999);
    await put(root, 'backups/designlang-1.dump', 5000, 99999);
    await put(root, 'extract-cache/a.json', 100, 10);
    const res = await evictLru({ root, maxBytes: 50 });
    assert.equal(res.removed, 1);
    assert.ok(await stat(join(root, 'vault/snap1/shot.webp')));
    assert.ok(await stat(join(root, 'backups/designlang-1.dump')));
    const res2 = await evictLru({ root, maxBytes: 10 * MB });
    assert.equal(res2.removed, 0);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('with a free-space target it keeps evicting until the disk has room', async () => {
  const root = await cacheDir();
  try {
    for (let i = 0; i < 5; i++) await put(root, `extract-cache/f${i}.json`, 100, 1000 - i * 10);
    const res = await evictLru({ root, maxBytes: 10_000, freeBytes: 0, freeTargetBytes: 250 });
    assert.equal(res.removed, 3); // 3 x 100 bytes freed >= 250
    assert.equal((await readdir(join(root, 'extract-cache'))).length, 2);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('stale half-written .tmp files are cleaned up; fresh ones are left alone', async () => {
  const root = await cacheDir();
  try {
    await put(root, 'extract-cache/x.json.1.2.tmp', 10, 7200);
    await put(root, 'extract-cache/y.json.1.3.tmp', 10, 5);
    await evictLru({ root, maxBytes: 10 * MB });
    assert.deepEqual(await readdir(join(root, 'extract-cache')), ['y.json.1.3.tmp']);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('free() helper shape', async () => {
  assert.equal((await free(7)()).bavail, 7);
});
