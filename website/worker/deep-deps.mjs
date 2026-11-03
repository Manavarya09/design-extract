// The real dependencies of a Deep Crawl job: Supabase (service role), a guarded
// HTML fetcher, the extraction engine behind the network guard, and the disk.
// deep.mjs only sees the shape of this object, so tests swap it for fakes.

import { readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { adminClient } from '../lib/account.js';
import { fetchSitemapUrls } from '../../src/discovery.js';
import { createRequestGuard, getHostedGuard, hostedGuardEnabled } from '../lib/net-guard.js';
import { getLocalBrowserOptions } from '../lib/browser.js';
import { botUserAgent, snapshotHash } from '../lib/monitor-logic.js';
import { DEEP_CAPS } from '../lib/deep/limits.js';

function engineVersion() {
  try { return JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version; } catch { return 'unknown'; }
}

function must({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

async function readCapped(res, max) {
  if (!res.body) return '';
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
  return Buffer.concat(chunks).subarray(0, max);
}

/** `base` is the object createDeps() returned (log, dataDir, assertPublicUrl, fetchRobots). */
export function createDeepDeps(base, env = process.env) {
  const db = adminClient();
  const version = engineVersion();
  const ua = botUserAgent(version);
  const { log, dataDir } = base;
  let requests = 0;
  const guard = createRequestGuard({ cacheMs: 60_000 });
  const countingGuard = async (url) => { requests++; return guard(url); };

  // One page as HTML: public hosts only, same origin across redirects, bytes and time capped.
  async function fetchHtml(pageUrl) {
    const origin = new URL(pageUrl).origin;
    let url = pageUrl;
    for (let hop = 0; hop < 4; hop++) {
      const ok = await base.assertPublicUrl(url);
      if (!ok.ok || new URL(url).origin !== origin) return null;
      const res = await fetch(url, {
        redirect: 'manual', headers: { 'user-agent': ua, accept: 'text/html' }, signal: AbortSignal.timeout(DEEP_CAPS.probeMs),
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        url = new URL(res.headers.get('location'), url).toString();
        continue;
      }
      if (!res.ok || !/html/i.test(res.headers.get('content-type') || '')) return null;
      const buf = await readCapped(res, DEEP_CAPS.probeBytes);
      return { html: buf.toString('utf8'), bytes: buf.length };
    }
    return null;
  }

  async function extract(pageUrl) {
    const { extractDesignLanguage } = await import('../../src/index.js');
    const browser = await getLocalBrowserOptions();
    const hosted = hostedGuardEnabled(env) ? await getHostedGuard() : null;
    const requestGuard = hosted ? async (u) => { requests++; return hosted.requestGuard(u); } : countingGuard;
    const design = await extractDesignLanguage(pageUrl, {
      ...browser,
      userAgent: ua,
      requestGuard,
      ...(hosted && { egressProxy: hosted.egressProxy }),
      viewportScreenshot: true,
      navTimeout: 45_000,
      depth: 0, dark: false, screenshots: false, responsive: false, interactions: false, deepInteract: false,
      states: false, _skipMultipage: true,
    });
    if (new URL(design.meta.url).origin !== new URL(pageUrl).origin) throw new Error('redirected to another site');
    let shot = design.meta.viewportShot || null;
    if (shot && !Buffer.isBuffer(shot)) shot = typeof shot === 'string' ? Buffer.from(shot, 'base64') : Buffer.from(shot);
    return { design, shot };
  }

  const releaseRun = async (job) => {
    if (job.run_id == null) return;
    const { error } = await db.rpc('release_credits', { p_run_id: job.run_id });
    if (error) log('release_credits failed', error.message);
  };

  return {
    log,
    now: () => Date.now(),
    engine: `designlang-deep@${version}`,
    assertPublicUrl: base.assertPublicUrl,
    fetchRobots: base.fetchRobots,
    fetchHtml,
    fetchSitemapUrls: (home) => fetchSitemapUrls(home, { requestGuard: async (u) => (await base.assertPublicUrl(u)).ok }),
    extract,
    requestCount: () => requests,
    resetRequests: () => { requests = 0; },

    async claim() {
      const rows = must(await db.rpc('claim_deep_job', { p_lease_minutes: 45 }), 'claim_deep_job');
      return Array.isArray(rows) ? rows[0] || null : rows || null;
    },
    // Jobs whose worker died twice: failed, credits handed back.
    async sweepStale() {
      const rows = must(await db.rpc('fail_stale_deep_jobs'), 'fail_stale_deep_jobs') || [];
      for (const r of rows) await releaseRun({ run_id: r.run_id });
      return rows.length;
    },
    async touch(job, progress) {
      const { data, error } = await db.rpc('touch_deep_job', { p_id: job.id, p_progress: progress, p_lease_minutes: 45 });
      if (error) throw new Error(error.message);
      return data === true;
    },
    async fail(job, message) {
      await releaseRun(job);
      must(await db.from('deep_jobs').update({ status: 'failed', error: message, run_id: null, finished_at: new Date().toISOString() })
        .eq('id', job.id), 'fail deep job');
    },
    async cancel(job, { units }) {
      if (job.run_id != null) must(await db.rpc('shrink_run_units', { p_run_id: job.run_id, p_units: units }), 'shrink_run_units');
      must(await db.from('deep_jobs').update({ status: 'cancelled', finished_at: new Date().toISOString() }).eq('id', job.id), 'cancel deep job');
    },
    async complete(job, { report, snapshot, shotBuffers, shots, units }) {
      const hash = snapshotHash(snapshot);
      const { data: id, error } = await db.rpc('save_snapshot', {
        p_user: job.user_id, p_project: job.project_id, p_url: job.url, p_source: 'deep',
        p_engine: snapshot.engine || 'designlang-deep', p_data: snapshot, p_hash: hash, p_run: job.run_id ?? null,
      });
      if (error) throw new Error(`The snapshot could not be saved (${error.message}).`);

      if (dataDir && shotBuffers?.size) {
        try {
          const dir = join(dataDir, 'vault', id);
          await mkdir(dir, { recursive: true });
          for (const [url, buf] of shotBuffers) await writeFile(join(dir, `deep-${shots[url]}.webp`), buf);
        } catch (err) { log('deep screenshots not saved', err.message); }
      }
      if (job.run_id != null) must(await db.rpc('shrink_run_units', { p_run_id: job.run_id, p_units: units }), 'shrink_run_units');
      must(await db.from('deep_jobs').update({
        status: 'done', report, snapshot_id: id, finished_at: new Date().toISOString(),
        progress: { phase: 'done', pages: report.pages, units },
      }).eq('id', job.id), 'finish deep job');
    },
  };
}
