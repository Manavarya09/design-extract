// Alert helpers for monitors: the stored summary, links, one-click
// unsubscribe tokens and the daily digest plan. Pure, tested in
// alerts.test.js. Rendering lives in email.js, sending in the worker.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { humanizeKey, hostOf } from './email.js';
import { describeChange, changeLabel } from '../../src/snapshot/index.js';

export const SUMMARY_MAX_CHANGES = 6;
// Resend's free tier stops at 100 a day. Stay under it so transactional
// mail (can't reach, out of credits) always has room.
export const DAILY_EMAIL_LIMIT = 90;

const SEVERITY_ORDER = { major: 0, minor: 1, patch: 2 };
// Keys whose numeric values are lengths or durations, so the email can say 48px.
const LENGTH_KEY = /^(type\.size\.|sizes\.value:|spacing\.|radii\.value:|components\.[a-z]+\.radius$)/i;
const DURATION_KEY = /^motion\.duration:/;

// The jsonb stored on an alert and used by the email and the UI: the biggest
// changes first, capped, plus a headline.
export function buildSummary({ changes, score, severity }, url) {
  const sorted = [...changes].sort(
    (a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3) || String(a.key).localeCompare(String(b.key)),
  );
  const top = sorted.slice(0, SUMMARY_MAX_CHANGES).map((c) => ({
    key: c.key,
    label: changeLabel(c) || humanizeKey(c.key),
    sentence: describeChange(c),
    ...(c.reassigned && { reassigned: true }),
    ...(LENGTH_KEY.test(c.key) && { unit: 'px' }),
    ...(DURATION_KEY.test(c.key) && { unit: 'ms' }),
    category: c.category,
    kind: c.kind,
    severity: c.severity,
    from: c.from ?? null,
    to: c.to ?? null,
    ...(c.deltaE !== undefined && { deltaE: c.deltaE }),
  }));
  const n = changes.length;
  // The headline is the biggest change in words a person would use:
  // "Primary colour changed (#533afd → #0a7c5c, ΔE 32), and 1 more change".
  const lead = top[0] ? top[0].sentence.charAt(0).toUpperCase() + top[0].sentence.slice(1) : 'Design changed';
  const rest = n - 1;
  return {
    headline: rest > 0 ? `${lead}, and ${rest} more change${rest === 1 ? '' : 's'}` : lead,
    host: hostOf(url),
    score: Math.round(score * 10) / 10,
    severity,
    count: n,
    changes: top,
  };
}

// Where "See the full diff" goes. The compare view is the Vault's (stream D):
// /vault/compare?a=<from>&b=<to> on the site.
export function diffUrl(siteUrl, projectId, fromSnapshot, toSnapshot) {
  const base = String(siteUrl || 'https://designlang.app').replace(/\/$/, '');
  const q = (v) => encodeURIComponent(v ?? '');
  return `${base}/projects/diff?id=${q(projectId)}&a=${q(fromSnapshot)}&b=${q(toSnapshot)}`;
}

// ---- unsubscribe --------------------------------------------------------

function sign(secret, monitorId) {
  return createHmac('sha256', secret).update(`unsubscribe:${monitorId}`).digest('base64url');
}

export function unsubscribeToken(monitorId, secret) {
  if (!secret) throw new Error('WORKER_HMAC_SECRET is not set');
  return sign(secret, monitorId);
}

export function verifyUnsubscribe(monitorId, token, secret) {
  if (!secret || !monitorId || !token) return false;
  const a = Buffer.from(sign(secret, monitorId));
  const b = Buffer.from(String(token));
  return a.length === b.length && timingSafeEqual(a, b);
}

// The one-click link. It points at the API origin, which serves the route.
export function unsubscribeUrl(apiBase, monitorId, secret) {
  const base = String(apiBase || 'https://api.designlang.app').replace(/\/$/, '');
  return `${base}/api/alerts/unsubscribe?m=${encodeURIComponent(monitorId)}&t=${unsubscribeToken(monitorId, secret)}`;
}

// ---- the daily digest ---------------------------------------------------

/**
 * Turn waiting alerts into one email per user.
 *   alerts    rows with emailed_at null
 *   monitors  Map monitorId -> monitor row (url, notify_email)
 *   emails    Map userId -> address
 * Alerts for monitors with notify_email off, or users with no address, are
 * returned in `skip` so the worker can mark them done without sending.
 * Returns { sends: [{ userId, to, items[], alertIds[] }], skip: alertId[] }.
 */
export function planDigest({ alerts, monitors, emails, siteUrl, apiBase, secret }) {
  const byUser = new Map();
  const skip = [];
  for (const a of alerts) {
    const m = monitors.get(a.monitor_id);
    const to = emails.get(a.user_id);
    if (!m || !m.notify_email || !to) { skip.push(a.id); continue; }
    if (!byUser.has(a.user_id)) byUser.set(a.user_id, { userId: a.user_id, to, items: [], alertIds: [] });
    const entry = byUser.get(a.user_id);
    entry.alertIds.push(a.id);
    entry.items.push({
      monitor: { id: m.id, url: m.url },
      alert: { id: a.id, severity: a.severity, summary: a.summary },
      diffUrl: diffUrl(siteUrl, m.project_id, a.from_snapshot, a.to_snapshot),
      unsubscribeUrl: unsubscribeUrl(apiBase, m.id, secret),
    });
  }
  // Same monitor alerted twice in a day: newest alert first within a user.
  const sends = [...byUser.values()].map((s) => ({
    ...s,
    items: s.items.sort((x, y) => y.alert.id - x.alert.id),
  }));
  return { sends, skip };
}

// Headers for a one-click unsubscribe. Only meaningful when the email is
// about a single monitor; otherwise the body links carry it.
export function unsubscribeHeaders(items) {
  if (items.length !== 1) return undefined;
  const url = items[0].unsubscribeUrl;
  return { 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
}

// How many more emails may go out today, given a count already sent.
export function sendBudget(sentToday, limit = DAILY_EMAIL_LIMIT) {
  return Math.max(0, limit - (sentToday || 0));
}

// True when it is time for the daily job: the UTC hour has passed and it has
// not run for today's date yet.
export function dailyJobDue(lastRunDate, now = new Date(), hourUtc = 8) {
  const today = now.toISOString().slice(0, 10);
  return lastRunDate !== today && now.getUTCHours() >= hourUtc;
}
