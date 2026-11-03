// Screenshot and export-bundle files for snapshots, on the server disk at
// DATA_DIR/vault/<snapshotId>/. They are served through the API after an
// ownership check, never straight from the web server. Without DATA_DIR
// (local dev) nothing is stored and the UI shows them as expired.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(v) {
  return typeof v === 'string' && UUID.test(v);
}

export function filesEnabled() {
  return !!process.env.DATA_DIR;
}

function dirFor(id) {
  if (!isUuid(id)) throw new Error('bad snapshot id');
  return join(process.env.DATA_DIR, 'vault', id.toLowerCase());
}

// The viewport shot arrives as a Buffer from a live run, or as the JSON form
// of one ({ type: 'Buffer', data } or base64) when it came out of the cache.
export function toBuffer(shot) {
  if (!shot) return null;
  if (Buffer.isBuffer(shot)) return shot;
  if (shot instanceof Uint8Array) return Buffer.from(shot);
  if (typeof shot === 'string') return Buffer.from(shot.replace(/^data:[^,]+,/, ''), 'base64');
  if (shot.type === 'Buffer' && Array.isArray(shot.data)) return Buffer.from(shot.data);
  return null;
}

// Returns which files were written.
export async function writeSnapshotFiles(id, { shot, bundle }) {
  const out = { has_screenshot: false, has_bundle: false };
  if (!filesEnabled()) return out;
  const dir = dirFor(id);
  await mkdir(dir, { recursive: true });
  const buf = toBuffer(shot);
  if (buf?.length) {
    await writeFile(join(dir, 'shot.webp'), buf);
    out.has_screenshot = true;
  }
  if (bundle) {
    await writeFile(join(dir, 'bundle.json.gz'), gzipSync(JSON.stringify(bundle)));
    out.has_bundle = true;
  }
  return out;
}

export async function readShot(id) {
  if (!filesEnabled()) return null;
  try {
    return await readFile(join(dirFor(id), 'shot.webp'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

// { files: { name: text } } or null when the bundle has expired.
export async function readBundle(id) {
  if (!filesEnabled()) return null;
  try {
    return JSON.parse(gunzipSync(await readFile(join(dirFor(id), 'bundle.json.gz'))).toString('utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function removeSnapshotFiles(id) {
  if (!filesEnabled()) return;
  await rm(dirFor(id), { recursive: true, force: true });
}
