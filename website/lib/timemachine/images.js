// Images for a capture: a thumbnail for the timeline and a 64-bit fingerprint of
// the header's left side, which is where the logo is on nearly every site.
// sharp is loaded on first use so pure tests never need it.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TS = /^\d{14}$/;

// dHash of the top-left corner: 9x8 greyscale, a bit per "brighter than its right neighbour".
export async function logoFingerprint(shot) {
  if (!shot?.length) return null;
  try {
    const { default: sharp } = await import('sharp');
    const meta = await sharp(shot).metadata();
    const w = meta.width || 1440;
    const crop = { left: 0, top: 0, width: Math.min(w, Math.max(240, Math.round(w * 0.25))), height: Math.min(meta.height || 900, 96) };
    const { data } = await sharp(shot).extract(crop).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    let bits = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += data[y * 9 + x] > data[y * 9 + x + 1] ? '1' : '0';
    let hex = '';
    for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    return hex;
  } catch {
    return null;
  }
}

export async function makeThumb(shot) {
  if (!shot?.length) return null;
  try {
    const { default: sharp } = await import('sharp');
    return await sharp(shot).resize(560, 350, { fit: 'cover', position: 'top' }).webp({ quality: 74 }).toBuffer();
  } catch {
    return null;
  }
}

function thumbPath(dataDir, jobId, ts) {
  if (!UUID.test(jobId) || !TS.test(ts)) throw new Error('bad thumb id');
  return join(dataDir, 'timemachine', jobId.toLowerCase(), `${ts}.webp`);
}

export async function writeThumb(dataDir, jobId, ts, buf) {
  if (!dataDir || !buf) return false;
  const file = thumbPath(dataDir, jobId, ts);
  await mkdir(join(file, '..'), { recursive: true });
  await writeFile(file, buf);
  return true;
}

export async function readThumb(dataDir, jobId, ts) {
  if (!dataDir) return null;
  try { return await readFile(thumbPath(dataDir, jobId, ts)); } catch (err) {
    if (err.code === 'ENOENT' || err.message === 'bad thumb id') return null;
    throw err;
  }
}

export async function removeThumbs(dataDir, jobId) {
  if (!dataDir || !UUID.test(jobId)) return;
  await rm(join(dataDir, 'timemachine', jobId.toLowerCase()), { recursive: true, force: true });
}
