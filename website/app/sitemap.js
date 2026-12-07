import { SITE_URL } from './seo-config.js';
import { indexableRoutes } from '../lib/seo/routes.js';

export const dynamic = 'force-static';

// One sitemap of every indexable page. lastmod is the last commit to the
// page's source, or the date a brand was captured; never the build time.
// The protocol allows 50,000 URLs per file, so it is not split until it
// nears that (it holds about 150 today).
export default function sitemap() {
  return indexableRoutes().map(({ path, priority, lastModified }) => ({
    url: `${SITE_URL}${path === '/' ? '' : path}`,
    ...(lastModified ? { lastModified } : {}),
    priority,
  }));
}
