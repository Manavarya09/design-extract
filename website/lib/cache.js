// Cache for extraction payloads (disk on the server, Blob on Vercel; see store.js).
//
// TTL: 24h, enforced on read by checking `generatedAt` in the stored payload.
// Key: normalized URL → SHA-256 hex.
// Gracefully no-ops when there is no store (local dev).

import { createHash } from 'node:crypto';
import { hasStore, readJson, writeJson, listKeys, touchKey } from './store.js';

const TTL_MS = 24 * 60 * 60 * 1000;
// A viewport screenshot larger than this is not cached (it is a WebP, usually ~100 KB).
const MAX_SHOT_BYTES = 1_500_000;
let warnedMissingToken = false;

export function cacheKey(url) {
  const normalized = String(url).trim().toLowerCase();
  return createHash('sha256').update(normalized).digest('hex');
}

function hasBlob() {
  if (!hasStore()) {
    if (!warnedMissingToken) {
      console.log('[cache] no DATA_DIR or BLOB_READ_WRITE_TOKEN — skipping cache');
      warnedMissingToken = true;
    }
    return false;
  }
  return true;
}

function blobPath(key) {
  return `extract-cache/${key}.json`;
}

export async function getCached(key) {
  if (!hasBlob()) return null;
  try {
    const payload = await readJson(blobPath(key));
    if (!payload) return null;

    const generatedAt = typeof payload?.generatedAt === 'number' ? payload.generatedAt : 0;
    if (Date.now() - generatedAt > TTL_MS) return null;
    if (!payload?.design) return null;
    touchKey(blobPath(key));
    const design = payload.design;
    // The viewport screenshot is kept beside the design (base64) and put back
    // where the engine leaves it: a non-enumerable design.meta.viewportShot.
    if (typeof payload.shot === 'string' && design.meta && !design.meta.viewportShot) {
      Object.defineProperty(design.meta, 'viewportShot', { value: Buffer.from(payload.shot, 'base64'), enumerable: false, writable: true, configurable: true });
    }
    return { design };
  } catch (err) {
    console.error('[cache] read failed', err?.message);
    return null;
  }
}

export async function putCached(key, { design }) {
  if (!hasBlob()) return;
  try {
    const payload = {
      generatedAt: Date.now(),
      expiresAt: Date.now() + TTL_MS,
      design,
      ...(Buffer.isBuffer(design?.meta?.viewportShot) && design.meta.viewportShot.length < MAX_SHOT_BYTES && { shot: design.meta.viewportShot.toString('base64') }),
    };
    await writeJson(blobPath(key), payload);
  } catch (err) {
    console.error('[cache] write failed', err?.message);
  }
}

// ─── Public permalink helpers — used by /x/[hash] and /gallery ───
//
// Permalinks are forever (well, 24h while the Blob entry exists). The page
// re-derives files from the cached `design` object on each request — same
// pipeline the streaming /api/extract uses on a cache hit.

export async function getCachedByHash(hash) {
  if (!/^[a-f0-9]{64}$/.test(hash)) return null;
  const cached = await getCached(hash);
  return cached;
}

export async function listRecent(limit = 24) {
  if (!hasBlob()) return [];
  try {
    // Pull more than we need so we can drop expired ones.
    const keys = await listKeys('extract-cache/', limit * 2);
    const entries = await Promise.all(
      keys.map(async ({ key }) => {
          try {
            const m = key.match(/^extract-cache\/([a-f0-9]{64})\.json$/);
            if (!m) return null;
            const payload = await readJson(key);
            if (!payload) return null;
            const generatedAt = typeof payload?.generatedAt === 'number' ? payload.generatedAt : 0;
            if (Date.now() - generatedAt > TTL_MS) return null;
            const design = payload?.design;
            if (!design) return null;
            return {
              hash: m[1],
              url: design.meta?.url || '',
              title: design.meta?.title || '',
              generatedAt,
              colors: design.colors?.all?.length ?? 0,
              primary: design.colors?.primary?.hex || null,
              secondary: design.colors?.secondary?.hex || null,
              accent: design.colors?.accent?.hex || null,
              foreground: design.colors?.text?.[0] || null,
              background: design.colors?.backgrounds?.[0] || null,
              fontFamily: design.typography?.families?.[0]?.name || null,
              intent: design.pageIntent?.type || null,
              material: design.materialLanguage?.label || null,
              library: design.componentLibrary?.library || null,
              score: design.score?.overall ?? null,
              grade: design.score?.grade ?? null,
            };
          } catch { return null; }
        })
    );
    return entries.filter(Boolean).slice(0, limit);
  } catch (err) {
    console.error('[cache] listRecent failed', err?.message);
    return [];
  }
}
