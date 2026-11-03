// A client's view of a report. GET asks for the password (or shows the report if
// the access cookie is still good); POST checks the password.

import { renderReportHtml, renderGateHtml, esc } from '../../../../lib/agency/render.js';
import { html, reportFromCookie, attempt, gone, tokenHash } from '../../../../lib/agency/public-report.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function page(report, token) {
  const body = renderReportHtml(report.data, report.brand, { title: report.title, clientName: report.client_name, expiresAt: report.expires_at });
  const bar = `<p style="text-align:center;font:14px sans-serif;margin:12px"><a href="/api/r/${esc(token)}/pdf">Download as PDF</a></p>`;
  return body.replace('<body>', `<body>${bar}`);
}

export async function GET(request, { params }) {
  const { token } = await params;
  if (!tokenHash(token)) return gone();
  const report = await reportFromCookie(request, token);
  return report ? html(page(report, token)) : html(renderGateHtml());
}

export async function POST(request, { params }) {
  const { token } = await params;
  let password = '';
  try { password = String((await request.formData()).get('password') || ''); } catch { /* empty */ }
  const out = await attempt(request, token, password);
  if (out.response) return out.response;
  return html(page(out.report, token), 200, { 'set-cookie': out.cookie });
}
