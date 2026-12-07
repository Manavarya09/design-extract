// Page metadata in one shape, so every page gets a self canonical on the apex
// domain, matching Open Graph and Twitter tags, and an OG image. The root
// layout's title template is '%s', so titles passed here are final.

import { SITE_URL, SITE_NAME } from '../../app/seo-config.js';

export const DEFAULT_OG = '/opengraph-image';

export function absolute(path) {
  if (/^https?:/.test(path)) return path;
  return `${SITE_URL}${path === '/' ? '' : path}`;
}

// ownImage: the route has its own opengraph-image file. An image set here
// replaces the file's tags, so name the file's URL explicitly.
export function pageMeta({ title, description, path, type = 'website', image, imageAlt, noindex = false, markdown, keywords, ownImage = false }) {
  const url = absolute(path);
  if (ownImage && image === undefined) image = `${path === '/' ? '' : path}/opengraph-image`;
  const img = image === null ? undefined : [{ url: image || DEFAULT_OG, width: 1200, height: 630, alt: imageAlt || title, type: 'image/png' }];
  const meta = {
    title,
    description,
    alternates: {
      canonical: url,
      ...(markdown ? { types: { 'text/markdown': markdown } } : {}),
    },
    openGraph: { type, url, siteName: SITE_NAME, title, description, locale: 'en_US', ...(img ? { images: img } : {}) },
    twitter: { card: 'summary_large_image', title, description, ...(img ? { images: img.map((i) => i.url) } : {}) },
  };
  if (keywords) meta.keywords = keywords;
  if (noindex) meta.robots = { index: false, follow: true };
  return meta;
}
