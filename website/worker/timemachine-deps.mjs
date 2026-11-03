// Real dependencies for a Time Machine job: Supabase (service role), the
// extraction engine behind the request guard, archive.org with a rate limit,
// and the disk. timemachine.mjs only sees the shape of this object.

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { adminClient } from '../lib/account.js';
import { assertPublicUrl, createRequestGuard, getHostedGuard, hostedGuardEnabled } from '../lib/net-guard.js';
import { getLocalBrowserOptions } from '../lib/browser.js';
import { contentHash } from '../lib/vault/core.js';
import { removeSnapshotFiles } from '../lib/vault/files.js';
import { createLimiter, politeFetch, TIMEMACHINE_UA, WAYBACK_IGNORE } from '../lib/timemachine/wayback.js';
import { logoFingerprint, makeThumb, removeThumbs, writeThumb } from '../lib/timemachine/images.js';

const EXTRACT_TIMEOUT_MS = 90_000;
const HEAVY = /\.(?:mp4|webm|mov|m4v|ogv|mp3|wav|ogg|swf|zip|gz|pdf|iso|dmg)(?:$|[?#])/i;

function must({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

async function readCapped(res, max) {
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  while (total < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  reader.cancel().catch(() => {});
  return Buffer.concat(chunks).subarray(0, max).toString('utf8');
}

// The request guard the engine gets: the network guard first, then archive.org
// pacing (a token bucket shared by every request of the job) and no media.
//
// Images past the first few are dropped. An archived stripe.com makes ~150
// requests; paced at 4 a second, the images queued ahead of the stylesheets
// and DOMContentLoaded missed the 30 s navigation timeout on 3 of 8 captures.
// Tokens come from CSS and the DOM; only the images in the first screen (the
// logo fingerprint, the thumbnail) matter, and those load first.
export const ARCHIVE_MAX_IMAGES = 24;

export function politeGuard(base, limiter, { maxImages = ARCHIVE_MAX_IMAGES } = {}) {
  let images = 0;
  return async (url, { resourceType } = {}) => {
    if (HEAVY.test(String(url))) return false;
    if (resourceType === 'image' || resourceType === 'media') {
      if (resourceType === 'media' || ++images > maxImages) return false;
    }
    if (!(await base(url))) return false;
    try {
      if (/(^|\.)archive\.org$/i.test(new URL(url).hostname)) await limiter.take();
    } catch { /* unparsable: the base guard already said yes to something odd; let it go */ }
    return true;
  };
}

export async function createTimemachineDeps(env = process.env) {
  const db = adminClient();
  let version = '0';
  try { version = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')).version; } catch { /* keep 0 */ }
  const ua = TIMEMACHINE_UA(version);
  const dataDir = env.DATA_DIR || null;
  const log = (...a) => console.log(new Date().toISOString(), '[timemachine]', ...a);
  const { toSnapshot } = await import('../../src/snapshot/index.js');
  // One slow lane for everything the job asks of archive.org.
  const limiter = createLimiter({
    perSecond: Number(env.TIMEMACHINE_RPS) || 4,
    burst: Number(env.TIMEMACHINE_BURST) || 8,
  });
  const lease = () => new Date(Date.now() + 15 * 60_000).toISOString();

  return {
    log,
    sleep: (ms) => sleep(ms),
    assertPublicUrl,
    toSnapshot,
    logoFingerprint,

    async claim() {
      const rows = must(await db.rpc('claim_timemachine_job'), 'claim_timemachine_job');
      return Array.isArray(rows) ? rows[0] || null : rows || null;
    },

    async preflight(url) {
      const res = await politeFetch(url, { limiter, userAgent: ua, log });
      const head = res.ok ? await readCapped(res, 6000) : '';
      if (!res.ok) await res.body?.cancel?.().catch(() => {});
      return { status: res.status, finalUrl: res.url, head };
    },

    async extract(url) {
      const { extractDesignLanguage } = await import('../../src/index.js');
      const browser = await getLocalBrowserOptions();
      const hosted = hostedGuardEnabled(env) ? await getHostedGuard() : null;
      const base = hosted?.requestGuard || createRequestGuard({ cacheMs: 60_000 });
      const run = extractDesignLanguage(url, {
        ...browser,
        userAgent: ua,
        requestGuard: politeGuard(base, limiter),
        ...(hosted && { egressProxy: hosted.egressProxy }),
        ignore: WAYBACK_IGNORE,
        viewportScreenshot: true,
        // The archive is slow and paced; the 90 s job timeout still bounds the run.
        navTimeout: 60_000,
      });
      run.catch(() => {});
      let timer;
      const design = await Promise.race([
        run,
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('the capture took longer than 90 seconds')), EXTRACT_TIMEOUT_MS); }),
      ]).finally(() => clearTimeout(timer));
      let shot = design?.meta?.viewportShot || null;
      if (design?.meta) delete design.meta.viewportShot;
      if (shot && !Buffer.isBuffer(shot)) shot = typeof shot === 'string' ? Buffer.from(shot, 'base64') : Buffer.from(shot);
      return { design, shot };
    },

    async loadSnapshot(id) {
      return (await db.from('snapshots').select('data').eq('id', id).maybeSingle()).data?.data || null;
    },

    async saveSnapshot({ job, snapshot, label }) {
      const id = must(await db.rpc('save_snapshot', {
        p_user: job.user_id, p_project: job.project_id, p_url: snapshot.url || job.url, p_source: 'archive',
        p_engine: String(snapshot.engine || version), p_data: snapshot, p_hash: contentHash(snapshot), p_run: job.run_id,
      }), 'save_snapshot');
      must(await db.from('snapshots').update({ label }).eq('id', id), 'label');
      return id;
    },

    // Full shot beside the snapshot (the compare view reads it), thumb under the job.
    async writeImages(job, snapshotId, ts, shot) {
      if (!dataDir) return false;
      const dir = join(dataDir, 'vault', snapshotId);
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'shot.webp'), shot);
      must(await db.from('snapshots').update({ has_screenshot: true }).eq('id', snapshotId), 'has_screenshot');
      const thumb = await makeThumb(shot);
      if (thumb) await writeThumb(dataDir, job.id, ts, thumb);
      return true;
    },

    async progress(job, entries) {
      must(await db.from('timemachine_jobs').update({
        timeline: entries,
        done_count: entries.filter((e) => e.status === 'ok').length,
        failed_count: entries.filter((e) => e.status !== 'ok').length,
        lease_until: lease(),
      }).eq('id', job.id), 'progress');
    },

    async refund(runId, units) {
      must(await db.rpc('refund_credits', { p_run_id: runId, p_units: units }), 'refund_credits');
    },

    // Pinned, so the Vault's "oldest unpinned goes first" rule never eats a history.
    async pinSnapshots(ids) {
      if (ids.length) must(await db.from('snapshots').update({ pinned: true }).in('id', ids), 'pin');
    },

    // A new history of the same page replaces the old one.
    async replaceOlder(job) {
      const olds = must(await db.from('timemachine_jobs').select('id, timeline')
        .eq('project_id', job.project_id).neq('id', job.id).in('status', ['done', 'failed']), 'older jobs') || [];
      for (const old of olds) {
        const ids = (old.timeline || []).map((e) => e.snapshot_id).filter(Boolean);
        if (ids.length) {
          must(await db.from('snapshots').delete().in('id', ids), 'delete old snapshots');
          for (const id of ids) await removeSnapshotFiles(id).catch(() => {});
        }
        await removeThumbs(dataDir, old.id).catch(() => {});
        must(await db.from('timemachine_jobs').delete().eq('id', old.id), 'delete old job');
      }
    },

    async complete(job, patch) {
      must(await db.from('timemachine_jobs').update({
        ...patch, lease_until: null, finished_at: new Date().toISOString(),
      }).eq('id', job.id), 'complete');
    },
  };
}
