// The PDF of a report, for someone who has already entered the password.

import { renderReportHtml, pdfFooterHtml } from '../../../../../lib/agency/render.js';
import { renderBrandPdf } from '../../../../../lib/pdf.js';
import { reportFromCookie, gone, tokenHash } from '../../../../../lib/agency/public-report.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request, { params }) {
  const { token } = await params;
  if (!tokenHash(token)) return gone();
  const report = await reportFromCookie(request, token);
  if (!report) return Response.redirect(new URL(`/api/r/${token}`, request.url), 303);
  const body = renderReportHtml(report.data, report.brand, { title: report.title, clientName: report.client_name, expiresAt: report.expires_at });
  try {
    const pdf = await renderBrandPdf(body, report.data?.project?.host || 'report', { trusted: true, footerHtml: pdfFooterHtml(report.brand) });
    const name = String(report.title || 'report').replace(/[^\w.-]+/g, '-').slice(0, 60) || 'report';
    return new Response(pdf, { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="${name}.pdf"`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  } catch (err) {
    console.error('[agency] report pdf failed', err?.message);
    return Response.json({ error: 'Could not make the PDF. Try again.' }, { status: 502 });
  }
}
