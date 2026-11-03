// The worker's real dependencies: Supabase (service role), the extraction
// engine, the disk, robots.txt and email. check.mjs and daily.mjs only see
// the shape of this object, so tests swap it for fakes.

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { adminClient } from '../lib/account.js';
import { publishConfirmedChange } from '../lib/changelog/publish.js';
import { assertPublicCompat } from '../lib/monitors-api.js';
import { createRequestGuard } from '../lib/net-guard.js';
import { getLocalBrowserOptions } from '../lib/browser.js';
import { sendEmail as resend, renderFailingEmail, renderQuotaEmail, renderPlanEndedEmail, renderPausedEmail } from '../lib/email.js';
import { botUserAgent, ROBOTS_MAX_BYTES } from '../lib/monitor-logic.js';
import { sweep } from './daily.mjs';
import { createCompeteDeps } from './compete-deps.mjs';

const EXTRACT_TIMEOUT_MS = 90_000;
const ROBOTS_TIMEOUT_MS = 8_000;

async function engineVersion() {
  try {
    return JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')).version;
  } catch {
    return '0';
  }
}

function must({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

export async function createDeps(env = process.env) {
  const db = adminClient();
  const version = await engineVersion();
  const ua = botUserAgent(version);
  const dataDir = env.DATA_DIR || null;
  const siteUrl = (env.SITE_URL || 'https://designlang.app').replace(/\/$/, '');
  const log = (...a) => console.log(new Date().toISOString(), '[worker]', ...a);
  const today = (now = new Date()) => now.toISOString().slice(0, 10);

  const getState = async (key) => (await db.from('worker_state').select('value').eq('key', key).maybeSingle()).data?.value || null;
  const setState = async (key, value) =>
    must(await db.from('worker_state').upsert({ key, value, updated_at: new Date().toISOString() }), 'worker_state');

  const countEmail = async (now = new Date()) => {
    const cur = await getState('email_count');
    const d = today(now);
    await setState('email_count', { date: d, n: (cur?.date === d ? cur.n : 0) + 1 });
  };
  const emailsSentToday = async (now = new Date()) => {
    const cur = await getState('email_count');
    return cur?.date === today(now) ? cur.n : 0;
  };

  const sendEmail = (msg) => resend(msg, { env, log });

  const userEmail = async (userId) =>
    (await db.from('profiles').select('email').eq('id', userId).maybeSingle()).data?.email || null;

  // The network guard's DNS-resolving entry check.
  const assertPublicUrl = assertPublicCompat;

  async function fetchRobots(pageUrl) {
    let url = new URL('/robots.txt', pageUrl).toString();
    for (let hop = 0; hop < 3; hop++) {
      const ok = await assertPublicUrl(url);
      if (!ok.ok) return null;
      const res = await fetch(url, {
        redirect: 'manual', headers: { 'user-agent': ua }, signal: AbortSignal.timeout(ROBOTS_TIMEOUT_MS),
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        url = new URL(res.headers.get('location'), url).toString();
        continue;
      }
      if (!res.ok) return null; // no robots.txt, or the site is erroring: the extraction will tell
      return readCapped(res, ROBOTS_MAX_BYTES);
    }
    return null;
  }

  async function extract(url) {
    const { extractDesignLanguage } = await import('../../src/index.js');
    const browser = await getLocalBrowserOptions();
    const run = extractDesignLanguage(url, {
      ...browser,
      userAgent: ua,
      requestGuard: createRequestGuard({ cacheMs: 60_000 }),
      viewportScreenshot: true,
    });
    run.catch(() => {}); // a late failure after the timeout must not crash the process
    let timer;
    const design = await Promise.race([
      run,
      new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('extraction timed out after 90s')), EXTRACT_TIMEOUT_MS); }),
    ]).finally(() => clearTimeout(timer));
    let shot = design?.meta?.viewportShot || null;
    if (design?.meta) delete design.meta.viewportShot;
    if (shot && !Buffer.isBuffer(shot)) shot = typeof shot === 'string' ? Buffer.from(shot, 'base64') : Buffer.from(shot);
    return { design, shot };
  }

  const { toSnapshot, diffSnapshots } = await import('../../src/snapshot/index.js');

  const deps = {
    log,
    dataDir,
    now: () => Date.now(),
    siteUrl,
    apiBase: (env.API_PUBLIC_URL || 'https://api.designlang.app').replace(/\/$/, ''),
    hmacSecret: env.WORKER_HMAC_SECRET || '',
    ownerEmail: env.ALERTS_OWNER_EMAIL || '',
    assertPublicUrl,
    fetchRobots,
    extract,
    toSnapshot,
    diffSnapshots,
    sendEmail,

    async claimDue(limit) {
      return must(await db.rpc('claim_due_monitors', { p_limit: limit }), 'claim_due_monitors') || [];
    },
    async claimCredits(userId, url) {
      const { data, error } = await db.rpc('claim_credits', {
        p_user: userId, p_tool: 'extract', p_url: String(url).slice(0, 2048), p_units: 1, p_source: 'monitor',
      });
      if (error) return { billed: 'error', error: error.message };
      return data;
    },
    async releaseCredits(runId) {
      must(await db.rpc('release_credits', { p_run_id: runId }), 'release_credits');
    },
    async loadSnapshot(id) {
      return (await db.from('snapshots').select('id, data, content_hash').eq('id', id).maybeSingle()).data || null;
    },
    async recentChecks(monitorId) {
      return must(await db.from('monitor_checks').select('change_keys').eq('monitor_id', monitorId)
        .order('checked_at', { ascending: false }).limit(6), 'recent checks') || [];
    },
    async saveSnapshot({ user, project, url, data, hash, run }) {
      return must(await db.rpc('save_snapshot', {
        p_user: user, p_project: project, p_url: url, p_source: 'monitor', p_engine: version,
        p_data: data, p_hash: hash, p_run: run,
      }), 'save_snapshot');
    },
    async writeShot(snapshotId, buf) {
      if (!dataDir) return;
      const dir = join(dataDir, 'vault', snapshotId);
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'shot.webp'), buf);
      must(await db.from('snapshots').update({ has_screenshot: true }).eq('id', snapshotId), 'has_screenshot');
    },
    async insertCheck(row) {
      must(await db.from('monitor_checks').insert(row), 'insert check');
    },
    // Never throws; does nothing when the project has no published log.
    publishChange(change) {
      return publishConfirmedChange(db, change);
    },
    async insertAlert(row) {
      must(await db.from('alerts').insert(row), 'insert alert');
    },
    async updateMonitor(id, patch) {
      must(await db.from('monitors').update(patch).eq('id', id), 'update monitor');
    },
    async pauseUserMonitors(userId, status) {
      const rows = must(await db.from('monitors').update({ status, pending: null }).eq('user_id', userId)
        .in('status', ['active', 'failing']).select('id'), 'pause monitors');
      return rows?.length || 0;
    },

    // Email about one monitor. A monitor with emails switched off stays quiet.
    async notify(kind, { monitor, error, count, reason }) {
      if (monitor.notify_email === false) return;
      const to = await userEmail(monitor.user_id);
      if (!to) return;
      const msg = kind === 'failing' ? renderFailingEmail({ monitor, error, siteUrl })
        : kind === 'quota' ? renderQuotaEmail({ count, siteUrl })
        : kind === 'plan_ended' ? renderPlanEndedEmail({ count, siteUrl })
        : renderPausedEmail({ monitor, reason, siteUrl });
      const res = await sendEmail({ to, ...msg });
      if (res.sent || res.logged) await countEmail();
      else log('email not sent', kind, res.error);
    },

    // daily.mjs
    getState,
    setState,
    countEmail,
    emailsSentToday,
    async waitingAlerts() {
      return must(await db.from('alerts').select('*').is('emailed_at', null).order('id').limit(1000), 'alerts') || [];
    },
    async monitorsById(ids) {
      const rows = must(await db.from('monitors').select('id, url, notify_email').in('id', ids), 'monitors') || [];
      return new Map(rows.map((r) => [r.id, r]));
    },
    async emailsByUser(ids) {
      const rows = must(await db.from('profiles').select('id, email').in('id', ids), 'profiles') || [];
      return new Map(rows.filter((r) => r.email).map((r) => [r.id, r.email]));
    },
    async markEmailed(ids, now = new Date()) {
      if (ids.length) must(await db.from('alerts').update({ emailed_at: now.toISOString() }).in('id', ids), 'mark emailed');
    },
    async quotaMonitors() {
      return must(await db.from('monitors').select('id, user_id').eq('status', 'quota'), 'quota monitors') || [];
    },
    async resumeMonitor(userId, id) {
      const { error } = await db.rpc('update_monitor', { p_user: userId, p_id: id, p_status: 'active' });
      return !error;
    },
    async dbSizeBytes() {
      return Number(must(await db.rpc('db_size_bytes'), 'db_size_bytes'));
    },
    async pruneChecks() {
      return must(await db.rpc('prune_monitor_checks'), 'prune_monitor_checks');
    },
    sweep: () => sweep({
      dataDir, log,
      db: {
        async existingSnapshotIds(ids) {
          return (must(await db.from('snapshots').select('id').in('id', ids), 'snapshots') || []).map((r) => r.id);
        },
        async expiredScreenshotIds() {
          return must(await db.rpc('expired_screenshot_ids', { p_limit: 500 }), 'expired_screenshot_ids') || [];
        },
        async markNoScreenshot(ids) {
          must(await db.from('snapshots').update({ has_screenshot: false }).in('id', ids), 'has_screenshot');
        },
      },
    }),
  };
  Object.assign(deps, createCompeteDeps(db));
  return deps;
}

// Read at most `max` bytes of a response body, as text.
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
