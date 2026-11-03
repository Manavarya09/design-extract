// Disk guard and cache eviction for the one VM disk.
//
// The guard samples free space under DATA_DIR. Below minFreeBytes (2 GB) it
// reports "paused": the API refuses new browser runs and the worker stops
// claiming heavy jobs. It resumes only once free space is back above
// resumeFreeBytes (25% higher), so it cannot flap around the line.
//
// evictLru() trims the derived caches (never user data: vault files, backups)
// by size, deleting the least recently used files first. "Used" is the newer
// of atime and mtime; cache hits also touch the file (store.touchKey), because
// many filesystems are mounted relatime/noatime.

import { statfs, readdir, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { shared } from './context.js';

export const GB = 1024 ** 3;
export const MB = 1024 ** 2;

// Directories under DATA_DIR that are caches and safe to delete from.
export const EVICTABLE = ['extract-cache', 'reels', 'timemachine-cdx', 'ratelimit'];

export async function diskFree(path, statfsImpl = statfs) {
  const s = await statfsImpl(path);
  return { freeBytes: Number(s.bavail) * Number(s.bsize), totalBytes: Number(s.blocks) * Number(s.bsize) };
}

export function createDiskGuard({
  path,
  minFreeBytes = 2 * GB,
  resumeFreeBytes = Math.ceil(minFreeBytes * 1.25),
  intervalMs = 30_000,
  statfsImpl = statfs,
  onChange = () => {},
  now = Date.now,
} = {}) {
  let isPaused = false;
  let last = null;
  let timer = null;

  async function check() {
    try {
      const { freeBytes, totalBytes } = await diskFree(path, statfsImpl);
      last = { freeBytes, totalBytes, checkedAt: now(), error: null };
      const next = isPaused ? freeBytes < resumeFreeBytes : freeBytes < minFreeBytes;
      if (next !== isPaused) {
        isPaused = next;
        try { onChange({ paused: next, freeBytes }); } catch { /* observer only */ }
      }
    } catch (err) {
      // Cannot read the disk: report it, but do not stop work on a guess.
      last = { ...(last || {}), checkedAt: now(), error: String(err?.message || err) };
    }
    return snapshot();
  }

  const snapshot = () => ({
    paused: isPaused, minFreeBytes, path,
    freeBytes: last?.freeBytes ?? null, totalBytes: last?.totalBytes ?? null,
    checkedAt: last?.checkedAt ?? null, error: last?.error ?? null,
  });

  return {
    check,
    paused: () => isPaused,
    snapshot,
    start() {
      if (timer) return;
      check();
      timer = setInterval(check, intervalMs);
      timer.unref?.();
    },
    stop() { clearInterval(timer); timer = null; },
  };
}

// The guard for this process, or null when DATA_DIR is not set.
export function getDiskGuard() {
  return shared('disk-guard', () => {
    if (!process.env.DATA_DIR) return null;
    const minMb = Number(process.env.DISK_MIN_FREE_MB);
    return createDiskGuard({
      path: process.env.DATA_DIR,
      minFreeBytes: (Number.isFinite(minMb) && minMb > 0 ? minMb : 2048) * MB,
      onChange: ({ paused, freeBytes }) => {
        console.warn(`[disk] heavy jobs ${paused ? 'paused' : 'resumed'}: ${Math.round(freeBytes / MB)} MB free`);
      },
    });
  });
}

export function heavyJobsPaused() {
  return !!getDiskGuard()?.paused();
}

async function walk(dir, out, depth = 0) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (depth < 3) await walk(p, out, depth + 1); continue; }
    if (!e.isFile()) continue;
    try {
      const s = await stat(p);
      out.push({ path: p, size: s.size, used: Math.max(s.atimeMs, s.mtimeMs), mtime: s.mtimeMs });
    } catch { /* vanished */ }
  }
}

/**
 * Trim the caches under `root` to `maxBytes` (down to 90% of it, so the next
 * write does not trigger another pass). With `freeTargetBytes` it also keeps
 * deleting until the disk has that much free (`freeBytes` is the current
 * figure), which is what the disk guard uses when space runs out.
 * Returns { scanned, removed, freedBytes, remainingBytes }.
 */
export async function evictLru({
  root, prefixes = EVICTABLE, maxBytes, freeBytes = null, freeTargetBytes = null,
  unlinkImpl = unlink, now = Date.now, staleTmpMs = 3_600_000,
} = {}) {
  const files = [];
  for (const p of prefixes) await walk(join(root, p), files);
  let total = files.reduce((n, f) => n + f.size, 0);
  const result = { scanned: files.length, removed: 0, freedBytes: 0, remainingBytes: total };

  const drop = async (f) => {
    try { await unlinkImpl(f.path); } catch (err) { if (err?.code !== 'ENOENT') return false; }
    result.removed += 1; result.freedBytes += f.size; total -= f.size;
    return true;
  };

  // Leftovers of interrupted atomic writes.
  const keep = [];
  for (const f of files) {
    if (f.path.endsWith('.tmp') && now() - f.mtime > staleTmpMs) await drop(f); else keep.push(f);
  }

  keep.sort((a, b) => a.used - b.used); // least recently used first
  const lowWater = Math.floor(maxBytes * 0.9);
  let free = freeBytes;
  for (const f of keep) {
    const overSize = Number.isFinite(maxBytes) && total > (result.freedBytes ? lowWater : maxBytes);
    const needFree = freeTargetBytes != null && free != null && free < freeTargetBytes;
    if (!overSize && !needFree) break;
    if (await drop(f) && free != null) free += f.size;
  }
  result.remainingBytes = total;
  return result;
}
