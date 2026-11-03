// GET    /api/debt/reports/:id   one full report (the report page reads this)
// DELETE /api/debt/reports/:id   remove it from the history

import { requireUser } from '../../../../../lib/vault/core.js';
import { fail, ownedReport } from '../../../../../lib/debt/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const row = await ownedReport(auth.db, auth.user, id);
  if (!row) return fail(404, 'not_found', 'Report not found.');
  return Response.json({ report: row }, { headers: { 'cache-control': 'no-store' } });
}

export async function DELETE(request, { params }) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const row = await ownedReport(auth.db, auth.user, id);
  if (!row) return fail(404, 'not_found', 'Report not found.');
  const { error } = await auth.db.from('debt_reports').delete().eq('id', row.id).eq('user_id', auth.user.id);
  if (error) return fail(500, 'debt_error', 'Could not delete the report.');
  return Response.json({ ok: true });
}
