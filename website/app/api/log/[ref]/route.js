// GET /api/log/[ref]?limit=&before=
//
// The public JSON for a changelog: the log, a page of entries (newest first)
// and its schema.org JSON-LD. [ref] is a token ("u_...") or a listed slug.
// An unpublished or unknown log is a 404; private fields never appear.

import { db, notFound, publicHeaders, unavailable } from '../../../../lib/changelog/http.js';
import { getPublicLog } from '../../../../lib/changelog/publish.js';
import { jsonLd, pageDescription, pageTitle, pageUrl, robotsFor } from '../../../../lib/changelog/seo.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { ref } = await params;
  const client = db();
  if (!client) return unavailable();
  const q = new URL(request.url).searchParams;
  const found = await getPublicLog(client, ref, { limit: q.get('limit'), before: q.get('before') || undefined });
  if (!found) return notFound();
  const { log, entries, hasMore } = found;
  return new Response(
    JSON.stringify({
      log,
      entries,
      hasMore,
      seo: {
        title: pageTitle(log),
        description: pageDescription(log, entries),
        canonical: pageUrl(log, { ref }),
        robots: robotsFor(log),
        jsonLd: jsonLd(log, entries, { ref }),
      },
    }),
    { headers: publicHeaders(log, 'application/json; charset=utf-8') },
  );
}
