// Database layer for public changelogs. Every function takes a Supabase
// client (the service-role client on the API server), so tests can pass a
// fake. Nothing here reads snapshots: entries are narrated copies.

import { narrateDiff } from './narrate.js';
import { can } from '../workspace/permissions.js';
import { workspaceRole } from '../workspace/access.js';
import { allowedSlugs, hostOf, parseRef, slugFromHost } from './refs.js';
import { newToken, newVerifyToken } from './tokens.js';
import { instructions, verifyDomain } from './verify.js';

export const MAX_LOGS_PER_USER = 10;
const PUBLIC_COLUMNS =
  'id, title, host, site_url, token, slug, listed, enabled, verified_at, show_screenshots, footer_line, created_at';
const ENTRY_COLUMNS = 'id, occurred_at, severity, score, headline, payload';

export class ChangelogError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

// What the public may see of a log row.
export function publicLog(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    host: row.host,
    site_url: row.site_url,
    slug: row.listed ? row.slug : null,
    listed: !!row.listed,
    enabled: row.enabled !== false,
    verified_at: row.verified_at || null,
    verified: !!row.verified_at,
    show_screenshots: !!row.show_screenshots,
    footer_line: row.footer_line || null,
    created_at: row.created_at,
  };
}

function botOptOut(host) {
  const list = (process.env.BOT_OPTOUT_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  return list.some((h) => host === h || host.endsWith(`.${h}`));
}

/**
 * The hook for the monitor worker: call after a change is confirmed and the
 * new snapshot saved. It never throws, so a failure here cannot disturb a
 * monitor check. Returns the stored entry, or null when the project has no
 * enabled log or the diff has nothing to say.
 */
export async function publishConfirmedChange(db, { projectId, fromSnapshot, toSnapshot, diff, occurredAt }) {
  try {
    const payload = narrateDiff(diff);
    if (!payload) return null;
    const { data: log } = await db
      .from('public_logs')
      .select('id')
      .eq('project_id', projectId)
      .eq('enabled', true)
      .maybeSingle();
    if (!log) return null;
    if (fromSnapshot && toSnapshot) payload.shots = { from: fromSnapshot, to: toSnapshot };
    const row = {
      log_id: log.id,
      occurred_at: new Date(occurredAt || Date.now()).toISOString(),
      severity: payload.severity === 'none' ? 'patch' : payload.severity,
      score: payload.score,
      headline: payload.headline.slice(0, 240),
      payload,
      from_snapshot: fromSnapshot || null,
      to_snapshot: toSnapshot || null,
    };
    const { data, error } = await db
      .from('public_log_entries')
      .upsert(row, { onConflict: 'log_id,to_snapshot', ignoreDuplicates: true })
      .select(ENTRY_COLUMNS)
      .maybeSingle();
    if (error) throw error;
    return data || null;
  } catch (err) {
    console.warn('[changelog] could not publish a change:', err?.message || err);
    return null;
  }
}

/** A public log and a page of its entries, or null (unknown, or unpublished). */
export async function getPublicLog(db, ref, { limit = 50, before } = {}) {
  const parsed = parseRef(ref);
  if (!parsed) return null;
  const col = parsed.by === 'token' ? 'token' : 'slug';
  let q = db.from('public_logs').select(PUBLIC_COLUMNS).eq(col, parsed.value).eq('enabled', true);
  // A slug only resolves while the log is listed.
  if (parsed.by === 'slug') q = q.eq('listed', true);
  const { data: row } = await q.maybeSingle();
  if (!row) return null;

  const n = Math.min(Math.max(Number(limit) || 50, 1), 100);
  let eq = db.from('public_log_entries').select(ENTRY_COLUMNS).eq('log_id', row.id);
  if (before) eq = eq.lt('occurred_at', before);
  const { data: rows } = await eq.order('occurred_at', { ascending: false }).limit(n + 1);
  const list = rows || [];
  return { log: publicLog(row), entries: list.slice(0, n), hasMore: list.length > n };
}

export async function listListed(db, limit = 60) {
  const { data } = await db
    .from('public_logs')
    .select(PUBLIC_COLUMNS)
    .eq('listed', true)
    .eq('enabled', true)
    .order('created_at', { ascending: false })
    .limit(Math.min(limit, 200));
  const logs = (data || []).map(publicLog);
  if (!logs.length) return [];
  const { data: latest } = await db
    .from('public_log_entries')
    .select('log_id, occurred_at, headline, severity')
    .in('log_id', logs.map((l) => l.id))
    .order('occurred_at', { ascending: false })
    .limit(500);
  const seen = new Map();
  for (const e of latest || []) if (!seen.has(e.log_id)) seen.set(e.log_id, e);
  return logs.map((l) => ({ ...l, latest: seen.get(l.id) || null }));
}

/* ---- owner operations (the caller has already authenticated the user) ---- */

// Publishing is an admin job in the log's workspace. Someone outside it gets
// "not found", as if the log did not exist.
async function ownedLog(db, userId, id) {
  const { data } = await db.from('public_logs').select('*').eq('id', id).maybeSingle();
  if (!data) throw new ChangelogError('not_found', 'Changelog not found.', 404);
  const role = await workspaceRole(db, userId, data.workspace_id);
  if (!role) throw new ChangelogError('not_found', 'Changelog not found.', 404);
  if (!can(role, 'log.publish')) {
    throw new ChangelogError('forbidden', 'Only admins and owners can change a published changelog.', 403);
  }
  return data;
}

export function ownerView(row) {
  return {
    ...publicLog(row),
    token: row.token,
    project_id: row.project_id,
    slug: row.slug || null,
    verification: row.verified_at ? null : instructions(row.host, row.verify_token),
    verified_via: row.verified_via || null,
    suggested_slug: slugFromHost(row.host),
  };
}

// The changelogs of a workspace the caller belongs to (the route has checked that).
export async function listOwnerLogs(db, workspaceId) {
  const { data } = await db.from('public_logs').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false });
  return (data || []).map(ownerView);
}

