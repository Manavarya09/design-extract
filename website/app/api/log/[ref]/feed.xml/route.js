// GET /api/log/[ref]/feed.xml  - Atom feed of a changelog.

import { apiOrigin, db, notFound, publicHeaders, SITE_ORIGIN, unavailable } from '../../../../../lib/changelog/http.js';
import { atomFeed } from '../../../../../lib/changelog/feeds.js';
import { getPublicLog } from '../../../../../lib/changelog/publish.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { ref } = await params;
  const client = db();
  if (!client) return unavailable();
  const found = await getPublicLog(client, ref, { limit: 50 });
  if (!found) return notFound();
  const xml = atomFeed(found.log, found.entries, {
    page: `${SITE_ORIGIN}/log/${ref}`,
    self: `${apiOrigin(request)}/api/log/${ref}/feed.xml`,
  });
  return new Response(xml, { headers: publicHeaders(found.log, 'application/atom+xml; charset=utf-8') });
}
