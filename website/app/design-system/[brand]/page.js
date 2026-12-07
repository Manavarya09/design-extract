import { notFound } from 'next/navigation';
import { publishedBrands, getBrand } from '../../../lib/brands/brands.js';
import { brandLd, faqLd } from '../../../lib/marketing/schema.js';
import { brandMeta, brandFaq, cssSnippet } from '../../../lib/brands/copy.js';
import JsonLd from '../../components/marketing/JsonLd';
import Crumbs from '../../components/marketing/Crumbs';
import Faq from '../../components/marketing/Faq';
import '../../marketing.css';
import '../ds.css';
import { SpecimenHero, SpecimenSections, SpecimenColour, SpecimenType, SpecimenSpace, SpecimenMotion, SpecimenParts, SpecimenAudit } from '../../components/brand/Specimen';
import { indexEntry } from '../../../lib/seo/design-index.js';

export const dynamicParams = false;

export function generateStaticParams() {
  return publishedBrands().map((b) => ({ brand: b.page }));
}

export async function generateMetadata({ params }) {
  const { brand } = await params;
  const b = getBrand(brand);
  return b ? brandMeta(b) : {};
}

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null);

export default async function BrandPage({ params }) {
  const { brand } = await params;
  const b = getBrand(brand);
  if (!b) notFound();
  const all = publishedBrands();
  const similar = b.similar.map((p) => all.find((x) => x.page === p)).filter(Boolean);
  const meta = brandMeta(b);
  const faq = brandFaq(b);
  const date = fmtDate(b.generatedAt);
  const host = String(b.host || '').replace(/^www\./, '');
  const inIndex = indexEntry(host) ? host : null;

  return (
    <main>
      <JsonLd data={brandLd(b, { title: meta.title, description: meta.description })} />
      <JsonLd data={{ '@context': 'https://schema.org', ...faqLd(faq) }} />

      <SpecimenHero
        b={b}
        eyebrow={<Crumbs items={[['Design systems', '/design-systems'], [b.name]]} />}
        actions={<>
          <a href="#downloads" className="btn">Download the tokens</a>
          <a href={`/gallery/${b.slug}`} className="btn">Open the brand kit</a>
        </>}
      />
      <SpecimenSections b={b} />
      <SpecimenColour b={b} />
      <SpecimenType b={b} />
      <SpecimenSpace b={b} />
      <SpecimenMotion b={b} />
      <SpecimenParts b={b} />
      <SpecimenAudit b={b} />

      <section className="section dsx-group" id="downloads">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">Download the <strong>tokens</strong></h2>
              <p className="lede">The files designlang wrote for {b.host}. Run it yourself for a fresh read: <code>npx designlang {b.host}</code>.</p>
            </div>
          </header>
          <div className="dsx-grid">
            <div className="dsx-card is-wide">
              <ul className="dsx-downloads">
                {b.downloads.map((d) => (
                  <li key={d.key}><a href={d.href} download>{d.label}<small>{d.href.split('.').pop()}</small></a></li>
                ))}
              </ul>
            </div>
            <div className="dsx-card is-wide tone-purple">
              <h3>The core values as CSS variables</h3>
              <pre className="dsx-pre" tabIndex={0}><code>{cssSnippet(b)}</code></pre>
            </div>
          </div>
        </div>
      </section>

      {similar.length ? (
        <section className="section">
          <div className="wrap">
            <header className="pg-section-head">
              <div><h2 className="h2">Brands with a <strong>similar design</strong></h2></div>
              <a href="/design-systems" className="btn btn-sm">All design systems</a>
            </header>
            <div className="dsx-similar">
              {similar.map((s) => (
                <a key={s.page} href={`/design-system/${s.page}`} className="dsx-brand">
                  <span className="dsx-brand-sw" aria-hidden>{[s.colors.primary, ...s.colors.neutrals.slice(0, 3).map((x) => x.hex)].filter(Boolean).map((h, i) => <span key={h + i} style={{ background: h }} />)}</span>
                  <h3>{s.name} design system</h3>
                  <p>{s.theme === 'dark' ? 'Dark' : 'Light'} UI{s.fonts[0] ? `, ${s.fonts[0].family}` : ''}{s.colors.primary ? `, ${s.colors.primary}` : ''}</p>
                </a>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section" id="faq">
        <div className="wrap mk-two">
          <h2 className="h2">Quick <strong>answers</strong></h2>
          <Faq items={faq} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <p className="mk-note">
            Measured from the public pages of {b.host}{date ? ` on ${date}` : ''}. {b.name} is a trademark of its owner; designlang is not affiliated with it. More: <a href={`/gallery/${b.slug}`}>the full {b.name} brand kit</a>, the <a href="/guides/extract-design-tokens-from-website">token extraction guide</a>{inIndex ? <>, <a href={`/design-index/${inIndex}`}>{inIndex} in the Design Index</a></> : null} and the <a href={`/design-system/${b.page}.md`}>markdown version of this page</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
