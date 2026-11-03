// POST /api/ds/[ref]/unlock  { password }
//
// Checks a site's password. Attempts are counted in the database before the
// password is compared: five per 15 minutes, then a 15 minute lock. A correct
// password returns { access }, which the page sends back as X-DS-Access.

import { db, failure, notFound, unavailable } from '../../../../../lib/dssite/http.js';
import { unlockSite } from '../../../../../lib/dssite/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const { ref } = await params;
  const client = db();
  if (!client) return unavailable();
  const body = await request.json().catch(() => null);
  if (!body || typeof body.password !== 'string' || body.password.length > 256) {
    return Response.json({ error: 'password is required.', code: 'bad_request' }, { status: 400 });
  }
  try {
    const { token } = await unlockSite(client, ref, body.password);
    return Response.json({ access: token }, { headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
  } catch (err) {
    if (err?.code === 'not_found') return notFound();
    const res = failure(err);
    res.headers.set('cache-control', 'no-store');
    res.headers.set('access-control-allow-origin', '*');
    return res;
  }
}
