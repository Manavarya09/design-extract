// Search and structured data for a public changelog.
//
// Only a log that is listed (which requires a verified domain) is indexable.
// Everything else is noindex, and an unverified log is labelled as an
// unofficial observation.

export const SITE = 'https://designlang.app';

export function isIndexable(log) {
  return !!(log && log.enabled !== false && log.listed && log.verified_at);
}

export function robotsFor(log) {
  return isIndexable(log) ? 'index,follow' : 'noindex,nofollow';
}

// A listed log has one canonical address, its slug. An unlisted one is
// addressed by the ref the caller already used; the public log never carries
// its token.
export function pageUrl(log, { ref, site = SITE } = {}) {
  return `${site}/log/${log.listed && log.slug ? log.slug : ref}`;
}

export function pageTitle(log) {
  return `${log.title} design changelog: every confirmed change to ${log.host}`.slice(0, 120);
}

export function pageDescription(log, entries) {
  const n = entries.length;
  const head = n
    ? `${n} confirmed design change${n === 1 ? '' : 's'} on ${log.host}, with before and after color swatches, type and spacing changes.`
    : `A public design changelog for ${log.host}. New confirmed changes appear here automatically.`;
  const who = log.verified_at ? 'Published by the site owner.' : 'Unofficial: observed by designlang.';
  return `${head} ${who}`;
}

/**
 * schema.org JSON-LD for the log page. A CollectionPage whose main entity is
 * an ItemList of Articles (one per change), the site as `about`, and a
 * breadcrumb. Capped at 50 items to keep the page small.
 */
export function jsonLd(log, entries, { ref, site = SITE } = {}) {
  const url = pageUrl(log, { ref, site });
  const items = entries.slice(0, 50).map((e, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'Article',
      '@id': `${url}#e-${e.id}`,
      url: `${url}#e-${e.id}`,
      headline: String(e.headline).slice(0, 110),
      description: (e.payload?.sentences || []).slice(0, 4).join('. '),
      datePublished: new Date(e.occurred_at).toISOString(),
      dateModified: new Date(e.occurred_at).toISOString(),
      about: { '@type': 'WebSite', url: log.site_url, name: log.host },
      author: { '@type': 'Organization', name: 'designlang', url: site },
      publisher: { '@type': 'Organization', name: 'designlang', url: site },
      mainEntityOfPage: url,
    },
  }));
  const latest = entries[0]?.occurred_at;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': url,
        url,
        name: pageTitle(log),
        description: pageDescription(log, entries),
        inLanguage: 'en',
        isPartOf: { '@type': 'WebSite', name: 'designlang', url: site },
        about: { '@type': 'WebSite', name: log.host, url: log.site_url },
        ...(latest && { dateModified: new Date(latest).toISOString() }),
        mainEntity: { '@type': 'ItemList', itemListOrder: 'https://schema.org/ItemListOrderDescending', numberOfItems: entries.length, itemListElement: items },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'designlang', item: site },
          { '@type': 'ListItem', position: 2, name: 'Design changelogs', item: `${site}/log` },
          { '@type': 'ListItem', position: 3, name: log.host, item: url },
        ],
      },
    ],
  };
}

// JSON-LD must not be able to close its own <script> tag.
export function safeJson(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '');
}
