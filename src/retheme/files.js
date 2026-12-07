// Reading and writing a repo's files without trusting its contents.
//
// A repo is someone else's data. Its file names can try to climb out of the
// folder (../, absolute paths, backslashes, NUL), its links can point at the
// host's files, and its files can be huge. Everything that reads or writes a
// repo for a re-theme goes through the checks here:
//
//   safeRelPath   only plain relative paths, no dot segments, no control characters
//   readRepoDir   lstat, never follows a link, caps on file count, file size and total bytes
//   writeChanges  writes only through safe paths whose every parent is a real
//                 directory inside the root (no link can redirect a write)

import { constants } from 'node:fs';
import { lstat, mkdir, open, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';

export const LIMITS = Object.freeze({
  files: 3000,                    // files read for planning
  fileBytes: 256 * 1024,          // one text file
  totalBytes: 24 * 1024 * 1024,   // all text read
  depth: 16,
  pathLength: 240,
});

export const SKIP_DIR = /(^|\/)(node_modules|\.git|\.next|\.nuxt|\.svelte-kit|\.turbo|\.cache|\.vercel|\.output|dist|build|out|coverage|vendor|storybook-static|\.designlang)(\/|$)/;

// Files a re-theme reads. Images, fonts and lockfiles are never needed.
const TEXT_EXT = /\.(css|scss|sass|less|pcss|js|jsx|ts|tsx|mjs|cjs|mts|cts|json|html|htm|vue|svelte|astro)$/i;

/** A clean relative path, or null. */
export function safeRelPath(p) {
  if (typeof p !== 'string') return null;
  if (!p || p.length > LIMITS.pathLength) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\:*?"<>|]/.test(p)) return null;
  if (p.startsWith('/') || p.startsWith('~')) return null;
  const parts = p.split('/');
  if (parts.length > LIMITS.depth + 1) return null;
  for (const part of parts) {
    if (!part || part === '.' || part === '..') return null;
    if (part.length > 120) return null;
  }
  return parts.join('/');
}

export const isTextPath = (p) => TEXT_EXT.test(p) && !/\.min\.(js|css)$/.test(p) && !/(^|\/)(package-lock|pnpm-lock|yarn)\b/.test(p);

/**
 * readRepoDir(root) -> { files: Map<path, text>, skipped: [{ path, reason }], bytes }
 * Text files only, links never followed.
 */
export async function readRepoDir(root, { limits = LIMITS } = {}) {
  const files = new Map();
  const skipped = [];
  let bytes = 0;
  let stop = false;

  async function walk(dir, rel, depth) {
    if (stop) return;
    if (depth > limits.depth) { skipped.push({ path: rel || '.', reason: 'too_deep' }); return; }
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
    entries.sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const e of entries) {
      if (stop) return;
      const path = rel ? `${rel}/${e.name}` : e.name;
      if (!safeRelPath(path)) { skipped.push({ path: path.slice(0, 120), reason: 'unsafe_name' }); continue; }
      if (SKIP_DIR.test(`${path}/`)) continue;
      const full = join(dir, e.name);
      let st;
      try { st = await lstat(full); } catch { continue; }
      if (st.isSymbolicLink()) { skipped.push({ path, reason: 'symlink' }); continue; }
      if (st.isDirectory()) { await walk(full, path, depth + 1); continue; }
      if (!st.isFile()) { skipped.push({ path, reason: 'not_a_file' }); continue; }
      if (!isTextPath(path)) continue;
      if (st.size > limits.fileBytes) { skipped.push({ path, reason: 'too_large' }); continue; }
      if (files.size >= limits.files || bytes + st.size > limits.totalBytes) { skipped.push({ path, reason: 'repo_cap' }); stop = true; return; }
      const text = await readCapped(full, limits.fileBytes);
      if (text == null) { skipped.push({ path, reason: 'unreadable' }); continue; }
      bytes += Buffer.byteLength(text);
      files.set(path, text);
    }
  }
  await walk(root, '', 0);
  return { files, skipped, bytes };
}

async function readCapped(full, max) {
  let fh;
  try {
    // O_NOFOLLOW: a file swapped for a link after the lstat is refused, not followed.
    fh = await open(full, constants.O_RDONLY | (constants.O_NOFOLLOW || 0)).catch(() => null);
    if (!fh) return null;
    const st = await fh.stat();
    if (!st.isFile() || st.size > max) return null;
    const buf = Buffer.alloc(st.size);
    await fh.read(buf, 0, st.size, 0);
    if (buf.includes(0)) return null;          // binary
    return buf.toString('utf8');
  } catch {
    return null;
  } finally {
    await fh?.close().catch(() => {});
  }
}

/**
 * Write [{ path, after }] under root. Refuses any path that is not safe, and
 * any whose parent chain contains a link or leaves the root.
 * Returns { written: [path], refused: [{ path, reason }] }.
 */
export async function writeChanges(root, changes) {
  const realRoot = await realpath(root);
  const written = [];
  const refused = [];
  for (const c of changes) {
    const rel = safeRelPath(c.path);
    if (!rel) { refused.push({ path: String(c.path).slice(0, 120), reason: 'unsafe_name' }); continue; }
    const parts = rel.split('/');
    let dir = realRoot;
    let ok = true;
    for (const part of parts.slice(0, -1)) {
      dir = join(dir, part);
      let st = null;
      try { st = await lstat(dir); } catch { /* missing: create it */ }
      if (st && !st.isDirectory()) { ok = false; break; }
      if (!st) await mkdir(dir);
    }
    if (!ok) { refused.push({ path: rel, reason: 'parent_not_dir' }); continue; }
    const target = join(dir, parts[parts.length - 1]);
    let st = null;
    try { st = await lstat(target); } catch { /* new file */ }
    if (st && !st.isFile()) { refused.push({ path: rel, reason: st.isSymbolicLink() ? 'symlink' : 'not_a_file' }); continue; }
    const real = await realpath(dir);
    if (real !== realRoot && !real.startsWith(realRoot + sep)) { refused.push({ path: rel, reason: 'outside_root' }); continue; }
    await writeFile(target, c.after, c.encoding === 'base64' ? { encoding: 'base64' } : 'utf8');
    written.push(rel);
  }
  return { written, refused };
}

export { readFile };
