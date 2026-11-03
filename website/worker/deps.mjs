// The worker's real dependencies: Supabase (service role), the extraction
// engine, the disk, robots.txt and email. check.mjs and daily.mjs only see
// the shape of this object, so tests swap it for fakes.

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { adminClient } from '../lib/account.js';
import { publishConfirmedChange } from '../lib/changelog/publish.js';
import { docsExtras } from '../lib/dssite/extras.js';
import { refreshProjectSites } from '../lib/dssite/service.js';
import { assertPublicCompat } from '../lib/monitors-api.js';
import { createRequestGuard } from '../lib/net-guard.js';
import { getLocalBrowserOptions } from '../lib/browser.js';
import { sendEmail as resend, renderFailingEmail, renderQuotaEmail, renderPlanEndedEmail, renderPausedEmail } from '../lib/email.js';
import { botUserAgent, ROBOTS_MAX_BYTES } from '../lib/monitor-logic.js';
import { sweep } from './daily.mjs';
import { decryptSecret, integrationsConfigured } from '../lib/integrations/crypto.js';
import { sendSlack } from '../lib/integrations/slack.js';
import { recordSiteDrift } from '../lib/guard/site.js';
import { BRAND_COLUMNS } from '../lib/guard/store.js';
import { createCompeteDeps } from './compete-deps.mjs';
import { deliverAccountEmail } from '../lib/lifecycle-email.js';
import { enrichStack } from '../lib/stack-xray/probe.js';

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
    await enrichStack(design, url);   // same stack probes as a manual re-run, so versions do not flap between the two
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
    userAgent: ua,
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
    async claimCredits(monitor) {
      const { data, error } = await db.rpc('claim_credits', {
        p_user: monitor.user_id, p_tool: 'extract', p_url: String(monitor.url).slice(0, 2048), p_units: 1, p_source: 'monitor', p_monitor: monitor.id,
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
    // Never throws; does nothing when the project has no docs site.
    refreshDocs({ design, ...change }) {
      return refreshProjectSites(db, { ...change, extras: docsExtras(design) });
    },
    async insertAlert(row) {
      must(await db.from('alerts').insert(row), 'insert alert');
    },
    async updateMonitor(id, patch) {
      must(await db.from('monitors').update(patch).eq('id', id), 'update monitor');
    },
    async pauseWorkspaceMonitors(workspaceId, status) {
      const rows = must(await db.from('monitors').update({ status, pending: null }).eq('workspace_id', workspaceId)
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

    // Brand Guard drift for a stored monitor snapshot (lib/guard/site.js). Never throws.
    guardDrift({ monitor, snapshotId, snapshot }) {
      return recordSiteDrift({
        monitor, snapshotId, snapshot,
        deps: {
          siteUrl, log, now: () => Date.now(), userEmail,
          sendEmail: async (msg) => { const r = await sendEmail(msg); if (r.sent || r.logged) await countEmail(); return r; },
          notifySlack: (userId, kind, message) => deps.notifySlack(userId, kind, message),
          guardBrandForProject: async (projectId) => must(await db.from('guard_brands').select(BRAND_COLUMNS).eq('project_id', projectId).limit(1), 'guard_brands')?.[0] || null,
          recordSiteScore: async (row) => must(await db.from('guard_site_scores').insert(row), 'guard_site_scores'),
          updateGuardBrand: async (ws, patch) => must(await db.from('guard_brands').update(patch).eq('workspace_id', ws), 'guard_brands'),
        },
      });
    },

    // Slack (lib/integrations). Never throws. kind: 'alert' | 'weekly'.
    async notifySlack(userId, kind, message) {
      try {
        if (!userId || !integrationsConfigured(env)) return { ok: false, skipped: true };
        const row = (await db.from('integrations').select('*').eq('user_id', userId).eq('kind', 'slack').maybeSingle()).data;
        if (!row || row.status === 'revoked') return { ok: false, skipped: true };
        if (kind === 'alert' ? !row.alerts : !row.weekly_report) return { ok: false, skipped: true };
        const res = await sendSlack(decryptSecret(row.secret_enc, env.INTEGRATIONS_SECRET), message);
        const failures = res.ok ? 0 : row.consecutive_failures + 1;
        await db.from('integrations').update({
          status: res.revoked ? 'revoked' : res.ok ? 'ok' : failures >= 3 ? 'failing' : row.status,
          consecutive_failures: failures,
          last_ok_at: res.ok ? new Date().toISOString() : row.last_ok_at,
          last_error: res.ok ? null : String(res.error || '').slice(0, 300),
          updated_at: new Date().toISOString(),
        }).eq('user_id', userId).eq('kind', 'slack');
        if (!res.ok) log('slack not sent', kind, userId, res.error);
        return { ok: res.ok };
      } catch (err) {
        log('slack failed', kind, err.message);
        return { ok: false };
      }
    },
    // weekly.mjs: users with monitors, whether they get the email, and whether Slack is on.
    async weeklyUsers() {
      const monitors = must(await db.from('monitors').select('user_id, notify_email'), 'monitors') || [];
      const byUser = new Map();
      for (const m of monitors) if (m.user_id) byUser.set(m.user_id, byUser.get(m.user_id) || m.notify_email !== false);
      if (!byUser.size) return [];
      const ids = [...byUser.keys()];
      const emails = new Map((must(await db.from('profiles').select('id, email').in('id', ids), 'profiles') || []).map((r) => [r.id, r.email]));
      const slack = new Set((must(await db.from('integrations').select('user_id').eq('kind', 'slack').eq('weekly_report', true)
        .neq('status', 'revoked').in('user_id', ids), 'integrations') || []).map((r) => r.user_id));
      return ids
        .map((id) => ({ userId: id, email: byUser.get(id) ? emails.get(id) || null : null, slack: slack.has(id) }))
        .filter((u) => u.email || u.slack);
    },
    async weeklyData(userId, since) {
      return must(await db.rpc('weekly_report_data', { p_user: userId, p_since: since.toISOString() }), 'weekly_report_data') || [];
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
      const { error } = await db.rpc('update_monitor', { p_user: null, p_id: id, p_status: 'active' });
      return !error;
    },
    // credits.mjs: Pro accounts' credit use this month, last month's usage, and the sender.
    async creditRows() {
      return must(await db.from('credit_status').select('user_id, credits_used, credits_limit, resets_at').eq('monthly', true), 'credit_status') || [];
    },
    async monthlyUsage(from, to) {
      return must(await db.rpc('monthly_usage', { p_from: from, p_to: to }), 'monthly_usage') || [];
    },
    sendAccountEmail: ({ userId, kind, period, render }) =>
      deliverAccountEmail({ db, userId, kind, period, render, env, send: resend, apiBase: env.API_PUBLIC_URL || 'https://api.designlang.app', log }),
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
