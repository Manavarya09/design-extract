// GET    /api/compete/groups/:id   the comparison: side by side, who changed what this week, trends
// PATCH  /api/compete/groups/:id   { name?, digest_enabled?, add_competitor?, remove_site? }
// DELETE /api/compete/groups/:id   delete the group, its monitors and its snapshots

import { assertPublicUrl } from '../../../../../lib/vault/guard.js';
import { loadGroup } from '../../../../../lib/compete/load.js';
import { isUuid, parseUpdateGroup } from '../../../../../lib/compete/input.js';
import { dbFailure, fail, ok, requireUser } from '../../../../../lib/compete/route-helpers.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const notFound = () => fail({ status: 404, code: 'not_found', error: 'That watch group was not found.' });

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isUuid(id)) return notFound();
  try {
    const now = Date.now();
    const loaded = await loadGroup(auth.db, id, { userId: auth.user.id, now });
    if (!loaded) return notFound();
    const { user_id, ...group } = loaded.group;
    return ok({ group, sites: loaded.sites, comparison: loaded.comparison, now });
  } catch (err) {
    return dbFailure(err, 'load group');
  }
}

export async function PATCH(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isUuid(id)) return notFound();

  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  const parsed = parseUpdateGroup(body);
  if (!parsed.ok) return fail({ status: 400, code: parsed.code, error: parsed.error });
  const v = parsed.value;
  const { user, db } = auth;

  const own = await db.from('compete_groups').select('id').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (own.error) return dbFailure(own.error, 'find group');
  if (!own.data) return notFound();

  if (v.addCompetitor) {
    const check = await assertPublicUrl(v.addCompetitor);
    if (!check.ok) return fail({ status: check.status || 400, code: 'bad_url', error: check.reason || 'That address cannot be watched.' });
    const { error } = await db.rpc('add_compete_site', { p_user: user.id, p_group: id, p_url: check.url, p_role: 'competitor' });
    if (error) return dbFailure(error, 'add site');
  }
  if (v.removeSite) {
    const { error } = await db.rpc('remove_compete_site', { p_user: user.id, p_site: v.removeSite });
    if (error) return dbFailure(error, 'remove site');
  }
  const patch = {
    ...(v.name !== undefined && { name: v.name }),
    ...(v.digestEnabled !== undefined && { digest_enabled: v.digestEnabled }),
  };
  if (Object.keys(patch).length) {
    const { error } = await db.from('compete_groups').update(patch).eq('id', id).eq('user_id', user.id);
    if (error) return dbFailure(error, 'update group');
  }
  return ok({ ok: true });
}

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isUuid(id)) return notFound();
  const { data, error } = await auth.db.rpc('delete_compete_group', { p_user: auth.user.id, p_group: id });
  if (error) return dbFailure(error, 'delete group');
  return data ? ok({ deleted: true }) : notFound();
}
