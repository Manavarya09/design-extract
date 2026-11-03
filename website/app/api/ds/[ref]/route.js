// GET /api/ds/[ref]?v=<n>&asOf=<iso date>
//
// The public data for a docs site: the site, the versions a visitor may pick,
// the chosen version's document and the confirmed changes. [ref] is a token
// ("d_...") or a slug under a verified domain. A site with a password answers
// { state: 'locked' } with only its title and branding until the request
// carries a valid X-DS-Access token (see POST .../unlock). An unpublished or
// unknown site is a 404.

import { accessFrom, db, failure, notFound, pageUrl, publicHeaders, unavailable } from '../../../../lib/dssite/http.js';
import { getPublicSite } from '../../../../lib/dssite/service.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { ref } = await params;
  const client = db();
  if (!client) return unavailable();
  const q = new URL(request.url).searchParams;
  try {
    const found = await getPublicSite(client, ref, {
      n: q.get('v'), asOf: q.get('asOf'), access: accessFrom(request),
    });
    if (!found) return notFound();
    const { site } = found;
    const seo = {
      title: `${site.brand.brand_name || site.title} design system`,
      description: `Design system documentation for ${site.title}: colours, typography, spacing, motion and components.`,
      canonical: pageUrl(site, ref),
      robots: site.listed && site.verified && !site.protected ? 'index,follow' : 'noindex,nofollow',
    };
    return new Response(JSON.stringify({ ...found, seo }), { headers: publicHeaders(site, 'application/json; charset=utf-8') });
  } catch (err) {
    return failure(err);
  }
}
