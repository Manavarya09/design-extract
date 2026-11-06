// JSON-LD builders for the marketing pages. Pure, so they are tested.
import { SITE_URL } from '../../app/seo-config.js';
import { PLANS } from '../plan.js';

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
      { '@type': 'TechArticle', '@id': url, url, headline: doc.title, description: doc.summary, inLanguage: 'en', author: { '@id': PERSON_ID }, publisher: { '@id': ORG_ID }, about: { '@id': APP_ID } },
      breadcrumbLd([['designlang', '/'], ['Docs', '/docs'], [doc.title, `/docs/${doc.slug}`]]),
    ],
  };
}

// A dated post. `published` is the date shown on the page.
export function articleLd({ path, headline, description, published, modified, crumbs }) {
  const url = `${SITE_URL}${path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting', '@id': url, url, mainEntityOfPage: url, headline, description, inLanguage: 'en',
        datePublished: published, dateModified: modified || published,
        author: { '@id': PERSON_ID }, publisher: { '@id': ORG_ID }, about: { '@id': APP_ID },
        image: `${url}/opengraph-image`,
      },
      breadcrumbLd(crumbs || [['designlang', '/'], [headline, path]]),
    ],
  };
}

// ---------- site-wide graph ----------
// Organization, Person, WebSite and SoftwareApplication with the real plan
// prices. No ratings or reviews: there are none to cite. The homepage FAQ's
// FAQPage is built by homeLd() and belongs on the homepage only.

const ORG_ID = `${SITE_URL}/#org`;
const APP_ID = `${SITE_URL}/#software`;
const PERSON_ID = `${SITE_URL}/#person`;
const PRICE_VALID = '2027-12-31';
const dollars = (p) => p.replace('$', '');

export function planOffers() {
  const monthly = (key, description) => {
    const p = PLANS[key];
    return {
      '@type': 'Offer',
      name: `designlang ${p.name}`,
      description,
      price: dollars(p.price),
      priceCurrency: 'USD',
      priceValidUntil: PRICE_VALID,
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/pricing`,
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: dollars(p.price),
        priceCurrency: 'USD',
        billingDuration: 'P1M',
        unitText: 'month',
      },
    };
  };
  const n = (v) => v.toLocaleString('en-US');
  return [
    { '@type': 'Offer', name: 'designlang CLI (open source)', description: 'The MIT-licensed command-line tool, unlimited, on your own machine.', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: 'https://www.npmjs.com/package/designlang' },
  ];
}

export function siteLd({ description, definition, version, keywords }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORG_ID,
        name: 'designlang',
        url: SITE_URL,
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 },
        sameAs: [
          'https://github.com/Manavarya09/design-extract',
          'https://www.npmjs.com/package/designlang',
          'https://www.linkedin.com/company/designlang',
        ],
        founder: { '@id': PERSON_ID },
      },
      {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: 'Manav Arya Singh',
        url: 'https://manavaryasingh.com',
        sameAs: ['https://github.com/Manavarya09', 'https://x.com/manavaryasingh'],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'designlang',
        description,
        publisher: { '@id': ORG_ID },
        inLanguage: 'en',
      },
      {
        '@type': 'SoftwareApplication',
        '@id': APP_ID,
        name: 'designlang',
        alternateName: ['design-extract', 'designlang CLI'],
        description: definition,
        applicationCategory: 'DeveloperApplication',
        applicationSubCategory: 'Design system extractor',
        operatingSystem: 'macOS, Windows, Linux',
        softwareVersion: version,
        url: SITE_URL,
        downloadUrl: 'https://www.npmjs.com/package/designlang',
        installUrl: 'https://www.npmjs.com/package/designlang',
        screenshot: `${SITE_URL}/opengraph-image`,
        license: 'https://opensource.org/licenses/MIT',
        isAccessibleForFree: true,
        keywords: keywords.join(', '),
        offers: planOffers(),
        publisher: { '@id': ORG_ID },
        author: { '@id': PERSON_ID },
      },
    ],
  };
}

// The homepage FAQ. Render it only on the page that shows these questions.
export function homeLd(faq) {
  return { '@context': 'https://schema.org', ...faqLd(faq.map(({ q, a }) => [q, a])) };
}

// ---------- guides ----------
// HowTo no longer earns a Google rich result (retired in 2023) but is valid
// schema.org and other engines read it; the steps mirror the visible ones.
// Inline `code` and [label](href) as plain text, for JSON-LD strings.
export const plain = (t) => String(t).replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

export function guideLd(g) {
  const url = `${SITE_URL}/guides/${g.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle', '@id': url, url, headline: g.title, description: g.description,
        inLanguage: 'en', dateModified: g.updated, datePublished: g.published || g.updated,
        author: { '@id': PERSON_ID }, publisher: { '@id': ORG_ID },
        about: { '@id': APP_ID }, image: `${url}/opengraph-image`,
        abstract: plain(g.definition),
      },
      {
        '@type': 'HowTo', '@id': `${url}#howto`, name: g.title, description: plain(g.definition),
        totalTime: g.totalTime,
        tool: [{ '@type': 'HowToTool', name: 'Node.js 20 or later' }, { '@type': 'HowToTool', name: 'designlang CLI' }],
        step: g.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text, url: `${url}#step-${i + 1}` })),
      },
      breadcrumbLd([['designlang', '/'], ['Guides', '/guides'], [g.title, `/guides/${g.slug}`]]),
      ...(g.faq?.length ? [faqLd(g.faq.map(([q, a]) => [q, plain(a)]))] : []),
    ],
  };
}

// ---------- design-system pages ----------
const MIME = [[/\.json$/, 'application/json'], [/\.css$/, 'text/css'], [/\.pdf$/, 'application/pdf'], [/\.md$/, 'text/markdown'], [/\.js$/, 'text/javascript']];
const mime = (href) => (MIME.find(([re]) => re.test(href)) || [, 'application/octet-stream'])[1];

export function brandLd(b, { title, description }) {
  const url = `${SITE_URL}/design-system/${b.page}`;
  const modified = b.generatedAt ? { dateModified: b.generatedAt } : {};
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage', '@id': url, url, name: title, description, inLanguage: 'en',
        isPartOf: { '@id': `${SITE_URL}/#website` }, ...modified,
        about: { '@type': 'Brand', name: b.name, url: `https://${b.host}` },
        primaryImageOfPage: { '@type': 'ImageObject', url: `${url}/opengraph-image` },
      },
      {
        '@type': 'Dataset', '@id': `${url}#tokens`,
        name: `${b.name} design tokens`,
        description: `Colors, typography, spacing, radii and motion measured from ${b.host} by designlang, as W3C DTCG tokens, a Tailwind theme and CSS variables.`,
        creator: { '@id': ORG_ID },
        isBasedOn: `https://${b.host}`,
        ...modified,
        distribution: b.downloads.map((d) => ({ '@type': 'DataDownload', name: d.label, contentUrl: `${SITE_URL}${d.href}`, encodingFormat: mime(d.href) })),
      },
      breadcrumbLd([['designlang', '/'], ['Design systems', '/design-systems'], [`${b.name} design system`, `/design-system/${b.page}`]]),
    ],
  };
}

// A hub page listing other pages.
export function collectionLd({ path, name, description, items }) {
  const url = `${SITE_URL}${path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url, url, name, description, isPartOf: { '@id': `${SITE_URL}/#website` },
        mainEntity: { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, url: `${SITE_URL}${p}` })) },
      },
      breadcrumbLd([['designlang', '/'], [name, path]]),
    ],
  };
}
