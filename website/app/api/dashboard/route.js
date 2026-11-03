// GET /api/dashboard  everything the signed-in home shows, in one call:
// credits, projects (with their newest snapshot), recent runs, monitors and
// the latest alerts, and the status of the three jobs (lib/dashboard/jobs.js).
// Read-only; no credit is spent.

import {
  SNAPSHOT_LIST_COLUMNS, dbFailure, readLimits, requireUser,
} from '../../../lib/vault/core.js';
import { creditsView, monitorSummary } from '../../../lib/dashboard/summary.js';
import { jobsSummary } from '../../../lib/dashboard/jobs.js';

// The newest row of a job table, or null when the table or row is missing.
// The re-theme, Guard and intel tables belong to those jobs and may not exist.
async function newest(q) {
  try {
    const { data, error } = await q.order('created_at', { ascending: false }).limit(1);
    return error ? null : data?.[0] || null;
  } catch {
    return null;
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;

  // Everything in the workspaces the user belongs to now (personal and teams).
  // Rows they made in a workspace they have since left are not shown.
  const { data: personal } = await db.rpc('ensure_personal_workspace', { p_user: user.id });
  const { data: members, error: mErr } = await db.from('workspace_members').select('workspace_id').eq('user_id', user.id);
  if (mErr) return dbFailure(mErr, 'dashboard workspaces');
  const ws = [...new Set([personal, ...(members || []).map((m) => m.workspace_id)].filter(Boolean))];

  const [credit, projects, snaps, runs, monitors, alerts, limits, retheme, guardCheck, debt, brief, groups, watchlists] = await Promise.all([
    db.from('credit_status').select('*').eq('user_id', user.id).maybeSingle(),
    db.from('projects').select('id, name, root_url, created_at, workspace_id').in('workspace_id', ws).order('created_at', { ascending: true }),
    db.from('snapshots').select(SNAPSHOT_LIST_COLUMNS).in('workspace_id', ws).order('created_at', { ascending: false }).limit(300),
    db.rpc('run_history', { p_user: user.id, p_limit: 8, p_before: null }),
    db.from('monitors').select('id, project_id, url, status').in('workspace_id', ws),
    db.from('alerts').select('id, monitor_id, from_snapshot, to_snapshot, severity, summary, created_at')
      .in('workspace_id', ws).order('created_at', { ascending: false }).limit(5),
    readLimits(db, user),
    newest(db.from('retheme_jobs').select('title, source_host, repo, pr_number, pr_url, status, brand_score, created_at').eq('user_id', user.id).not('pr_url', 'is', null)),
    newest(db.from('guard_checks').select('repo, score, flagged, created_at').in('workspace_id', ws).eq('kind', 'check')),
    newest(db.from('debt_report_list').select('host, score, created_at').eq('user_id', user.id)),
    // Briefs of the workspaces the user is in now, whoever the watchlist belongs to.
    newest(db.from('intel_briefs').select('id, title, url, change_count, created_at').in('workspace_id', ws)),
    db.from('compete_groups').select('id, last_digest_at').eq('user_id', user.id),
    db.from('intel_watchlists').select('id').in('workspace_id', ws),
  ]);
  if (projects.error) return dbFailure(projects.error, 'dashboard projects');
  if (snaps.error) return dbFailure(snaps.error, 'dashboard snapshots');

  const count = new Map();
  const latest = new Map();
  for (const s of snaps.data) {
    count.set(s.project_id, (count.get(s.project_id) || 0) + 1);
    if (!latest.has(s.project_id)) latest.set(s.project_id, s);
  }
  const byId = new Map(projects.data.map((p) => [p.id, p]));
  const monitorById = new Map((monitors.data || []).map((m) => [m.id, m]));
  const alertRows = (alerts.data || []).map((a) => {
    const m = monitorById.get(a.monitor_id);
    return { ...a, url: m?.url || null, project_id: m?.project_id || null, project_name: byId.get(m?.project_id)?.name || null };
  });

  return Response.json({
    credits: creditsView(credit.data),
    limits,
    projects: projects.data
      .map((p) => ({ ...p, snapshot_count: count.get(p.id) || 0, latest: latest.get(p.id) || null }))
      .sort((a, b) => new Date(b.latest?.created_at || b.created_at) - new Date(a.latest?.created_at || a.created_at))
      .slice(0, 6),
    project_total: projects.data.length,
    runs: runs.error ? [] : runs.data || [],
    monitors: monitorSummary(monitors.data || [], alertRows),
    jobs: jobsSummary({
      retheme, guardCheck, debt, brief,
      groups: [...(groups.error ? [] : groups.data || []), ...(watchlists.error ? [] : (watchlists.data || []).map((w) => ({ id: w.id, last_digest_at: null })))],
    }),
  }, { headers: { 'cache-control': 'no-store' } });
}
