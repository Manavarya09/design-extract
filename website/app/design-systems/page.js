import { publishedBrands, STYLE_FILTERS } from '../../lib/brands/brands.js';
import { collectionLd } from '../../lib/marketing/schema.js';
import { pageMeta } from '../../lib/seo/meta.js';
import JsonLd from '../components/marketing/JsonLd';
import Crumbs from '../components/marketing/Crumbs';
import PillLink from '../components/marketing/PillLink';
import '../marketing.css';
import '../design-system/ds.css';
import Art from '../components/Art';

const COUNT = publishedBrands().length;
const TITLE = `Design systems from ${COUNT} websites: colors, fonts and tokens`;
const DESCRIPTION = `The real colors, fonts, spacing and tokens of ${COUNT} product websites, including Stripe, Linear, Vercel and Notion. Filter by style and download DTCG or Tailwind.`;

export const metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: '/design-systems',
  image: '/design-systems/opengraph-image',
});

function BrandTile({ b }) {
  const sw = [b.colors.primary, ...b.colors.neutrals.slice(0, 3).map((x) => x.hex)].filter(Boolean);
  return (
    <a href={`/design-system/${b.page}`} className="dsx-brand">
      <span className="dsx-brand-sw" aria-hidden>{sw.map((h, i) => <span key={h + i} style={{ background: h }} />)}</span>
      <h3>{b.name}</h3>
      <p>{b.theme === 'dark' ? 'Dark' : 'Light'} UI{b.fonts[0] ? `, ${b.fonts[0].family}` : ''}{b.colors.primary ? `, ${b.colors.primary}` : ''}</p>
    </a>
  );
}

export default function DesignSystemsHub() {
  const brands = publishedBrands();
  const groups = STYLE_FILTERS.map(([key, label, fn]) => [key, label, brands.filter(fn)]).filter(([, , list]) => list.length >= 2);
  return (
    <main>
      <JsonLd data={collectionLd({ path: '/design-systems', name: 'Design systems', description: DESCRIPTION, items: brands.map((b) => [`${b.name} design system`, `/design-system/${b.page}`]) })} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
          <Crumbs items={[['Design systems']]} />
          <h1 className="h1">Design systems of <strong>{COUNT} websites</strong></h1>
          <p className="lede">
            Each page shows what a site really renders: its brand colors with usage counts, every font and size, the spacing scale, radii, motion and an audit score. All of it was read by the free designlang CLI, and every set of tokens can be downloaded.
          </p>
          <div className="pg-hero-cta">
            <PillLink href="/guides/extract-design-tokens-from-website">Read any site yourself</PillLink>
          </div>
          </div>
          <Art name="design-systems" priority />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <nav className="dsx-filters" aria-label="Filter by style">
            <a href="#all" aria-current="true">All <small>{brands.length}</small></a>
            {groups.map(([key, label, list]) => <a key={key} href={`#${key}`}>{label} <small>{list.length}</small></a>)}
          </nav>

          <div className="dsx-group" id="all">
            <h2 className="h2">All <strong>design systems</strong></h2>
            <div className="dsx-similar">{brands.map((b) => <BrandTile key={b.page} b={b} />)}</div>
          </div>

          {groups.map(([key, label, list]) => (
            <div key={key} className="dsx-group" id={key}>
              <h2 className="h2">{label}</h2>
              <div className="dsx-similar">{list.map((b) => <BrandTile key={b.page} b={b} />)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>Your site is not here? <strong>Read it</strong></h2>
              <p>Run <code>npx designlang yoursite.com</code> for the same report, tokens and files on your own machine. It is free and open source.</p>
            </div>
            <div className="cta-band-actions">
              <PillLink href="/docs/getting-started">Get started</PillLink>
              <a href="/guides" className="btn">Guides</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
