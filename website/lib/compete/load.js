// Reads a watch group out of Supabase and runs the comparison. Used by the API
// (with the user's id, so a group is only ever read by its owner) and by the
// worker's weekly digest (with the group's owner, who is already known).
//
// `db` is a service-role Supabase client. Snapshots are read as a handful of
// jsonb paths rather than whole rows, so five sites over a few months stay
// small; the two snapshots per site the diff needs are fetched whole.

import { asOf, buildComparison, WEEK } from './compare.js';

const SNAP_COLUMNS =
  'id, url, created_at, roles:data->roles, colors:data->colors, fonts:data->fonts, sizes:data->sizes, spacing:data->spacing, radii:data->radii, scores:data->scores';
const SNAPS_PER_SITE = 20;

function must({ data, error }, what) {
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

function partialData(row) {
  return { roles: row.roles, colors: row.colors, fonts: row.fonts, sizes: row.sizes, spacing: row.spacing, radii: row.radii, scores: row.scores };
}

/** The user's groups, newest first, each with its sites and how far along the checks are. */
export async function listGroups(db, userId) {
  const groups = must(await db.from('compete_groups')
    .select('id, name, project_id, digest_enabled, last_digest_at, created_at')
    .eq('user_id', userId).order('created_at', { ascending: false }), 'groups') || [];
  if (!groups.length) return [];
  const sites = must(await db.from('compete_sites')
    .select('id, group_id, url, role, monitor_id, position')
    .in('group_id', groups.map((g) => g.id)).order('position'), 'sites') || [];
  const monitorIds = sites.map((s) => s.monitor_id).filter(Boolean);
  const monitors = monitorIds.length
    ? must(await db.from('monitors').select('id, status, last_checked_at').in('id', monitorIds), 'monitors') || []
    : [];
  const byMonitor = new Map(monitors.map((m) => [m.id, m]));
  return groups.map((g) => ({
    ...g,
    sites: sites.filter((s) => s.group_id === g.id).map((s) => ({
      id: s.id, url: s.url, role: s.role,
      status: byMonitor.get(s.monitor_id)?.status || null,
      last_checked_at: byMonitor.get(s.monitor_id)?.last_checked_at || null,
    })),
  }));
}

/**
 * One group with its comparison. Null when it does not exist (or is not the
 * user's, when userId is given).
 * -> { group, sites: [{ id, url, role, monitor }], comparison }
 */
export async function loadGroup(db, groupId, { userId = null, now = Date.now() } = {}) {
  let q = db.from('compete_groups')
    .select('id, user_id, name, project_id, digest_enabled, last_digest_at, created_at').eq('id', groupId);
  if (userId) q = q.eq('user_id', userId);
  const group = must(await q.maybeSingle(), 'group');
  if (!group) return null;

  const siteRows = must(await db.from('compete_sites')
    .select('id, url, role, monitor_id, position').eq('group_id', groupId).order('position'), 'sites') || [];
  const monitorIds = siteRows.map((s) => s.monitor_id).filter(Boolean);
  const monitors = monitorIds.length
    ? must(await db.from('monitors')
      .select('id, status, last_checked_at, next_run_at, last_error').in('id', monitorIds), 'monitors') || []
    : [];
  const byMonitor = new Map(monitors.map((m) => [m.id, m]));

  const since = new Date(now - 90 * 86400e3).toISOString();
  const checks = monitorIds.length
    ? must(await db.from('monitor_checks')
      .select('monitor_id, checked_at, drift_score').in('monitor_id', monitorIds).gte('checked_at', since)
      .order('checked_at', { ascending: false }).limit(500), 'checks') || []
    : [];

  const sites = await Promise.all(siteRows.map(async (s) => {
    const rows = must(await db.from('snapshots').select(SNAP_COLUMNS)
      .eq('project_id', group.project_id).eq('url', s.url)
      .order('created_at', { ascending: false }).limit(SNAPS_PER_SITE), 'snapshots') || [];
    const snaps = rows.reverse().map((r) => ({ id: r.id, at: Date.parse(r.created_at), data: partialData(r) }));
    return {
      id: s.id, url: s.url, role: s.role, snaps,
      monitor: byMonitor.get(s.monitor_id) || null,
      checks: checks.filter((c) => c.monitor_id === s.monitor_id).map((c) => ({ at: Date.parse(c.checked_at), drift: c.drift_score == null ? null : Number(c.drift_score) })),
    };
  }));

  // The diff wants whole snapshots: the newest and the one from a week ago.
  const wanted = new Map();
  for (const s of sites) {
    const latest = s.snaps[s.snaps.length - 1];
    const before = asOf(s.snaps, now - WEEK);
    if (latest && before && before.id !== latest.id) { wanted.set(latest.id, null); wanted.set(before.id, null); }
  }
  if (wanted.size) {
    const full = must(await db.from('snapshots').select('id, data').in('id', [...wanted.keys()]), 'snapshot data') || [];
    for (const f of full) wanted.set(f.id, f.data);
    for (const s of sites) {
      const latest = s.snaps[s.snaps.length - 1];
      const before = asOf(s.snaps, now - WEEK);
      if (latest && before && wanted.get(latest.id) && wanted.get(before.id)) {
        s.full = { latest: wanted.get(latest.id), weekAgo: wanted.get(before.id) };
      }
    }
  }

  const comparison = buildComparison({ sites, now });
  return {
    group,
    sites: sites.map((s) => ({ id: s.id, url: s.url, role: s.role, monitor: s.monitor, snapshots: s.snaps.length })),
    comparison,
  };
}