export async function createLog(db, userId, projectId) {
  const { data: project } = await db
    .from('projects')
    .select('id, name, root_url, workspace_id')
    .eq('id', projectId)
    .maybeSingle();
  const role = project ? await workspaceRole(db, userId, project.workspace_id) : null;
  if (!role) throw new ChangelogError('not_found', 'Project not found.', 404);
  if (!can(role, 'log.publish')) {
    throw new ChangelogError('forbidden', 'Only admins and owners can publish a changelog.', 403);
  }
  const host = hostOf(project.root_url);
  let siteUrl = null;
  try {
    const u = new URL(project.root_url);
    if (u.protocol === 'https:' || u.protocol === 'http:') siteUrl = u.href;
  } catch { /* handled below */ }
  if (!host || !siteUrl) throw new ChangelogError('bad_url', 'The project has no valid site URL.');
  if (botOptOut(host)) {
    throw new ChangelogError('opted_out', 'That site has opted out of being observed and published.', 403);
  }
  const { data, error } = await db.rpc('create_public_log', {
    p_user: userId,
    p_project: projectId,
    p_title: String(project.name).slice(0, 80),
    p_site_url: siteUrl,
    p_host: host,
    p_token: newToken(),
    p_verify_token: newVerifyToken(),
    p_max: MAX_LOGS_PER_USER,
  });
  if (error) {
    if (/log_limit/.test(error.message)) {
      throw new ChangelogError('log_limit', `You can publish up to ${MAX_LOGS_PER_USER} changelogs.`, 402);
    }
    if (/project_not_found/.test(error.message)) throw new ChangelogError('not_found', 'Project not found.', 404);
    if (/forbidden/.test(error.message)) throw new ChangelogError('forbidden', 'Only admins and owners can publish a changelog.', 403);
    throw error;
  }
  return ownerView(data);
}

