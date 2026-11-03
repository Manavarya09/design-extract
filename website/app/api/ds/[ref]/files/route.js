// GET /api/ds/[ref]/files?v=<n>
//
// The tokens in every format for the version a visitor is viewing, as
// { files: { name: text } }. Behind the same password gate as the pages.

import { accessFrom, db, failure, notFound, publicHeaders, unavailable } from '../../../../../lib/dssite/http.js';
import { getPublicFiles } from '../../../../../lib/dssite/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { ref } = await params;
  const client = db();
  if (!client) return unavailable();
  const q = new URL(request.url).searchParams;
  try {
    const found = await getPublicFiles(client, ref, { n: q.get('v'), asOf: q.get('asOf'), access: accessFrom(request) });
    if (!found) return notFound();
    if (!found.files) return Response.json({ error: 'This site needs a password.', code: 'locked' }, { status: 401, headers: publicHeaders(found.site) });
    return new Response(JSON.stringify({ files: found.files }), { headers: publicHeaders(found.site, 'application/json; charset=utf-8') });
  } catch (err) {
    return failure(err);
  }
}
