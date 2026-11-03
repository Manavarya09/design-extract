// Server helpers for the Deep Crawl routes.

import { isUuid } from '../vault/files.js';

const fail = (status, code, error) => Response.json({ error, code }, { status });

// The plain messages are the exceptions raised by create_deep_job().
const SQL_REFUSALS = {
  deep_not_allowed: [402, 'pro_only', 'Deep Crawl is part of Pro. See plans to turn it on.'],
  deep_busy: [409, 'deep_busy', 'You already have a Deep Crawl queued or running. Wait for it to finish, or cancel it.'],
  project_not_found: [404, 'not_found', 'Project not found.'],
  forbidden: [403, 'forbidden', 'Your role in this workspace does not allow starting a Deep Crawl.'],
  project_readonly: [403, 'project_readonly', 'This project is read-only on your current plan. Upgrade to add to it.'],
};

export function deepRefusal(error) {
  const hit = SQL_REFUSALS[String(error?.message || '').trim()];
  return hit ? fail(...hit) : null;
}

// A job row as the page sees it: no report, no internal ids.
export function publicJob(row, position = null) {
  if (!row) return null;
  return {
    id: row.id,
    project_id: row.project_id,
    url: row.url,
    status: row.status,
    max_pages: row.max_pages,
    units: row.units,
    progress: row.progress || {},
    snapshot_id: row.snapshot_id || null,
    error: row.error || null,
    cancel_requested: !!row.cancel_requested,
    created_at: row.created_at,
    started_at: row.started_at || null,
    finished_at: row.finished_at || null,
    queue_position: position,
  };
}

export const JOB_COLUMNS = 'id, project_id, url, status, max_pages, units, progress, snapshot_id, error, cancel_requested, created_at, started_at, finished_at';

/** One of this user's jobs (without report) or null. */
export async function ownedJob(db, user, id, columns = JOB_COLUMNS) {
  if (!isUuid(id)) return null;
  const { data } = await db.from('deep_jobs').select(columns).eq('id', id).eq('user_id', user.id).maybeSingle();
  return data || null;
}
