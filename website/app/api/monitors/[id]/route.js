// GET    /api/monitors/:id  one monitor with its last 20 checks
// PATCH  /api/monitors/:id  { status, interval_hours, min_severity, notify_email }
// DELETE /api/monitors/:id
// POST   /api/monitors/:id  { action: 'pause' | 'resume' | 'delete' } or the PATCH body.
//        POST is there because the site's CORS layer (proxy.js) only allows
//        GET and POST today; the page uses it.

import { accountsConfigured, adminClient, getUser } from '../../../../lib/account.js';
import { workspaceRole } from '../../../../lib/workspace/access.js';
import { isUuid, parseUpdateBody, mapMonitorError, publicMonitor } from '../../../../lib/monitors-api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function fail({ status, code, error }) {
  return Response.json({ error, code }, { status });
}

async function context(request, params) {
  if (!accountsConfigured()) return { res: fail({ status: 503, code: 'accounts_unavailable', error: 'Monitoring is unavailable right now.' }) };
  const user = await getUser(request);
  if (!user) return { res: fail({ status: 401, code: 'sign_in', error: 'Sign in to manage monitors.' }) };
  const { id } = await params;
  if (!isUuid(id)) return { res: fail({ status: 404, code: 'not_found', error: 'That monitor was not found.' }) };
  return { user, id };
}

async function remove(user, id) {
  const { error } = await adminClient().rpc('delete_monitor', { p_user: user.id, p_id: id });
  if (error) return fail(mapMonitorError(error.message));
  return Response.json({ ok: true });
}

async function update(user, id, body) {
  const parsed = parseUpdateBody(body);
  if (!parsed.ok) return fail({ status: 400, ...parsed });
  const v = parsed.value;
  if (v.delete) return remove(user, id);

  const { data, error } = await adminClient().rpc('update_monitor', {
    p_user: user.id, p_id: id,
    p_status: v.status ?? null, p_interval_hours: v.intervalHours ?? null,
    p_min_severity: v.minSeverity ?? null, p_notify_email: v.notifyEmail ?? null,
  });
  if (error) {
    const limits = { plan: 'pro', max_monitors: 1 };
    // A downgraded account that tries to resume lands here: tell it why.
    if (/monitor_limit/.test(error.message)) {
      const { data: m } = await adminClient().from('monitors').select('workspace_id').eq('id', id).maybeSingle();
      const { data: l } = await adminClient().rpc('monitor_limits', { p_user: user.id, p_workspace: m?.workspace_id ?? null });
      Object.assign(limits, Array.isArray(l) ? l[0] : l);
    }
    return fail(mapMonitorError(error.message, limits));
  }
  return Response.json({ monitor: publicMonitor(data) });
}

export async function GET(request, { params }) {
  const c = await context(request, params);
  if (c.res) return c.res;
  const db = adminClient();
  const { data: monitor } = await db.from('monitors').select('*').eq('id', c.id).maybeSingle();
  if (!monitor || !(await workspaceRole(db, c.user.id, monitor.workspace_id))) return fail(mapMonitorError('monitor_not_found'));
  const { data: checks } = await db.from('monitor_checks')
    .select('id, checked_at, outcome, drift_score, snapshot_id, note')
    .eq('monitor_id', c.id).order('checked_at', { ascending: false }).limit(20);
  return Response.json({ monitor: publicMonitor(monitor), checks: checks || [] }, { headers: { 'cache-control': 'no-store' } });
}

export async function PATCH(request, { params }) {
  const c = await context(request, params);
  if (c.res) return c.res;
  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  return update(c.user, c.id, body);
}

export async function POST(request, { params }) {
  const c = await context(request, params);
  if (c.res) return c.res;
  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  return update(c.user, c.id, body);
}

export async function DELETE(request, { params }) {
  const c = await context(request, params);
  if (c.res) return c.res;
  return remove(c.user, c.id);
}
