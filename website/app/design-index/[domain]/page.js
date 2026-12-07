import { notFound } from 'next/navigation';
import JsonLd from '../../components/marketing/JsonLd';
import { pageMeta } from '../../../lib/seo/meta.js';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';
import { indexList, indexEntry, relatedEntries, entryMeta, entrySummary, readDate } from '../../../lib/seo/design-index.js';
import { publishedBrands, loadBrands } from '../../../lib/brands/brands.js';
import { SITE_URL } from '../../seo-config.js';
import '../../marketing.css';
import '../../launch.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return indexList().map((e) => ({ domain: e.domain }));
}

export async function generateMetadata({ params }) {
  const { domain } = await params;
  const e = indexEntry(domain);
  if (!e) return { title: 'Not in the Design Index — designlang', robots: { index: false, follow: true } };
  const { title, description } = entryMeta(domain, e);
  return pageMeta({ title, description, path: `/design-index/${domain}`, imageAlt: `${domain} design system, measured by designlang` });
}

// The design-system page and brand kit of the same site, when we have them.
function brandPages(domain) {
  const same = (h) => String(h || '').replace(/^www\./, '') === domain;
  const ds = publishedBrands().find((b) => same(b.host));
  const kit = loadBrands().find((b) => same(b.host) && !b.blocked);
  return { ds, kit };
}

function entryLd(domain, e, { title, description }) {
  const url = `${SITE_URL}/design-index/${domain}`;
  const modified = e.readAt ? { dateModified: e.readAt } : {};
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: title, description, inLanguage: 'en', isPartOf: { '@id': `${SITE_URL}/#website` }, ...modified },
      {
        '@type': 'Dataset', '@id': `${url}#measurements`,
        name: `${domain} design measurements`,
        description: `Colours, fonts, type scale, spacing base, corner radii, shadow count and contrast failures of ${domain}, read in a real browser by designlang.`,
        creator: { '@id': `${SITE_URL}/#org` },
        isPartOf: { '@type': 'Dataset', name: 'The Design Index', url: `${SITE_URL}/design-index` },
        isBasedOn: `https://${domain}`,
        ...modified,
        distribution: [{ '@type': 'DataDownload', contentUrl: `${SITE_URL}/index-data/${domain}.json`, encodingFormat: 'application/json' }],
      },
      breadcrumbLd([['designlang', '/'], ['Design Index', '/design-index'], [domain, `/design-index/${domain}`]]),
    ],
  };
}

const HEX = /^#[0-9a-f]{6}$/i;

export default async function IndexEntry({ params }) {
  const { domain } = await params;
  const e = indexEntry(domain);
  if (!e) notFound();
  const meta = entryMeta(domain, e);
  const { font, sameFont, nearby } = relatedEntries(domain);
  const { ds, kit } = brandPages(domain);
  const date = readDate(e);
  const roles = ['primary', 'secondary', 'accent'].filter((k) => HEX.test(e.colors[k] || ''));
  const max = Math.max(...e.typeScale, 1);
  return (
    <main>
      <JsonLd data={entryLd(domain, e, meta)} />
      <section className="pg-hero">
        <div className="wrap">
          <nav aria-label="Breadcrumb" className="ix-optout"><a href="/design-index">Design Index</a> / {domain}</nav>
          <h1 className="h1" style={{ overflowWrap: 'anywhere' }}>{domain} design system</h1>
          <p className="lede">{entrySummary(domain, e)} {date ? `Measured in a real browser on ${date}.` : 'Measured in a real browser.'} For reference and benchmarking.</p>
          <div className="pg-hero-cta">
            <a className="btn-pill" href={`/design-index/compare?a=${domain}`}>Compare with another site</a>
            {ds ? <a className="btn" href={`/design-system/${ds.page}`}>{ds.name} tokens and downloads</a> : null}
            {kit ? <a className="btn" href={`/gallery/${kit.slug}`}>{kit.host} brand kit</a> : null}
          </div>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap ix-entry">
          <div className="ix-card is-wide">
            <h2>Colours</h2>
            <div className="ix-palette">
              {roles.map((k) => <div key={k} className="ix-sw"><i style={{ background: e.colors[k] }} /><span><b>{k}</b>{e.colors[k]}</span></div>)}
              {e.colors.neutrals.filter((h) => HEX.test(h)).map((h) => <div key={h} className="ix-sw"><i style={{ background: h }} /><span><b>neutral</b>{h}</span></div>)}
            </div>
          </div>
          <div className="ix-card">
            <h2>Fonts</h2>
            {e.fonts.length ? <ul className="ix-fonts">{e.fonts.map((f) => <li key={f}>{f}</li>)}</ul> : <p>No web fonts; the system font renders the text.</p>}
          </div>
          <div className="ix-card">
            <h2>Type scale</h2>
            <div className="ix-scale">{e.typeScale.map((px) => <div key={px}><span>{px}px</span><i style={{ width: `${Math.max(4, (px / max) * 100)}%` }} /></div>)}</div>
          </div>
          <div className="ix-card">
            <h2>Corners</h2>
            {e.radii.length ? <div className="ix-radii" data-keep-radius>{e.radii.map((r) => <div key={r}><i style={{ borderRadius: Math.min(r, 24) }} />{r >= 999 ? 'pill' : `${r}px`}</div>)}</div> : <p>Square corners throughout.</p>}
          </div>
          <div className="ix-card">
            <h2>Spacing and depth</h2>
            <p>Spacing base: <b>{e.spacingBase ? `${e.spacingBase}px` : 'none found'}</b></p>
            <p>Distinct shadows: <b>{e.shadows}</b></p>
            <p>Text and background pairs below WCAG AA: <b>{e.a11y.failingPairs}</b></p>
            {typeof e.slop?.score === 'number' ? <p><a href="/slop">Slop Score</a>: <b>{e.slop.score}</b>{e.slop.band ? ` (${e.slop.band})` : ''}</p> : null}
          </div>
          {sameFont.length ? (
            <div className="ix-card is-wide">
              <h2>Other sites set in {font}</h2>
              <ul className="ix-grid">{sameFont.map((x) => <li key={x.domain}><a href={`/design-index/${x.domain}`}><i style={{ background: HEX.test(x.colors?.primary || '') ? x.colors.primary : 'transparent' }} aria-hidden /><span>{x.domain}</span></a></li>)}</ul>
            </div>
          ) : null}
          <div className="ix-card is-wide">
            <h2>More from the Design Index</h2>
            <ul className="ix-grid">{nearby.map((x) => <li key={x.domain}><a href={`/design-index/${x.domain}`}><i style={{ background: HEX.test(x.colors?.primary || '') ? x.colors.primary : 'transparent' }} aria-hidden /><span>{x.domain}</span></a></li>)}</ul>
            <p>Get the full token set for any site, not only these measurements: <a href="/guides/extract-design-tokens-from-website">extract design tokens from a website</a>, <a href="/guides/website-to-tailwind-theme">turn it into a Tailwind theme</a>, or browse <a href="/design-systems">design systems of well-known products</a>.</p>
          </div>
          <div className="ix-card is-wide">
            <p className="ix-optout">Is this your site? To remove it, write to <span>manav@designlang.app</span>; it leaves the index, the sitemap and the compare tool on the next build. Measure your own site any time: <code>npx designlang {domain}</code></p>
          </div>
        </div>
      </section>
    </main>
  );
}
