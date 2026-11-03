// Server-side helpers for the Time Machine routes: the CDX lookup with a
// day-long disk cache, the plan (what would be read and what it costs), and the
// mapping from the SQL function's refusals to HTTP answers.

import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildCdxUrl, MAX_CAPTURES, MIN_CAPTURES, normalizeTarget, parseCdx, sampleCaptures } from './cdx.js';
import { createLimiter, politeFetch, TIMEMACHINE_UA } from './wayback.js';

const CDX_TTL_MS = 24 * 3600 * 1000;
const limiter = createLimiter({ perSecond: 1, burst: 2 });   // CDX lookups: gentle, shared by the process

export function fail(status, code, error) {
  return Response.json({ error, code }, { status });
}

// Read what the user asked for. Returns { ok, value: { target, max, cadence, from, to, timestamps } } or { ok: false, ... }.
export function parsePlanBody(body) {
  if (!body || typeof body !== 'object') return { ok: false, code: 'bad_request', error: 'Send a JSON body.' };
  const target = normalizeTarget(body.url);
  if (!target) return { ok: false, code: 'bad_url', error: 'Enter the address of the site, such as stripe.com.' };
  const max = body.max == null ? 12 : Math.floor(Number(body.max));
  if (!Number.isFinite(max) || max < MIN_CAPTURES || max > MAX_CAPTURES) {
    return { ok: false, code: 'bad_request', error: `Pick between ${MIN_CAPTURES} and ${MAX_CAPTURES} captures.` };
  }
  const cadence = body.cadence == null ? 'auto' : String(body.cadence);
  if (!['auto', 'quarter', 'half', 'year'].includes(cadence)) return { ok: false, code: 'bad_request', error: 'Cadence must be auto, quarter, half or year.' };
  const year = (v) => (v == null || v === '' ? undefined : Number(v));
  const from = year(body.from), to = year(body.to);
  for (const y of [from, to]) {
    if (y !== undefined && (!Number.isInteger(y) || y < 1996 || y > 2100)) return { ok: false, code: 'bad_request', error: 'Years must be between 1996 and 2100.' };
  }
  if (from && to && from > to) return { ok: false, code: 'bad_request', error: 'The first year must not be after the last.' };
  let timestamps = null;
  if (body.timestamps != null) {
    if (!Array.isArray(body.timestamps) || body.timestamps.some((t) => !/^\d{14}$/.test(String(t)))) {
      return { ok: false, code: 'bad_request', error: 'Unknown captures.' };
    }
    timestamps = [...new Set(body.timestamps.map(String))];
  }
  return { ok: true, value: { target, max, cadence, from, to, timestamps } };
}

// The archive's captures of one page. Cached on disk for a day (DATA_DIR), so
// planning and then starting is one lookup and a second look is free.
export async function listCaptures(target, { from, to, dataDir = process.env.DATA_DIR, fetchImpl, userAgent } = {}) {
  const url = buildCdxUrl(target, { from, to });
  let file = null;
  if (dataDir) {
    file = join(dataDir, 'timemachine-cdx', `${createHash('sha256').update(url).digest('hex').slice(0, 32)}.json`);
    try {
      const st = await stat(file);
      if (Date.now() - st.mtimeMs < CDX_TTL_MS) return parseCdx(await readFile(file, 'utf8'));
    } catch { /* not cached */ }
  }
  const res = await politeFetch(url, { fetchImpl, limiter, userAgent: userAgent || TIMEMACHINE_UA(), retries: 3 });
  if (res.status === 429) throw Object.assign(new Error('The archive is busy. Try again in a minute.'), { code: 'archive_busy' });
  if (!res.ok) throw Object.assign(new Error('The archive could not be reached. Try again in a minute.'), { code: 'archive_down' });
  const text = await res.text();
  const captures = parseCdx(text);
  if (file) {
    try { await mkdir(join(file, '..'), { recursive: true }); await writeFile(file, text); } catch { /* cache is best effort */ }
  }
  return captures;
}

// { host, url, total, cadence, picks: [{ ts, date, original }], credits }
export async function planHistory(value, deps = {}) {
  const captures = await (deps.listCaptures || listCaptures)(value.target, { from: value.from, to: value.to });
  const sampled = sampleCaptures(captures, { max: value.max, cadence: value.cadence, from: value.from, to: value.to });
  let picks = sampled.picks;
  if (value.timestamps) {
    const allowed = new Map(picks.map((p) => [p.ts, p]));
    picks = value.timestamps.map((t) => allowed.get(t)).filter(Boolean).sort((a, b) => a.at - b.at);
  }
  return {
    host: value.target.host,
    url: value.target.url,
    total: captures.length,
    first: captures[0]?.date || null,
    last: captures[captures.length - 1]?.date || null,
    cadence: sampled.cadence,
    picks: picks.map(({ ts, date, original }) => ({ ts, date, original })),
    credits: picks.length,
  };
}

const REFUSALS = {
  pro_only: [402, 'subscribe', 'The Design Time Machine is part of Pro. Subscribe to read a site\'s history.'],
  job_running: [409, 'job_running', 'A history is already being read. Wait for it to finish, then start another.'],
  bad_picks: [400, 'bad_request', `Pick between ${MIN_CAPTURES} and ${MAX_CAPTURES} captures.`],
  project_limit: [402, 'project_limit', 'Your plan has all the projects it allows, and a history needs one of its own. Delete a project or upgrade.'],
  project_full: [409, 'project_full', 'The history project is full of pinned snapshots. Unpin some first.'],
};

export function mapStartError(message) {
  const m = String(message || '');
  const key = Object.keys(REFUSALS).find((k) => m.includes(k));
  if (!key) return null;
  const [status, code, error] = REFUSALS[key];
  return { status, code, error };
}

export function mapNotStarted(result) {
  if (result?.reason === 'quota') {
    return { status: 402, code: 'quota', error: 'You do not have enough credits left this month for these captures. Pick fewer, or wait for the 1st (UTC).' };
  }
  return { status: 402, code: 'subscribe', error: 'The Design Time Machine is part of Pro. Subscribe to read a site\'s history.' };
}

// The job as the owner's history page gets it.
export function ownerJob(row) {
  const { user_id, run_id, lease_until, attempts, ...rest } = row;
  return rest;
}
