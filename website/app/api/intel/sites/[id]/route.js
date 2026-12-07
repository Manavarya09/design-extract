// DELETE /api/intel/sites/:id  stop watching a site (editor and up). Its
// captures and changes go with it; briefs already sent keep their copy.

import { fail, ok, requireUser } from '../../../../../lib/compete/route-helpers.js';
import { canEdit, isUuid, watchlistFor } from '../../../../../lib/intel/api.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const notFound = fail({ status: 404, code: 'not_found', error: 'That site was not found.' });
  if (!isUuid(id)) return notFound;
  const { data: site } = await auth.db.from('intel_competitors').select('id, watchlist_id').eq('id', id).maybeSingle();
  if (!site) return notFound;
  const found = await watchlistFor(auth.db, auth.user.id, site.watchlist_id);
  if (!found) return notFound;
  if (!canEdit(found.role)) return fail({ status: 403, code: 'forbidden', error: 'Viewers cannot remove sites.' });
  const { error } = await auth.db.from('intel_competitors').delete().eq('id', id);
  if (error) return fail({ status: 500, code: 'server_error', error: 'Could not remove it.' });
  return ok({ ok: true });
}
