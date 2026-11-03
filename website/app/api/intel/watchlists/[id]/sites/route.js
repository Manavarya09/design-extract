// POST /api/intel/watchlists/:id/sites  { url, role?: 'competitor' | 'own', name? }  add a site (editor and up)
// The plan's competitor cap is checked in add_intel_site() under a workspace lock.

import { assertPublicUrl } from '../../../../../../lib/vault/guard.js';
import { fail, ok, requireUser } from '../../../../../../lib/compete/route-helpers.js';
import { canEdit, mapIntelError, siteOrigin, watchlistFor } from '../../../../../../lib/intel/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const found = await watchlistFor(auth.db, auth.user.id, id);
  if (!found) return fail({ status: 404, code: 'not_found', error: 'That watchlist was not found.' });
  if (!canEdit(found.role)) return fail({ status: 403, code: 'forbidden', error: 'Viewers cannot add sites.' });
  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  const site = siteOrigin(body?.url);
  if (!site) return fail({ status: 400, code: 'bad_url', error: 'That is not a web address.' });
  const role = body?.role === 'own' ? 'own' : 'competitor';
  const check = await assertPublicUrl(site.origin);
  if (!check.ok) return fail({ status: 400, code: 'bad_url', error: `${site.host}: ${check.reason || 'that address cannot be watched.'}` });
  const { data, error } = await auth.db.rpc('add_intel_site', {
    p_user: auth.user.id, p_watchlist: id, p_url: site.origin, p_host: site.host, p_name: typeof body?.name === 'string' ? body.name : null, p_role: role,
  });
  if (error) {
    const m = mapIntelError(error);
    if (m.status >= 500) console.error('[intel] add site failed', error.message);
    return fail(m);
  }
  return ok({ id: data, host: site.host, role }, 201);
}
