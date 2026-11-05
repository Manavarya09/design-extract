import { compareList, CHECKED } from '../../lib/marketing/compare.js';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import JsonLd from '../components/marketing/JsonLd';
import Crumbs from '../components/marketing/Crumbs';
import '../marketing.css';
import Art from '../components/Art';
import { pageMeta } from '../../lib/seo/meta.js';

export const metadata = pageMeta({
  title: 'Compare designlang with other design token tools',
  description: 'Sourced comparisons of designlang with Dembrandt, Supernova and Tokens Studio, including a published benchmark. No claim without a source.',
  path: '/compare',
});

const TONES = ['tone-lime', 'tone-purple', 'tone-grey'];

export default function CompareIndex() {
  const list = compareList();
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Compare', '/compare']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
          <Crumbs items={[['Compare']]} />
          <h1 className="h1">Compared <strong>honestly</strong>, with sources</h1>
          <p className="lede">Every row on these pages is either from our own repo or from the other product’s public page, which we link. Where we could not check, we say so. Last checked {CHECKED}.</p>
          </div>
          <Art name="compare" priority />
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <h2 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>Comparisons</h2>
          <div className="grid-3">
            {list.map((c, i) => (
              <a key={c.slug} href={`/compare/${c.slug}`} className={`tile is-link ${TONES[i % 3]}`}>
                <span className="tile-chip">vs {c.name}</span>
                <h3>{c.title}</h3>
                <p>{c.description}</p>
              </a>
            ))}
          </div>
          <p className="acct-note" style={{ marginTop: 20 }}>Looking for design-extractor.com? See <a href="/vs/design-extractor">that comparison</a>.</p>
        </div>
      </section>
    </main>
  );
}
