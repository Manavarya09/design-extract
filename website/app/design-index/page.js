import Art from '../components/Art';
import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { launchData } from '../../lib/launch-data.js';
import IndexSearch from './IndexSearch';
import '../marketing.css';
import '../launch.css';

export const metadata = {
  title: 'The Design Index: measured design systems of the web — designlang',
  description: 'Colours, fonts, type scale, spacing and corners of over a thousand public sites, each read in a real browser. Measurements only, for reference and benchmarking. Sites can opt out.',
  alternates: { canonical: 'https://designlang.app/design-index' },
};

export default function IndexPage() {
  const list = launchData('index-list') || [];
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Design Index', '/design-index']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">The Design Index</h1>
            <p className="lede">The measured design systems of {list.length.toLocaleString('en-US')} public sites: colours, fonts, type scale, spacing and corners, each read in a real browser. Measurements only: no logos, screenshots or font files.</p>
            <div className="pg-hero-cta"><a className="btn-pill" href="/design-index/compare">Compare two sites</a></div>
          </div>
          <Art name="index" priority />
        </div>
      </section>
      <section className="section" aria-label="Sites">
        <div className="wrap"><IndexSearch list={list} /></div>
      </section>
      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <p className="ix-optout">Read with robots.txt, ai.txt and TDMRep honoured. Want your site out? Write to <span>takedown@designlang.app</span> and it leaves on the next build. <a href="/takedown">How removal works</a>.</p>
        </div>
      </section>
    </main>
  );
}
