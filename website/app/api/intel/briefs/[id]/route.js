// GET   /api/intel/briefs/:id   one brief: to members of its workspace, or to
//                               anyone when its owner turned the share link on
// PATCH /api/intel/briefs/:id   { public: true | false }  share by link (editor and up)
//
// A shared brief of an Agency workspace carries the agency's brand
// (white-label); the data was stored with it when the brief was made.

import { accountsConfigured, adminClient, getUser } from '../../../../../lib/account.js';
import { fail, ok, requireUser } from '../../../../../lib/compete/route-helpers.js';
import { canEdit, isBriefId } from '../../../../../lib/intel/api.js';
import { shotUrlFor } from '../../../../../lib/intel/brief.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const notFound = () => fail({ status: 404, code: 'not_found', error: 'That brief was not found, or its link was turned off.' });

export async function GET(request, { params }) {
  const { id } = await params;
  if (!isBriefId(id)) return notFound();
  if (!accountsConfigured()) return fail({ status: 503, code: 'accounts_unavailable', error: 'Briefs are unavailable right now.' });
  const db = adminClient();
  const { data: row } = await db.from('intel_briefs').select('id, workspace_id, watchlist_id, data, public, created_at').eq('id', id).maybeSingle();
  if (!row) return notFound();
  let role = null;
  const user = await getUser(request).catch(() => null);
  if (user) role = (await db.rpc('member_role', { p_ws: row.workspace_id, p_user: user.id })).data || null;
  if (!role && !row.public) return notFound();
  const secret = process.env.INTEL_SHOT_SECRET || process.env.WORKER_HMAC_SECRET || '';
  const apiBase = (process.env.API_PUBLIC_URL || '').replace(/\/$/, '') || new URL(request.url).origin;
  const shot = secret ? shotUrlFor(apiBase, secret) : null;
  const brief = row.data;
  for (const item of brief.lead || []) {
    item.shot_urls = shot ? { before: item.shots?.before ? shot(item.change_id, 'before') : null, after: item.shots?.after ? shot(item.change_id, 'after') : null } : {};
  }
  return ok({ brief, public: row.public, can_share: canEdit(role), member: !!role });
}

export async function PATCH(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  if (!isBriefId(id)) return notFound();
  const { data: row } = await auth.db.from('intel_briefs').select('id, workspace_id').eq('id', id).maybeSingle();
  if (!row) return notFound();
  const { data: role } = await auth.db.rpc('member_role', { p_ws: row.workspace_id, p_user: auth.user.id });
  if (!role) return notFound();
  if (!canEdit(role)) return fail({ status: 403, code: 'forbidden', error: 'Viewers cannot share briefs.' });
  let body;
  try { body = await request.json(); } catch { return fail({ status: 400, code: 'bad_request', error: 'Invalid JSON body.' }); }
  const { error } = await auth.db.from('intel_briefs').update({ public: body?.public === true }).eq('id', id);
  if (error) return fail({ status: 500, code: 'server_error', error: 'Could not change the link.' });
  return ok({ public: body?.public === true });
}
