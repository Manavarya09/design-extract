// GET /api/log/listed  - verified, listed changelogs for the /log directory.

import { db, unavailable } from '../../../../lib/changelog/http.js';
import { listListed } from '../../../../lib/changelog/publish.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const client = db();
  if (!client) return unavailable();
  const logs = await listListed(client);
  return Response.json(
    { logs },
    { headers: { 'cache-control': 'public, max-age=60, s-maxage=600, stale-while-revalidate=3600', 'access-control-allow-origin': '*' } },
  );
}
