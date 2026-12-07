// GET  /api/agency/reports   your reports, newest first
// POST /api/agency/reports   { project_id, title?, client_name? }  build one from the project's snapshots

import { requireAgency, listReports, createReport, readJson } from '../../../../lib/agency/service.js';
import { fail } from '../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ctx = await requireAgency(request, 'white_label');
  if (ctx instanceof Response) return ctx;
  const out = await listReports(ctx.db, ctx.user);
  return out.response || Response.json({ reports: out.reports });
}

export async function POST(request) {
  const ctx = await requireAgency(request, 'white_label');
  if (ctx instanceof Response) return ctx;
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const out = await createReport(ctx.db, ctx.user, body);
  return out.response || Response.json({ report: out.report }, { status: 201 });
}
