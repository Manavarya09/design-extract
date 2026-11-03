// GET /api/debt/reports[?project=<id>][&host=<host>][&limit=60]
//   The caller's score history, newest first, without the full reports. This is
//   what the trend chart reads. History is Pro; a lapsed Pro account can still
//   read what it saved.

import { requireUser } from '../../../../lib/vault/core.js';
import { projectAccess } from '../../../../lib/workspace/access.js';
import { LIST_COLUMNS, fail } from '../../../../lib/debt/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { user, db } = auth;
  const params = new URL(request.url).searchParams;
  const limit = Math.min(Math.max(parseInt(params.get('limit'), 10) || 60, 1), 200);

  let q = db.from('debt_report_list').select(LIST_COLUMNS).eq('user_id', user.id).order('created_at', { ascending: false }).limit(limit);
  if (params.get('project')) {
    const access = await projectAccess(db, user, params.get('project'));
    if (access instanceof Response) return access;
    q = q.eq('project_id', access.project.id);
  }
  if (params.get('host')) q = q.eq('host', String(params.get('host')).slice(0, 255));
  const { data, error } = await q;
  if (error) {
    console.error('[debt] list failed', error.message);
    return fail(500, 'debt_error', 'Could not load your history. Try again in a minute.');
  }
  return Response.json({ reports: data || [] }, { headers: { 'cache-control': 'no-store' } });
}
