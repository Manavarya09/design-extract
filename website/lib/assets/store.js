// Stored asset packs, on the server disk at DATA_DIR/assets/<projectId>/ in the
// same way Vault files are: written by the API after a run, served only through
// the API after a workspace-membership check, never straight from the web
// server. One pack per project (the newest replaces the last). Without
// DATA_DIR (local dev) nothing is stored.
//
//   manifest.json.gz   what the project page shows
//   pack.zip           the download; single files are read out of it

import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import JSZip from 'jszip';
import { filesEnabled, isUuid } from '../vault/files.js';
import { ASSET_TTL_DAYS } from './cost.js';

const DAY = 24 * 3600 * 1000;
const SAFE_PATH = /^(icons|logos|logo-kit|favicons|social)\/[a-z0-9][a-z0-9._/-]{0,120}$/i;
const TYPES = {
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon',
  avif: 'image/avif', json: 'application/json', html: 'text/html; charset=utf-8',
};

export function isSafePackPath(p) {
  return typeof p === 'string' && SAFE_PATH.test(p) && !p.includes('..') && !p.includes('//');
}

export function packContentType(path) {
  return TYPES[String(path).split('.').pop().toLowerCase()] || 'application/octet-stream';
}

function dirFor(projectId) {
  if (!isUuid(projectId)) throw new Error('bad project id');
  return join(process.env.DATA_DIR, 'assets', projectId.toLowerCase());
}

export async function writePack(projectId, { manifest, zip }) {
  if (!filesEnabled()) return { stored: false };
  const dir = dirFor(projectId);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'pack.zip'), zip);
  await writeFile(join(dir, 'manifest.json.gz'), gzipSync(JSON.stringify(manifest)));
  return { stored: true };
}

/** The manifest, or null (none stored, or expired). */
export async function readPackManifest(projectId, { now = Date.now() } = {}) {
  if (!filesEnabled()) return null;
  try {
    const file = join(dirFor(projectId), 'manifest.json.gz');
    const st = await stat(file);
    if (now - st.mtimeMs > ASSET_TTL_DAYS * DAY) return null;
    return JSON.parse(gunzipSync(await readFile(file)).toString('utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function readPackZip(projectId) {
  if (!filesEnabled()) return null;
  try {
    return await readFile(join(dirFor(projectId), 'pack.zip'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/** One file out of the stored zip: { buffer, type } or null. */
export async function readPackFile(projectId, path) {
  if (!isSafePackPath(path)) return null;
  const buf = await readPackZip(projectId);
  if (!buf) return null;
  const entry = (await JSZip.loadAsync(buf)).file(path);
  if (!entry) return null;
  return { buffer: await entry.async('nodebuffer'), type: packContentType(path) };
}

/** Remove packs older than the time limit. Returns how many. */
export async function sweepPacks(dataDir, { now = Date.now(), days = ASSET_TTL_DAYS } = {}) {
  if (!dataDir) return 0;
  const root = join(dataDir, 'assets');
  let n = 0;
  for (const name of await readdir(root).catch(() => [])) {
    const st = await stat(join(root, name, 'manifest.json.gz')).catch(() => null);
    if (st && now - st.mtimeMs > days * DAY) {
      await rm(join(root, name), { recursive: true, force: true });
      n++;
    }
  }
  return n;
}
