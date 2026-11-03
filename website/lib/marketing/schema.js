// JSON-LD builders for the marketing pages. Pure, so they are tested.
import { SITE_URL } from '../../app/seo-config.js';

export function breadcrumbLd(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}`,
    })),
  };
}

export function faqLd(faq) {
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}

// A feature page: the page, its crumbs, its FAQ, and the product feature it describes.
export function featureLd(feature) {
  const url = `${SITE_URL}/features/${feature.slug}`;
  const crumbs = [['designlang', '/'], ['Features', '/features'], [feature.name, `/features/${feature.slug}`]];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: feature.title, description: feature.summary, isPartOf: { '@id': `${SITE_URL}/#software` } },
      breadcrumbLd(crumbs),
      faqLd(feature.faq),
      ...(feature.status === 'live'
        ? [{ '@type': 'SoftwareApplication', name: `designlang ${feature.name}`, applicationCategory: 'DeveloperApplication', operatingSystem: 'Web', description: feature.summary, url, isPartOf: { '@id': `${SITE_URL}/#software` } }]
        : []),
    ],
  };
}

// A comparison page.
export function compareLd({ slug, title, description, faq }) {
  const url = `${SITE_URL}/compare/${slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: title, description, isPartOf: { '@id': `${SITE_URL}/#software` } },
      breadcrumbLd([['designlang', '/'], ['Compare', '/compare'], [title, `/compare/${slug}`]]),
      faqLd(faq),
    ],
  };
}

// A help center article.
export function docLd(doc) {
  const url = `${SITE_URL}/docs/${doc.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'TechArticle', '@id': url, url, headline: doc.title, description: doc.summary, inLanguage: 'en', author: { '@type': 'Person', name: 'Manav Arya Singh' } },
      breadcrumbLd([['designlang', '/'], ['Docs', '/docs'], [doc.title, `/docs/${doc.slug}`]]),
    ],
  };
}
