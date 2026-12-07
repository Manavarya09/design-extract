// GET  /api/monitors[?workspace=<id>]  a workspace's monitors (your personal one by default), its projects, what its plan allows and your role
// POST /api/monitors  add a monitor { url, interval_hours, project_id | project_name, min_severity, workspace_id? }
//
// Writes go through create_monitor() in Postgres, which enforces the plan's
// monitor limit and minimum interval under a lock. The worker (website/worker)
// runs the checks.

import { accountsConfigured, adminClient, getUser } from '../../../lib/account.js';
import { resolveWorkspace } from '../../../lib/workspace/access.js';
import { assertPublicCompat, parseCreateBody, mapMonitorError, publicMonitor } from '../../../lib/monitors-api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function fail({ status, code, error }) {
  return Response.json({ error, code }, { status });
}

async function limitsFor(userId, workspaceId) {
  const { data } = await adminClient().rpc('monitor_limits', { p_user: userId, p_workspace: workspaceId });
  const row = Array.isArray(data) ? data[0] : data;
  return row || { plan: 'free', max_monitors: 0, min_interval_hours: 0, monitors: 0 };
}

export async function GET(request) {
  if (!accountsConfigured()) return fail({ status: 503, code: 'accounts_unavailable', error: 'Monitoring is unavailable right now.' });
  const user = await getUser(request);
  if (!user) return fail({ status: 401, code: 'sign_in', error: 'Sign in to see your monitors.' });

  const db = adminClient();
  const ws = await resolveWorkspace(db, user, new URL(request.url).searchParams.get('workspace'));
  if (ws instanceof Response) return ws;
  const [monitors, projects, limits] = await Promise.all([
    db.from('monitors').select('*').eq('workspace_id', ws.workspaceId).order('created_at', { ascending: false }),
    db.from('projects').select('id, name, root_url').eq('workspace_id', ws.workspaceId).order('name'),
    limitsFor(user.id, ws.workspaceId),
  ]);
  if (monitors.error) return fail(mapMonitorError(monitors.error.message));

  // The newest check of each monitor, for the "last checked" line.
  const ids = (monitors.data || []).map((m) => m.id);
  const latest = new Map();
  if (ids.length) {
    const { data } = await db.from('monitor_checks').select('monitor_id, checked_at, outcome, note, drift_score')
      .in('monitor_id', ids).order('checked_at', { ascending: false }).limit(Math.min(ids.length * 5, 200));
    for (const c of data || []) if (!latest.has(c.monitor_id)) latest.set(c.monitor_id, c);
  }
  return Response.json({
    monitors: (monitors.data || []).map((m) => publicMonitor(m, latest.get(m.id) || null)),
    projects: projects.data || [],
    limits,
    workspace: { id: ws.workspaceId, role: ws.role },
  }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request) {
  if (!accountsConfigured()) return fail({ status: 503, code: 'accounts_unavailable', error: 'Monitoring is unavailable right now.' });
  const user = await getUser(request);
  if (!user) return fail({ status: 401, code: 'sign_in', error: 'Sign in to add a monitor.' });

  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  const parsed = parseCreateBody(body);
  if (!parsed.ok) return fail({ status: 400, ...parsed });
  const { url, intervalHours, minSeverity, projectId, projectName } = parsed.value;

  // Checked again at every run by the worker; this just refuses bad input early.
  const safe = await assertPublicCompat(url);
  if (!safe.ok) return fail({ status: safe.status || 400, code: 'bad_url', error: safe.reason || 'That address cannot be monitored.' });

  const db = adminClient();
  // Without a project id the project is made, so the workspace is named here;
  // with one, create_monitor finds the workspace from the project.
  let requested = body?.workspace_id;
  if (projectId) {
    const { data: pr } = await db.from('projects').select('workspace_id').eq('id', projectId).maybeSingle();
    requested = pr?.workspace_id ?? requested;
  }
  const ws = await resolveWorkspace(db, user, requested, 'monitor.manage');
  if (ws instanceof Response) return ws;
  const limits = await limitsFor(user.id, ws.workspaceId);
  if (limits.max_monitors <= 0) return fail(mapMonitorError('monitor_limit', limits));

  let project = projectId;
  if (!project) {
    const host = new URL(safe.url).hostname.replace(/^www\./, '');
    const { data, error } = await db.rpc('create_project', {
      p_user: user.id, p_name: projectName || host, p_root_url: new URL(safe.url).origin, p_workspace: ws.workspaceId,
    });
    if (error) return fail(mapMonitorError(error.message, limits));
    project = data;
  }

  const { data, error } = await db.rpc('create_monitor', {
    p_user: user.id, p_project: project, p_url: safe.url, p_interval_hours: intervalHours, p_min_severity: minSeverity,
  });
  if (error) {
    if (!/monitor_exists|duplicate key|monitors_user_project_url|monitor_limit|interval_too_short|bad_interval|project_not_found/.test(error.message)) {
      console.error('[monitors] create failed', error.message);
    }
    return fail(mapMonitorError(error.message, limits));
  }
  return Response.json({ id: data }, { status: 201 });
}
