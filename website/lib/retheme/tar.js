// A strict reader for the .tar.gz GitHub serves for a commit.
//
// A repo archive is untrusted. This reader never creates a link, never writes
// outside the target and never trusts a size it has not counted:
//
//   - gunzip with a hard cap on the decompressed size (zip bombs stop there)
//   - regular files and directories only; symlinks, hardlinks, devices and
//     FIFOs are skipped and reported (submodules are not in the archive, and
//     Git LFS files arrive as small pointer files, never fetched)
//   - every name goes through safeRelPath (no .., no absolute paths, no
//     backslashes or control characters), after the archive's top folder is cut
//   - caps on entries, on each file and on the total

import { gunzipSync } from 'node:zlib';
import { safeRelPath, isTextPath, SKIP_DIR } from '../../../src/retheme/index.js';

export const TAR_LIMITS = Object.freeze({
  compressedBytes: 40 * 1024 * 1024,
  bytes: 160 * 1024 * 1024,         // decompressed
  entries: 20000,
  fileBytes: 8 * 1024 * 1024,       // one file on disk (images, fonts)
  textBytes: 256 * 1024,            // one file read for planning
});

export class ArchiveError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const str = (buf, start, len) => {
  const s = buf.subarray(start, start + len);
  const z = s.indexOf(0);
  return (z < 0 ? s : s.subarray(0, z)).toString('utf8');
};
const octal = (buf, start, len) => {
  const s = str(buf, start, len).trim();
  return s ? parseInt(s, 8) : 0;
};

function paxPath(data) {
  // "<len> key=value\n" records
  let i = 0;
  const text = data.toString('utf8');
  let path = null;
  while (i < text.length) {
    const sp = text.indexOf(' ', i);
    if (sp < 0) break;
    const len = parseInt(text.slice(i, sp), 10);
    if (!Number.isFinite(len) || len <= 0) break;
    const rec = text.slice(sp + 1, i + len - 1);
    const eq = rec.indexOf('=');
    if (eq > 0 && rec.slice(0, eq) === 'path') path = rec.slice(eq + 1);
    i += len;
  }
  return path;
}

/**
 * readTarGz(buffer) -> { entries: [{ path, data }], skipped: [{ path, reason }], bytes }
 * Only regular files. Directory entries are implied by file paths.
 */
export function readTarGz(gz, { limits = TAR_LIMITS } = {}) {
  if (gz.length > limits.compressedBytes) throw new ArchiveError('repo_too_large', 'The repository archive is larger than the re-theme limit.');
  let tar;
  try {
    tar = gunzipSync(gz, { maxOutputLength: limits.bytes });
  } catch (e) {
    if (e instanceof RangeError || /maxOutputLength|buffer/i.test(e.message)) throw new ArchiveError('repo_too_large', 'The repository is larger than the re-theme limit once unpacked.');
    throw new ArchiveError('bad_archive', 'The repository archive could not be read.');
  }
  const entries = [];
  const skipped = [];
  let off = 0;
  let count = 0;
  let longName = null;
  let paxName = null;
  let bytes = 0;
  while (off + 512 <= tar.length) {
    const h = tar.subarray(off, off + 512);
    if (h.every((b) => b === 0)) break;
    if (++count > limits.entries) throw new ArchiveError('repo_too_large', 'The repository has more files than the re-theme limit.');
    const size = octal(h, 124, 12);
    const type = String.fromCharCode(h[156] || 48);
    const dataStart = off + 512;
    const dataEnd = dataStart + size;
    if (!Number.isFinite(size) || size < 0 || dataEnd > tar.length) throw new ArchiveError('bad_archive', 'The repository archive is damaged.');
    off = dataStart + Math.ceil(size / 512) * 512;

    if (type === 'x') { paxName = paxPath(tar.subarray(dataStart, dataEnd)); continue; }
    if (type === 'g') continue;
    if (type === 'L') { longName = str(tar, dataStart, size); continue; }

    let name = paxName || longName;
    paxName = null; longName = null;
    if (!name) {
      const prefix = str(h, 345, 155);
      name = prefix ? `${prefix}/${str(h, 0, 100)}` : str(h, 0, 100);
    }
    // GitHub wraps everything in "<owner>-<repo>-<sha>/". An absolute name, or
    // one whose top folder is a dot segment, is refused before that is cut.
    const top = name.split('/')[0];
    if (!top || top === '.' || top === '..' || name.startsWith('/')) { skipped.push({ path: name.slice(0, 160), reason: 'unsafe_name' }); continue; }
    const rel = name.replace(/\/+$/, '').split('/').slice(1).join('/');
    if (!rel) continue;
    if (type === '5') continue;
    if (type !== '0' && type !== '\0' && type !== '7') {
      skipped.push({ path: rel.slice(0, 160), reason: type === '2' ? 'symlink' : type === '1' ? 'hardlink' : 'special_file' });
      continue;
    }
    const safe = safeRelPath(rel);
    if (!safe) { skipped.push({ path: rel.slice(0, 160), reason: 'unsafe_name' }); continue; }
    if (size > limits.fileBytes) { skipped.push({ path: safe, reason: 'too_large' }); continue; }
    bytes += size;
    entries.push({ path: safe, data: tar.subarray(dataStart, dataEnd) });
  }
  return { entries, skipped, bytes };
}

/** The text files the planner reads, as a Map. */
export function textFiles(entries, { limits = TAR_LIMITS } = {}) {
  const files = new Map();
  for (const e of entries) {
    if (SKIP_DIR.test(`${e.path}/`) || !isTextPath(e.path) || e.data.length > limits.textBytes) continue;
    if (e.data.includes(0)) continue;
    files.set(e.path, e.data.toString('utf8'));
  }
  return files;
}
