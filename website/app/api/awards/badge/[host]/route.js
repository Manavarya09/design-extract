// GET /api/awards/badge/[host]
//
// An SVG badge with the site's live rank on the awards board and its score.
// A site that is not on the board, or whose owner has hidden or removed it,
// gets the neutral "not ranked" badge. Never reads a site: it is fetched by
// image proxies on every page view.

import { awardsBadge } from '../../../../../lib/awards/badge.js';
import { liveSite } from '../../../../../lib/awards/live.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const svg = (body, maxAge) => new Response(body, {
  status: 200,
  headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=86400` },
});

export async function GET(_request, { params }) {
  const { host } = await params;
  const live = await liveSite(String(host || '').replace(/\.svg$/, ''));
  // A rank can change when a new reading lands; an hour is fresh enough.
  return live ? svg(awardsBadge(live.stand.overall), 3600) : svg(awardsBadge(null), 600);
}
