// JSON storage for the extraction cache, theatre reels and rate-limit
// counters. On the designlang server, DATA_DIR points at a disk folder. With
// a Blob token instead (the old Vercel deploy) it uses Vercel Blob. With
// neither (local dev) there is no store and callers no-op.

import { mkdir, readFile, readdir, rename, stat, utimes, writeFile } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { readBlobJson } from './blob-json.js';

function dataDir() {
  return process.env.DATA_DIR || null;
}

export function hasStore() {
  return !!(dataDir() || process.env.BLOB_READ_WRITE_TOKEN);
}

// Keys are fixed prefixes plus hex hashes, but never let one escape DATA_DIR.
function diskPath(key) {
  const p = normalize(join(dataDir(), key));
  if (!p.startsWith(normalize(dataDir()))) throw new Error(`bad store key: ${key}`);
  return p;
}

// null when the key doesn't exist.
export async function readJson(key, { fresh = false } = {}) {
  if (dataDir()) {
    try {
      return JSON.parse(await readFile(diskPath(key), 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return null;
      throw err;
    }
  }
  return readBlobJson(key, { fresh });
}

export async function writeJson(key, payload) {
  if (dataDir()) {
    const p = diskPath(key);
    await mkdir(dirname(p), { recursive: true });
    // Write then rename, so a reader never sees half a file.
    const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(tmp, JSON.stringify(payload));
    await rename(tmp, p);
    return;
  }
  const { put } = await import('@vercel/blob');
  await put(key, JSON.stringify(payload), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

// Marks a disk file as just used, so cache eviction (lib/ops/disk.js) can drop
// the least recently used first. Fire and forget; no-op without DATA_DIR.
export function touchKey(key) {
  if (!dataDir()) return;
  const now = new Date();
  utimes(diskPath(key), now, now).catch(() => {});
}

// Newest first: [{ key, uploadedAt }] under a prefix like 'extract-cache/'.
export async function listKeys(prefix, limit) {
  if (dataDir()) {
    const dir = diskPath(prefix);
    let names;
    try { names = await readdir(dir); } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
    const entries = await Promise.all(
      names.filter((n) => n.endsWith('.json')).map(async (n) => ({
        key: `${prefix}${n}`,
        uploadedAt: (await stat(join(dir, n))).mtimeMs,
      }))
    );
    return entries.sort((a, b) => b.uploadedAt - a.uploadedAt).slice(0, limit);
  }
  const { list } = await import('@vercel/blob');
  const result = await list({ prefix, limit });
  return (result.blobs || [])
    .map((b) => ({ key: b.pathname, uploadedAt: new Date(b.uploadedAt).getTime() }))
    .sort((a, b) => b.uploadedAt - a.uploadedAt);
}
