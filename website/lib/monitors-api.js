// Input checks and error mapping for the monitors API routes. Pure, so
// monitors-api.test.js covers them without a server.

import { assertPublicUrl } from './net-guard.js';
import { ALLOWED_INTERVALS } from './monitor-logic.js';

// DNS-resolving entry check from the network guard.
export async function assertPublicCompat(raw) {
  return assertPublicUrl(raw);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s) => typeof s === 'string' && UUID.test(s);

/**
 * Check a create-monitor body. Returns { ok: true, value } or
 * { ok: false, error, code }. The URL is checked separately (async).
 */
export function parseCreateBody(body) {
  if (!body || typeof body !== 'object') return { ok: false, code: 'bad_request', error: 'Send a JSON body.' };
  const url = typeof body.url === 'string' ? body.url.trim() : '';
  if (!url) return { ok: false, code: 'bad_url', error: 'Enter the page to watch.' };

  const interval = Number(body.interval_hours);
  if (!ALLOWED_INTERVALS.includes(interval)) {
    return { ok: false, code: 'bad_interval', error: 'Pick daily, every 3 days, or weekly.' };
  }
  const minSeverity = body.min_severity ?? 'minor';
  if (minSeverity !== 'minor' && minSeverity !== 'major') {
    return { ok: false, code: 'bad_request', error: 'min_severity must be "minor" or "major".' };
  }

  const projectId = body.project_id ?? null;
  const projectName = typeof body.project_name === 'string' ? body.project_name.trim() : '';
  if (projectId !== null && !isUuid(projectId)) return { ok: false, code: 'bad_request', error: 'Unknown project.' };
  if (!projectId && !projectName) return { ok: false, code: 'bad_request', error: 'Pick a project, or name a new one.' };
  if (projectName.length > 80) return { ok: false, code: 'bad_request', error: 'Project names are 80 characters at most.' };

  return { ok: true, value: { url, intervalHours: interval, minSeverity, projectId, projectName } };
}

/**
 * Check a PATCH/POST update body: { status, interval_hours, min_severity,
 * notify_email } or { action: 'pause' | 'resume' | 'delete' }.
 * Returns { ok, value: { delete?, status?, intervalHours?, minSeverity?, notifyEmail? } }.
 */
export function parseUpdateBody(body) {
  if (!body || typeof body !== 'object') return { ok: false, code: 'bad_request', error: 'Send a JSON body.' };
  const v = {};
  if (body.action !== undefined) {
    if (body.action === 'delete') return { ok: true, value: { delete: true } };
    if (body.action === 'pause') v.status = 'paused';
    else if (body.action === 'resume') v.status = 'active';
    else return { ok: false, code: 'bad_request', error: 'Unknown action.' };
  }
  if (body.status !== undefined) {
    if (body.status !== 'paused' && body.status !== 'active') {
      return { ok: false, code: 'bad_request', error: 'status must be "paused" or "active".' };
    }
    v.status = body.status;
  }
  if (body.interval_hours !== undefined) {
    if (!ALLOWED_INTERVALS.includes(Number(body.interval_hours))) {
      return { ok: false, code: 'bad_interval', error: 'Pick daily, every 3 days, or weekly.' };
    }
    v.intervalHours = Number(body.interval_hours);
  }
  if (body.min_severity !== undefined) {
    if (body.min_severity !== 'minor' && body.min_severity !== 'major') {
      return { ok: false, code: 'bad_request', error: 'min_severity must be "minor" or "major".' };
    }
    v.minSeverity = body.min_severity;
  }
  if (body.notify_email !== undefined) {
    if (typeof body.notify_email !== 'boolean') return { ok: false, code: 'bad_request', error: 'notify_email must be true or false.' };
    v.notifyEmail = body.notify_email;
  }
  if (!Object.keys(v).length) return { ok: false, code: 'bad_request', error: 'Nothing to change.' };
  return { ok: true, value: v };
}

/**
 * Turn a Postgres error message from create_monitor / update_monitor into an
 * HTTP answer. `limits` ({ plan, max_monitors, min_interval_hours }) tailors
 * the wording; Free accounts are sent to the upgrade prompt.
 */
export function mapMonitorError(message, limits = null) {
  const m = String(message || '');
  const key = ['monitor_limit', 'interval_too_short', 'bad_interval', 'project_not_found', 'monitor_not_found', 'bad_status', 'project_limit', 'workspace_not_found', 'forbidden']
    .find((k) => m.includes(k));
  if (!key && /duplicate key|monitors_user_project_url/.test(m)) {
    return { status: 409, code: 'monitor_exists', error: 'You already watch this page in that project.' };
  }
  switch (key) {
    case 'monitor_limit':
      if (!limits || limits.max_monitors <= 0) {
        return { status: 402, code: 'subscribe', error: 'Monitoring is part of Pro. Subscribe to watch sites for design changes.' };
      }
      return { status: 409, code: 'monitor_limit', error: `Your plan allows ${limits.max_monitors} monitors. Delete or pause one first.` };
    case 'interval_too_short':
      return { status: 400, code: 'interval_too_short', error: `Your plan checks at most every ${limits?.min_interval_hours ?? 24} hours.` };
    case 'bad_interval':
      return { status: 400, code: 'bad_interval', error: 'Pick daily, every 3 days, or weekly.' };
    case 'project_not_found':
      return { status: 404, code: 'project_not_found', error: 'That project was not found.' };
    case 'project_limit':
      return { status: 409, code: 'project_limit', error: 'You have reached your project limit.' };
    case 'monitor_not_found':
      return { status: 404, code: 'not_found', error: 'That monitor was not found.' };
    case 'workspace_not_found':
      return { status: 404, code: 'not_found', error: 'That workspace was not found.' };
    case 'forbidden':
      return { status: 403, code: 'forbidden', error: 'Your role in this workspace does not allow changing monitors. Ask an editor or admin.' };
    case 'bad_status':
      return { status: 400, code: 'bad_request', error: 'Unknown status.' };
    default:
      return { status: 500, code: 'server_error', error: 'Something went wrong. Try again in a minute.' };
  }
}

// The row the UI gets: no internals (pending candidate, webhook).
export function publicMonitor(row, lastCheck = null) {
  return {
    id: row.id, project_id: row.project_id, url: row.url, interval_hours: row.interval_hours,
    min_severity: row.min_severity, notify_email: row.notify_email, status: row.status,
    next_run_at: row.next_run_at, last_checked_at: row.last_checked_at, last_error: row.last_error,
    consecutive_failures: row.consecutive_failures, created_at: row.created_at,
    ...(lastCheck !== undefined && { last_check: lastCheck }),
  };
}
