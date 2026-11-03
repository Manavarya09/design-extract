import { SITE_URL } from './seo-config';
import { FEATURE_ORDER } from '../lib/marketing/features.js';
import { COMPARE_ORDER } from '../lib/marketing/compare.js';
import { DOCS } from '../lib/marketing/docs.js';

export const dynamic = 'force-static';

const GALLERY_SLUGS = [
  'stripe-com',
  'linear-app',
  'vercel-com',
  'notion-so',
  'figma-com',
  'apple-com',
  'arc-net',
  'spotify-com',
];

export default function sitemap() {
  const now = new Date();
  const routes = [
    { path: '',                       priority: 1.0,  freq: 'daily'   },
    { path: '/retheme',               priority: 0.95, freq: 'weekly'  },
    { path: '/guard',                 priority: 0.95, freq: 'weekly'  },
    { path: '/intel',                 priority: 0.95, freq: 'weekly'  },
    { path: '/features',              priority: 0.9,  freq: 'weekly'  },
    { path: '/gallery',               priority: 0.9,  freq: 'hourly'  },
    { path: '/studio',                priority: 0.9,  freq: 'weekly'  },
    { path: '/motion',                priority: 0.85, freq: 'weekly'  },
    { path: '/spec',                  priority: 0.9,  freq: 'monthly' },
    { path: '/vs/design-extractor',   priority: 0.9,  freq: 'weekly'  },
    { path: '/status',               priority: 0.3,  freq: 'hourly'  },
    { path: '/changelog',             priority: 0.7,  freq: 'weekly'  },
    { path: '/drift',                 priority: 0.8,  freq: 'daily'   },
    { path: '/build',                 priority: 0.8,  freq: 'weekly'  },
    { path: '/pricing',               priority: 0.9,  freq: 'weekly'  },
    { path: '/compare',               priority: 0.8,  freq: 'monthly' },
    { path: '/docs',                  priority: 0.8,  freq: 'weekly'  },
    { path: '/docs/api',              priority: 0.6,  freq: 'monthly' },
    ...FEATURE_ORDER.map((slug) => ({ path: `/features/${slug}`, priority: 0.85, freq: 'weekly' })),
    ...COMPARE_ORDER.map((slug) => ({ path: `/compare/${slug}`, priority: slug === 'dembrandt' ? 0.85 : 0.75, freq: 'monthly' })),
    ...DOCS.map((d) => ({ path: `/docs/${d.slug}`, priority: 0.7, freq: 'weekly' })),
    { path: '/#faq',                  priority: 0.7,  freq: 'monthly' },
    { path: '/#about',                priority: 0.7,  freq: 'monthly' },
  ];

  const base = routes.map(({ path, priority, freq }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: freq,
    priority,
  }));

  const galleryPages = GALLERY_SLUGS.flatMap((slug) => ([
    {
      url: `${SITE_URL}/gallery/${slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/gallery/${slug}/brand.html`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
  ]));

  return [...base, ...galleryPages];
}
