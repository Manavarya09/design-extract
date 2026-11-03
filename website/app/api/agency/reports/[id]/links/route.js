// POST /api/agency/reports/:id/links   { password, expires_in_days?, label? }
// The link's address is returned once. Only its hash is stored.

import { requireAgency, ownedReport, createLink, readJson } from '../../../../../../lib/agency/service.js';
import { fail } from '../../../../../../lib/vault/core.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function publicBase(request) {
  return (process.env.SITE_API_URL || process.env.NEXT_PUBLIC_API_BASE || new URL(request.url).origin).replace(/\/$/, '');
}

export async function POST(request, { params }) {
  const ctx = await requireAgency(request, 'white_label');
  if (ctx instanceof Response) return ctx;
  const { id } = await params;
  const report = await ownedReport(ctx.db, ctx.user, id, 'id');
  if (!report) return fail(404, 'not_found', 'Report not found.');
  const body = await readJson(request);
  if (!body) return fail(400, 'bad_request', 'Invalid JSON body.');
  const out = await createLink(ctx.db, ctx.user, report, body);
  if (out.response) return out.response;
  return Response.json({ link: out.link, url: `${publicBase(request)}/api/r/${out.token}` }, { status: 201 });
}
