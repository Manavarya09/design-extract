// Files from a deep run (responsive screenshots, interaction screenshots, the
// scroll video, and the manifest that describes them) on the server disk at
// DATA_DIR/vault/<snapshotId>/deep/, next to the snapshot's own files. They are
// served through /api/vault/deep after an ownership check, never straight from
// the web server. Videos expire after VIDEO_TTL_DAYS and the rest after
// DEEP_TTL_DAYS; the worker's sweeper calls sweepDeep. Without DATA_DIR (local
// dev) nothing is stored and the page shows them as expired.

import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { DEEP_TTL_DAYS, VIDEO_TTL_DAYS, videoExpiry } from '../deep.js';
import { filesEnabled, isUuid } from './files.js';

const DAY = 24 * 3600 * 1000;
const MANIFEST = 'deep.json.gz';
// Only these names are ever read back: a folder, then a plain file name.
const SAFE_FILE = /^(responsive|interactions|motion|edge)\/[a-z0-9][a-z0-9._-]*\.(jpg|webm)$/;
const TYPES = { jpg: 'image/jpeg', webm: 'video/webm' };

export function isSafeDeepFile(name) {
  return typeof name === 'string' && SAFE_FILE.test(name) && !name.includes('..');
}

export function deepContentType(name) {
  return TYPES[String(name).split('.').pop()] || 'application/octet-stream';
}

function dirFor(id) {
  if (!isUuid(id)) throw new Error('bad snapshot id');
  return join(process.env.DATA_DIR, 'vault', id.toLowerCase(), 'deep');
}

// Every file path a manifest points at.
export function manifestFiles(manifest) {
  const files = new Set();
  for (const f of Object.values(manifest?.responsive?.screenshots || {})) files.add(f);
  for (const o of manifest?.interactions?.opened || []) if (o.shot) files.add(o.shot);
  const edge = manifest?.edgeStates;
  if (edge) {
    if (edge.notFound?.shot) files.add(edge.notFound.shot);
    if (edge.loading?.shot) files.add(edge.loading.shot);
    for (const f of edge.validation?.fields || []) if (f.shot) files.add(f.shot);
    for (const e of edge.empty || []) if (e.shot) files.add(e.shot);
    for (const t of edge.toasts || []) if (t.shot) files.add(t.shot);
  }
  const v = manifest?.interactions?.scroll?.video;
  if (v?.file) files.add(v.file);
  return [...files].filter(isSafeDeepFile);
}

/**
 * Move a finished run's files into the snapshot's folder and write the manifest.
 * `srcDir` is the temp folder the engine wrote into. Returns { stored, files }.
 */
export async function storeDeep(id, { srcDir, manifest, now = Date.now() }) {
  if (!filesEnabled()) return { stored: false, files: 0 };
  const dir = dirFor(id);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  let files = 0;
  for (const name of manifestFiles(manifest)) {
    try {
      const dest = join(dir, name);
      await mkdir(dirname(dest), { recursive: true });
      await copyFile(join(srcDir, name), dest);
      files++;
    } catch { /* a missing file shows as expired */ }
  }
  const stored = { ...manifest, storedAt: new Date(now).toISOString() };
  if (stored.interactions?.scroll?.video) stored.interactions.scroll.video = { ...stored.interactions.scroll.video, expiresAt: videoExpiry(now) };
  await writeFile(join(dir, MANIFEST), gzipSync(JSON.stringify(stored)));
  return { stored: true, files };
}

async function exists(path) {
  try { await stat(path); return true; } catch { return false; }
}

/**
 * The manifest with an `available` map (file -> bool) so the page can say
 * "expired" for what the sweeper has removed. null when there is none.
 */
export async function readDeepManifest(id) {
  if (!filesEnabled()) return null;
  let manifest;
  try {
    manifest = JSON.parse(gunzipSync(await readFile(join(dirFor(id), MANIFEST))).toString('utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
  const available = {};
  for (const name of manifestFiles(manifest)) available[name] = await exists(join(dirFor(id), name));
  return { ...manifest, available };
}

/** { buffer, type } for a file named in a manifest, or null when it is gone. */
export async function readDeepFile(id, name) {
  if (!filesEnabled() || !isSafeDeepFile(name)) return null;
  try {
    return { buffer: await readFile(join(dirFor(id), name)), type: deepContentType(name) };
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/**
 * Remove videos past their time and whole deep folders past theirs. Age is the
 * manifest's mtime, which is when the run was stored. Returns counts.
 */
export async function sweepDeep(dataDir, { now = Date.now(), videoDays = VIDEO_TTL_DAYS, deepDays = DEEP_TTL_DAYS } = {}) {
  const out = { videos: 0, folders: 0 };
  if (!dataDir) return out;
  const vault = join(dataDir, 'vault');
  for (const name of await readdir(vault).catch(() => [])) {
    const deep = join(vault, name, 'deep');
    const st = await stat(join(deep, MANIFEST)).catch(() => null);
    if (!st) continue;
    const age = now - st.mtimeMs;
    if (age > deepDays * DAY) {
      await rm(deep, { recursive: true, force: true });
      out.folders++;
      continue;
    }
    if (age > videoDays * DAY) {
      const motion = join(deep, 'motion');
      for (const f of await readdir(motion).catch(() => [])) {
        if (f.endsWith('.webm')) { await rm(join(motion, f), { force: true }); out.videos++; }
      }
    }
  }
  return out;
}
