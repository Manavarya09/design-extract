// GET    /api/agency/reports/:id   the report, with its share links
// DELETE /api/agency/reports/:id   delete it (its links die with it)

import { requireAgency, ownedReport, listLinks } from '../../../../../lib/agency/service.js';
import { fail, dbFailure } from '../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const ctx = await requireAgency(request, 'white_label');
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const report = await ownedReport(ctx.db, ctx.user, id);
  if (!report) return fail(404, 'not_found', 'Report not found.');
  const links = await listLinks(ctx.db, ctx.user, report.id);
  return links.response || Response.json({ report, links: links.links });
}

export async function DELETE(request, { params }) {
  const ctx = await requireAgency(request, 'white_label');
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const report = await ownedReport(ctx.db, ctx.user, id, 'id');
  if (!report) return fail(404, 'not_found', 'Report not found.');
  const { error } = await ctx.db.from('reports').delete().eq('id', report.id).eq('user_id', ctx.user.id);
  if (error) return dbFailure(error, 'delete report');
  return Response.json({ ok: true });
}
