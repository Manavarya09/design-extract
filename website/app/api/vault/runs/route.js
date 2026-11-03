// GET /api/vault/runs?limit=30&before=<run id>  your extraction history, newest
// first, each run with the project and snapshot it produced (if any).
// Page through it by passing the last id you got as `before`.

import { dbFailure, fail, requireUser } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  const sp = new URL(request.url).searchParams;
  const limit = Math.min(Math.max(parseInt(sp.get('limit') || '30', 10) || 30, 1), 100);
  const beforeRaw = sp.get('before');
  if (beforeRaw && !/^\d{1,15}$/.test(beforeRaw)) return fail(400, 'bad_request', 'Bad paging value.');

  // One extra row says whether there is another page.
  const { data, error } = await auth.db.rpc('run_history', {
    p_user: auth.user.id, p_limit: Math.min(limit + 1, 100), p_before: beforeRaw ? Number(beforeRaw) : null,
  });
  if (error) return dbFailure(error, 'run_history');
  const rows = data || [];
  const more = rows.length > limit;
  return Response.json({ runs: rows.slice(0, limit), more }, { headers: { 'cache-control': 'no-store' } });
}
