import { GUIDES } from '../../lib/marketing/guides.js';
import { collectionLd } from '../../lib/marketing/schema.js';
import { pageMeta } from '../../lib/seo/meta.js';
import JsonLd from '../components/marketing/JsonLd';
import Crumbs from '../components/marketing/Crumbs';
import PillLink from '../components/marketing/PillLink';
import '../marketing.css';
import './guides.css';
import Art from '../components/Art';

const DESCRIPTION = 'Step-by-step guides with real commands and real output: extract design tokens, build a Tailwind or shadcn theme from any site, keep Cursor and Claude on-brand.';

export const metadata = pageMeta({
  title: 'Design system guides for developers — designlang',
  description: DESCRIPTION,
  path: '/guides',
  image: '/guides/opengraph-image',
});

const TONES = ['tone-white', 'tone-purple', 'tone-lime', 'tone-white', 'tone-lime', 'tone-purple'];

export default function GuidesHome() {
  return (
    <main>
      <JsonLd data={collectionLd({ path: '/guides', name: 'Guides', description: DESCRIPTION, items: GUIDES.map((g) => [g.title, `/guides/${g.slug}`]) })} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
          <Crumbs items={[['Guides']]} />
          <h1 className="h1">Guides with <strong>real output</strong></h1>
          <p className="lede">Each guide answers one job from start to finish. The commands are the real CLI, and the output blocks were captured from real runs, not written by hand.</p>
          </div>
          <Art name="guides" priority />
        </div>
      </section>
      <section className="section">
        <div className="wrap gd-list">
          {GUIDES.map((g, i) => (
            <a key={g.slug} href={`/guides/${g.slug}`} className={`tile is-link ${TONES[i % TONES.length]}`}>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.25 }}>{g.title}</h2>
              <p>{g.description}</p>
            </a>
          ))}
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>See the output <strong>first</strong></h2>
              <p>Browse the design systems designlang has already read, with every token ready to download.</p>
            </div>
            <div className="cta-band-actions">
              <PillLink href="/design-systems">Design systems</PillLink>
              <a href="/docs" className="btn">Docs</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
