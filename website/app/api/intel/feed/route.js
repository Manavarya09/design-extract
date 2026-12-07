// GET /api/intel/feed?watchlist=<id>&category=&severity=&competitor=&before=&limit=
// Confirmed changes, newest first, with filters. Only watchlists in a
// workspace you belong to now.

import { fail, ok, requireUser } from '../../../../lib/compete/route-helpers.js';
import { changeView, parseFeedQuery, watchlistFor } from '../../../../lib/intel/api.js';
import { whatLine } from '../../../../lib/intel/copy.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const url = new URL(request.url);
  const found = await watchlistFor(auth.db, auth.user.id, url.searchParams.get('watchlist'));
  if (!found) return fail({ status: 404, code: 'not_found', error: 'That watchlist was not found.' });
  const f = parseFeedQuery(url.searchParams);
  let q = auth.db.from('intel_changes').select('*').eq('watchlist_id', found.watchlist.id);
  if (f.category) q = q.eq('category', f.category);
  if (f.severity) q = q.eq('severity', f.severity);
  if (f.competitor) q = q.eq('competitor_id', f.competitor);
  if (f.before) q = q.lt('confirmed_at', f.before);
  const [{ data, error }, comps] = await Promise.all([
    q.order('confirmed_at', { ascending: false }).limit(f.limit),
    auth.db.from('intel_competitors').select('id, name, host, role').eq('watchlist_id', found.watchlist.id),
  ]);
  if (error) return fail({ status: 500, code: 'server_error', error: 'Could not load the feed.' });
  const names = new Map((comps.data || []).map((c) => [c.id, c.name]));
  const items = (data || []).map((x) => {
    const v = changeView(x, names);
    return { ...v, line: whatLine({ ...x, from: x.from_value, to: x.to_value }, v.competitor || 'They') };
  });
  return ok({ items, competitors: comps.data || [], next: items.length === f.limit ? items[items.length - 1].confirmed_at : null });
}
