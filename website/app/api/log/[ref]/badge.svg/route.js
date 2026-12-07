// GET /api/log/[ref]/badge.svg  - "design changelog | last change 9 days ago".
// Embed it in a README or footer. Unknown or unpublished logs get a neutral
// "no changes yet" badge rather than an error, so a broken image never shows.

import { db } from '../../../../../lib/changelog/http.js';
import { changelogBadge } from '../../../../../lib/changelog/badge.js';
import { getPublicLog } from '../../../../../lib/changelog/publish.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { ref } = await params;
  const client = db();
  const found = client ? await getPublicLog(client, ref, { limit: 1 }) : null;
  const latest = found?.entries[0];
  const svg = changelogBadge({ lastChangeAt: latest?.occurred_at, severity: latest?.severity });
  return new Response(svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': 'public, max-age=900, s-maxage=3600, stale-while-revalidate=86400',
      'x-robots-tag': 'noindex',
      'access-control-allow-origin': '*',
    },
  });
}
