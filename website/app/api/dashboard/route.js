// GET /api/dashboard[?workspace=<id>]  everything the signed-in home shows, in
// one call: credits, projects (with their newest snapshot), recent runs,
// monitors and the latest alerts, the status of the three jobs
// (lib/dashboard/jobs.js), this month's allowances for the workspace you are
// working in (lib/dashboard/allowances.js), the latest re-theme pull requests
// and Brand Guard checks, and whether AI is set up on this server.
// Read-only; no credit is spent.

import {
  SNAPSHOT_LIST_COLUMNS, dbFailure, readLimits, requireUser,
} from '../../../lib/vault/core.js';
import { creditsView, monitorSummary } from '../../../lib/dashboard/summary.js';
import { jobsSummary } from '../../../lib/dashboard/jobs.js';
import { allowancesView, recentChecks, recentRethemes } from '../../../lib/dashboard/allowances.js';
import { aiConfigured } from '../../../lib/ai/provider.js';

// The newest row of a job table, or null when the table or row is missing.
// The re-theme, Guard and intel tables belong to those jobs and may not exist.
async function newest(q, n = 1) {
  try {
    const { data, error } = await q.order('created_at', { ascending: false }).limit(n);
    if (error) return n === 1 ? null : [];
    return n === 1 ? data?.[0] || null : data || [];
  } catch {
    return n === 1 ? null : [];
  }
}

// An RPC's data, or the fallback when it (or its table) is missing.
async function rpcOr(db, name, args, fallback) {
  try {
    const { data, error } = await db.rpc(name, args);
    return error ? fallback : data ?? fallback;
  } catch {
    return fallback;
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

  // The allowances are the current workspace's (the switcher), else your own.
  const asked = new URL(request.url).searchParams.get('workspace');
  const current = asked && ws.includes(asked) ? asked : personal || ws[0] || null;

  const [credit, projects, snaps, runs, monitors, alerts, limits, rethemes, guardChecks, debt, brief, groups, watchlists, features, rethemesUsed, prChecks] = await Promise.all([
    db.from('credit_status').select('*').eq('user_id', user.id).maybeSingle(),
    db.from('projects').select('id, name, root_url, created_at, workspace_id').in('workspace_id', ws).order('created_at', { ascending: true }),
    db.from('snapshots').select(SNAPSHOT_LIST_COLUMNS).in('workspace_id', ws).order('created_at', { ascending: false }).limit(300),
    db.rpc('run_history', { p_user: user.id, p_limit: 8, p_before: null }),
    db.from('monitors').select('id, project_id, url, status').in('workspace_id', ws),
    db.from('alerts').select('id, monitor_id, from_snapshot, to_snapshot, severity, summary, created_at')
      .in('workspace_id', ws).order('created_at', { ascending: false }).limit(5),
    readLimits(db, user),
    newest(db.from('retheme_jobs').select('title, source_host, repo, pr_number, pr_url, status, brand_score, created_at').eq('user_id', user.id).not('pr_url', 'is', null), 3),
    newest(db.from('guard_checks').select('repo, pr_number, conclusion, score, flagged, created_at').in('workspace_id', ws).eq('kind', 'check'), 4),
    newest(db.from('debt_report_list').select('host, score, created_at').eq('user_id', user.id)),
    // Briefs of the workspaces the user is in now, whoever the watchlist belongs to.
    newest(db.from('intel_briefs').select('id, title, url, change_count, created_at').in('workspace_id', ws)),
    db.from('compete_groups').select('id, last_digest_at').eq('user_id', user.id),
    db.from('intel_watchlists').select('id').in('workspace_id', ws),
    current ? rpcOr(db, 'plan_features', { p_user: user.id, p_workspace: current }, null) : null,
    current ? rpcOr(db, 'retheme_used', { p_workspace: current }, 0) : 0,
    current ? rpcOr(db, 'guard_usage_for', { p_ws: current }, null) : null,
  ]);
  // Competitors watched by Market Intel in this workspace (your own site does
  // not count, lib/intel/plan.js), the number the monthly allowance limits.
  let competitors = 0;
  if (current) {
    try {
      const { count, error } = await db.from('intel_competitors').select('id', { count: 'exact', head: true }).eq('workspace_id', current).eq('role', 'competitor');
      if (!error) competitors = count || 0;
    } catch { /* the table is missing on an older database */ }
  }
  const retheme = rethemes[0] || null;
  const guardCheck = guardChecks[0] || null;
  const creditsNow = creditsView(credit.data);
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
    credits: creditsNow,
    limits,
    workspace_id: current,
    plan: features?.plan || creditsNow?.plan || 'free',
    allowances: allowancesView({
      plan: features?.plan || creditsNow?.plan || 'free', rethemesUsed, prChecks, competitors, credits: creditsNow,
    }),
    rethemes: recentRethemes(rethemes),
    guard_checks: recentChecks(guardChecks),
    ai: aiConfigured(process.env),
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
