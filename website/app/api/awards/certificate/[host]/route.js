// GET /api/awards/certificate/[host][?format=png]
//
// The site's certificate: a 1200x630 image with its name, rank, score and
// honours. SVG by default; ?format=png renders the same drawing as a PNG for
// places that do not show SVG. 404 for a site that is not on the board or
// that its owner has hidden or removed.

import { certificateSvg } from '../../../../../lib/awards/badge.js';
import { liveSite, certificateData } from '../../../../../lib/awards/live.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CACHE = 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400';

export async function GET(request, { params }) {
  const { host } = await params;
  const live = await liveSite(String(host || '').replace(/\.(svg|png)$/, ''));
  if (!live) return Response.json({ error: 'This site is not on the awards board.', code: 'not_found' }, { status: 404 });
  const svg = certificateSvg(certificateData(live));
  const png = new URL(request.url).searchParams.get('format') === 'png' || /\.png$/.test(String(host));
  if (!png) return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': CACHE } });
  const { default: sharp } = await import('sharp');
  const body = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(body, { headers: { 'content-type': 'image/png', 'cache-control': CACHE, 'content-disposition': `inline; filename="${live.site.host}-designlang-awards.png"` } });
}
