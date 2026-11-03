// GET    /api/intel/watchlists/:id   the watchlist, its sites, its briefs and the workspace's limits
// PATCH  /api/intel/watchlists/:id   { name?, brief_email?, brief_slack?, instant_alerts? }  (editor and up)
// DELETE /api/intel/watchlists/:id   delete it with its sites, captures, changes and briefs (editor and up)

import { fail, ok, requireUser } from '../../../../../lib/compete/route-helpers.js';
import { canEdit, competitorView, parseUpdateWatchlist, watchlistFor } from '../../../../../lib/intel/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const notFound = () => fail({ status: 404, code: 'not_found', error: 'That watchlist was not found.' });

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const found = await watchlistFor(auth.db, auth.user.id, id);
  if (!found) return notFound();
  const { watchlist, role } = found;
  const [comps, briefs, limits] = await Promise.all([
    auth.db.from('intel_competitors').select('*').eq('watchlist_id', id).order('created_at'),
    auth.db.from('intel_briefs').select('id, week, title, change_count, public, created_at, cost_usd').eq('watchlist_id', id).order('created_at', { ascending: false }).limit(12),
    auth.db.rpc('intel_limits', { p_ws: watchlist.workspace_id }),
  ]);
  return ok({
    watchlist: { ...watchlist, role },
    sites: (comps.data || []).map(competitorView),
    briefs: briefs.data || [],
    limits: limits.data || null,
  });
}

export async function PATCH(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const found = await watchlistFor(auth.db, auth.user.id, id);
  if (!found) return notFound();
  if (!canEdit(found.role)) return fail({ status: 403, code: 'forbidden', error: 'Viewers cannot change a watchlist.' });
  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  const p = parseUpdateWatchlist(body);
  if (!p.ok) return fail({ status: 400, code: p.code, error: p.error });
  const { error } = await auth.db.from('intel_watchlists').update(p.value).eq('id', id);
  if (error) return fail({ status: 500, code: 'server_error', error: 'Could not save that.' });
  return ok({ ok: true });
}

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const found = await watchlistFor(auth.db, auth.user.id, id);
  if (!found) return notFound();
  if (!canEdit(found.role)) return fail({ status: 403, code: 'forbidden', error: 'Viewers cannot delete a watchlist.' });
  const { error } = await auth.db.from('intel_watchlists').delete().eq('id', id);
  if (error) return fail({ status: 500, code: 'server_error', error: 'Could not delete it.' });
  return ok({ ok: true });
}
