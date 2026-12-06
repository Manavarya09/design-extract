// STATIC_SITE=1 builds a plain static site (no server) for Cloudflare Pages.
// See scripts/build-static.mjs, which also sets aside the server-only routes.
const staticSite = process.env.STATIC_SITE === '1';

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(staticSite && { output: 'export', images: { unoptimized: true } }),
  // Ship CSS inside the HTML instead of seven render-blocking stylesheet
  // requests (~20 KB gzipped in all). Lighthouse on slow 4G: LCP on the
  // marketing pages fell by about a second. See docs/inlineCss in Next.
  experimental: { inlineCss: true },
  // The awards badge and certificate rank sites from the gallery readings at
  // request time, so those files have to ship with the API functions.
  ...(!staticSite && { outputFileTracingIncludes: { '/api/awards/**': ['./public/gallery/*/*-design-language.md', './public/gallery/*/*-design-tokens.json'] } }),
  turbopack: {},
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Don't bundle playwright — emit require('playwright-core') at runtime instead
      config.externals.push({
        'playwright': 'commonjs playwright-core',
      });
    }
    return config;
  },
  // Friendly badge URLs: /badge/stripe.com → /api/badge/stripe.com
  ...(!staticSite && {
    async redirects() {
      return [{ source: '/design-system', destination: '/design-systems', permanent: true }];
    },
    async rewrites() {
      return [
        { source: '/badge/:host', destination: '/api/badge/:host' },
        { source: '/badge/:host.svg', destination: '/api/badge/:host' },
        // Docs sites: /ds/<slug>, /ds/<token> and their pages are all served by the one shell.
        { source: '/ds/:ref/:page*', destination: '/ds/view' },
        // Market Intel briefs: /brief/<id> is served by the one brief page.
        { source: '/brief/:id((?!view$)[A-Za-z0-9_-]{22})', destination: '/brief/view' },
      ];
    },
  }),
};

export default nextConfig;
