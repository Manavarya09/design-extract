// The worker's once-a-day jobs and its monthly quota resume. They run from
// the main loop (no cron), gated by dates kept in the worker_state table.
// Everything is injected through `deps`; deps.mjs has the real ones.

import { readdir, readFile, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { planDigest, unsubscribeHeaders, sendBudget, dailyJobDue } from '../lib/alerts.js';
import { renderDigestEmail, renderOwnerNotice } from '../lib/email.js';
import { runWeekly } from './weekly.mjs';
import { sendCreditAlerts, sendUsageSummaries } from './credits.mjs';
import { sendCompeteDigests } from './compete.mjs';
import { runIntelBriefs } from './intel-brief.mjs';
import { sweepDeep } from '../lib/vault/deep-files.js';
import { sweepRobustness } from '../lib/vault/robustness-files.js';
import { sweepPacks } from '../lib/assets/store.js';

export const DB_WARN_BYTES = 350 * 1024 * 1024;
const HOUR = 3600 * 1000;

// ---- digest -------------------------------------------------------------

// One email per user with all of their waiting alerts, within the day's
// send budget. Alerts that are not sent stay waiting for tomorrow.
export async function sendDigest(deps, { now = new Date() } = {}) {
  const alerts = await deps.waitingAlerts();
  if (!alerts.length) return { sent: 0, skipped: 0, deferred: 0 };

  const monitors = await deps.monitorsById([...new Set(alerts.map((a) => a.monitor_id))]);
  const emails = await deps.emailsByUser([...new Set(alerts.map((a) => a.user_id))]);
  const { sends, skip } = planDigest({
    alerts, monitors, emails, siteUrl: deps.siteUrl, apiBase: deps.apiBase, secret: deps.hmacSecret,
  });
  if (skip.length) await deps.markEmailed(skip, now);

  let budget = sendBudget(await deps.emailsSentToday(now));
  let sent = 0;
  let deferred = 0;
  for (const s of sends) {
    if (budget <= 0) { deferred += s.alertIds.length; continue; }
    const msg = renderDigestEmail({ items: s.items, siteUrl: deps.siteUrl });
    const res = await deps.sendEmail({ to: s.to, ...msg, headers: unsubscribeHeaders(s.items) });
    if (res.sent || res.logged) {
      budget--;
      sent++;
      await deps.countEmail(now);
      await deps.markEmailed(s.alertIds, now);
    } else {
      deps.log('digest not sent', s.userId, res.error);
      deferred += s.alertIds.length;
    }
  }
  return { sent, skipped: skip.length, deferred };
}

// ---- sweeper ------------------------------------------------------------

/**
 * Delete files nothing needs any more:
 *   - /data/vault/<id>/ for snapshots that no longer exist (older than an
 *     hour, so a save in progress is never caught)
 *   - screenshots past the owner's retention
 *   - extract-cache files older than 24 hours
 */
export async function sweep({ dataDir, db, now = Date.now(), log = () => {} }) {
  const out = { orphans: 0, expired: 0, cache: 0, deepVideos: 0, deepFolders: 0, robustnessRuns: 0, assetPacks: 0 };
  if (!dataDir) return out;

  // Orphaned snapshot folders.
  const vault = join(dataDir, 'vault');
  const names = await readdir(vault).catch(() => []);
  const old = [];
  for (const name of names) {
    const st = await stat(join(vault, name)).catch(() => null);
    if (st && now - st.mtimeMs > HOUR) old.push(name);
  }
  for (let i = 0; i < old.length; i += 200) {
    const chunk = old.slice(i, i + 200);
    const alive = new Set(await db.existingSnapshotIds(chunk));
    for (const id of chunk) {
      if (alive.has(id)) continue;
      await rm(join(vault, id), { recursive: true, force: true });
      out.orphans++;
    }
  }

  // Screenshots past retention.
  const expired = await db.expiredScreenshotIds();
  for (const id of expired) {
    if (!/^[0-9a-f-]{36}$/.test(id)) continue;
    await rm(join(vault, id, 'shot.webp'), { force: true });
    out.expired++;
  }
  if (expired.length) await db.markNoScreenshot(expired);

  // Deep-run videos and folders past their time (responsive and interaction capture).
  const deep = await sweepDeep(dataDir, { now });
  out.deepVideos = deep.videos;
  out.deepFolders = deep.folders;

  // Robustness matrix runs past the per-project cap or the time limit.
  const robust = await sweepRobustness(dataDir, { now });
  out.robustnessRuns = robust.runs;

  // Asset packs and logo kits past their time.
  out.assetPacks = await sweepPacks(dataDir, { now });

  // The URL cache lives 24 hours.
  const cacheDir = join(dataDir, 'extract-cache');
  for (const name of await readdir(cacheDir).catch(() => [])) {
    const st = await stat(join(cacheDir, name)).catch(() => null);
    if (st && now - st.mtimeMs > 24 * HOUR) {
      await rm(join(cacheDir, name), { force: true });
      out.cache++;
    }
  }
  log('sweep', JSON.stringify(out));
  return out;
}

// ---- size check ---------------------------------------------------------

export async function checkDbSize(deps, { now = new Date() } = {}) {
  const bytes = await deps.dbSizeBytes();
  if (bytes < DB_WARN_BYTES) return { bytes, warned: false };
  if (!deps.ownerEmail) { deps.log('database is', Math.round(bytes / 1048576), 'MB; set ALERTS_OWNER_EMAIL to be warned'); return { bytes, warned: false }; }
  const last = await deps.getState('size_warned');
  if (last?.at && now.getTime() - new Date(last.at).getTime() < 7 * 24 * HOUR) return { bytes, warned: false };
  const mb = Math.round(bytes / 1048576);
  const msg = renderOwnerNotice({
    subject: `designlang database is ${mb} MB of 500 MB`,
    lines: [`The Supabase database is ${mb} MB. The free tier stops at 500 MB.`, 'Prune old snapshots or upgrade to Supabase Pro ($25/month).'],
  });
  await deps.sendEmail({ to: deps.ownerEmail, ...msg });
  await deps.setState('size_warned', { at: now.toISOString(), mb });
  return { bytes, warned: true };
}

// ---- backup freshness ---------------------------------------------------

export const BACKUP_MAX_AGE_MS = 36 * HOUR;

// server/backup.sh leaves .enabled when the backup service is running and
// .last-success after each good dump. If the last good dump is over 36 hours
// old, tell the owner (at most once a week, so a long outage is one email).
export async function checkBackups(deps, { now = new Date() } = {}) {
  if (!deps.dataDir) return { checked: false };
  const dir = join(deps.dataDir, 'backups');
  if (!(await stat(join(dir, '.enabled')).catch(() => null))) return { checked: false };
  const raw = await readFile(join(dir, '.last-success'), 'utf8').catch(() => '');
  const last = Date.parse(raw.trim());
  const age = Number.isFinite(last) ? now.getTime() - last : Infinity;
  if (age <= BACKUP_MAX_AGE_MS) return { checked: true, stale: false };
  if (!deps.ownerEmail) { deps.log('backups are stale; set ALERTS_OWNER_EMAIL to be warned'); return { checked: true, stale: true, warned: false }; }
  const warned = await deps.getState('backup_warned');
  if (warned?.at && now.getTime() - new Date(warned.at).getTime() < 7 * 24 * HOUR) return { checked: true, stale: true, warned: false };
  const msg = renderOwnerNotice({
    subject: 'designlang database backup is overdue',
    lines: [
      Number.isFinite(last) ? `The last good backup was on ${new Date(last).toISOString()}.` : 'There has been no good backup yet.',
      'Check the backup service: docker compose logs backup',
    ],
  });
  await deps.sendEmail({ to: deps.ownerEmail, ...msg });
  await deps.setState('backup_warned', { at: now.toISOString() });
  return { checked: true, stale: true, warned: true };
}

// ---- monthly quota resume ----------------------------------------------

// On the first tick of a new UTC month, switch 'quota' monitors back on
// through update_monitor, which re-checks the plan, so a user who has since
// downgraded stays paused.
export async function resumeQuotaMonitors(deps, { now = new Date() } = {}) {
  const month = now.toISOString().slice(0, 7);
  const state = await deps.getState('quota_resume');
  if (state?.month === month) return 0;
  let resumed = 0;
  for (const m of await deps.quotaMonitors()) {
    if (await deps.resumeMonitor(m.user_id, m.id)) resumed++;
  }
  await deps.setState('quota_resume', { month });
  return resumed;
}

// ---- the daily run ------------------------------------------------------

export async function runDaily(deps, { now = new Date(), hourUtc = 8 } = {}) {
  const state = await deps.getState('daily');
  if (!dailyJobDue(state?.date, now, hourUtc)) return null;
  const result = {};
  const step = async (name, fn) => {
    try { result[name] = await fn(); } catch (err) { deps.log(`daily ${name} failed`, err.message); result[name] = { error: err.message }; }
  };
  await step('digest', () => sendDigest(deps, { now }));
  await step('compete', () => sendCompeteDigests(deps, { now }));
  await step('sweep', () => deps.sweep());
  await step('prune', () => deps.pruneChecks());
  await step('size', () => checkDbSize(deps, { now }));
  await step('backups', () => checkBackups(deps, { now }));
  await step('weekly', () => runWeekly(deps, { now, hourUtc }));
  if (deps.intel) {
    await step('intelBriefs', () => runIntelBriefs(deps.intel, { now }));
    await step('intelPrune', () => deps.intel.pruneIntel());
  }
  await step('credits', () => sendCreditAlerts(deps, { now }));
  await step('usageSummary', () => sendUsageSummaries(deps, { now }));
  await deps.setState('daily', { date: now.toISOString().slice(0, 10) });
  return result;
}