/** Change settings. `listed: true` needs a verified domain and a free slug. */
export async function updateLog(db, userId, id, patch) {
  const row = await ownedLog(db, userId, id);
  const set = {};
  if (typeof patch.title === 'string') {
    const t = patch.title.trim();
    if (!t || t.length > 80) throw new ChangelogError('bad_title', 'Title must be 1 to 80 characters.');
    set.title = t;
  }
  if (typeof patch.show_screenshots === 'boolean') set.show_screenshots = patch.show_screenshots;
  if (patch.footer_line !== undefined) {
    const f = patch.footer_line === null ? null : String(patch.footer_line).trim().slice(0, 140);
    set.footer_line = f || null;
  }
  if (patch.rotate_token === true) set.token = newToken();

  if (patch.listed === true) {
    if (row.enabled === false) throw new ChangelogError('unpublished', 'Publish the changelog again before listing it.');
    if (!row.verified_at) {
      throw new ChangelogError('verify_required', 'Verify your domain before listing this changelog publicly.', 403);
    }
    const slug = patch.slug ?? row.slug ?? slugFromHost(row.host);
    if (!allowedSlugs(row.host).includes(slug)) {
      throw new ChangelogError('bad_slug', `The address must come from your verified domain: ${allowedSlugs(row.host).join(' or ')}.`);
    }
    set.slug = slug;
    set.listed = true;
  } else if (patch.listed === false) {
    set.listed = false;
    // Anyone who learned the old link while it was listed loses it.
    if (row.listed) set.token = newToken();
  }

  if (!Object.keys(set).length) return ownerView(row);
  const { data, error } = await db.from('public_logs').update(set).eq('id', id).select('*').single();
  if (error) {
    if (error.code === '23505') throw new ChangelogError('slug_taken', 'That address is taken.', 409);
    throw error;
  }
  return ownerView(data);
}

/** Take the log offline now. Entries are kept so it can be re-published. */
export async function unpublishLog(db, userId, id) {
  const row = await ownedLog(db, userId, id);
  const { data, error } = await db
    .from('public_logs')
    .update({
      enabled: false,
      listed: false,
      unpublished_at: new Date().toISOString(),
      ...(row.listed && { token: newToken() }),
    })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return ownerView(data);
}

export async function deleteLog(db, userId, id) {
  await ownedLog(db, userId, id);
  const { error } = await db.from('public_logs').delete().eq('id', id);
  if (error) throw error;
}

/** One entry plus its log, for the screenshot route. Null unless public. */
export async function getPublicEntry(db, ref, entryId) {
  const parsed = parseRef(ref);
  if (!parsed) return null;
  const col = parsed.by === 'token' ? 'token' : 'slug';
  let q = db.from('public_logs').select(PUBLIC_COLUMNS).eq(col, parsed.value).eq('enabled', true);
  if (parsed.by === 'slug') q = q.eq('listed', true);
  const { data: log } = await q.maybeSingle();
  if (!log) return null;
  const { data: entry } = await db
    .from('public_log_entries')
    .select(ENTRY_COLUMNS)
    .eq('log_id', log.id)
    .eq('id', entryId)
    .maybeSingle();
  return entry ? { log: publicLog(log), entry } : null;
}

export async function verifyLog(db, userId, id, deps) {
  const row = await ownedLog(db, userId, id);
  if (row.verified_at) return ownerView(row);
  const res = await verifyDomain(row.host, row.verify_token, deps);
  if (!res.ok) {
    throw new ChangelogError(
      'not_verified',
      'We could not find the record yet. DNS can take a few minutes; check the name and value and try again.',
      422,
    );
  }
  const { data, error } = await db
    .from('public_logs')
    .update({ verified_at: new Date().toISOString(), verified_via: res.via })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return ownerView(data);
}
