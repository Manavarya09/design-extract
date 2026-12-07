// GET /api/intel/briefs?watchlist=<id>  the watchlist's briefs, newest first (members only)

import { fail, ok, requireUser } from '../../../../lib/compete/route-helpers.js';
import { watchlistFor } from '../../../../lib/intel/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const found = await watchlistFor(auth.db, auth.user.id, new URL(request.url).searchParams.get('watchlist'));
  if (!found) return fail({ status: 404, code: 'not_found', error: 'That watchlist was not found.' });
  const { data, error } = await auth.db.from('intel_briefs').select('id, week, title, change_count, public, created_at, cost_usd, model')
    .eq('watchlist_id', found.watchlist.id).order('created_at', { ascending: false }).limit(52);
  if (error) return fail({ status: 500, code: 'server_error', error: 'Could not load the briefs.' });
  return ok({ briefs: data || [] });
}
