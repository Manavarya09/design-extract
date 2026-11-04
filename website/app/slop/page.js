import Art from '../components/Art';
import CopyCmd from '../components/CopyCmd';
import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { DETECTORS } from '../../../src/slop/detectors.js';
import SlopTool from './SlopTool';
import { launchData } from '../../lib/launch-data.js';
import '../marketing.css';
import '../slop-result.css';
import '../launch.css';

export const metadata = {
  title: 'Slop Score: how generic does your site look? — designlang',
  description: 'Paste any URL. A real browser reads the page and checks it for the ten tells of AI-made design, from indigo gradients to hero-then-three-cards. Every flag shows what was measured and where. Free.',
  alternates: { canonical: 'https://designlang.app/slop' },
  openGraph: { title: 'Slop Score — designlang', description: 'How generic does your site look? Ten measured tells of AI-made design, with evidence.' },
};

const pct = (x) => `${Math.round(x * 100)}%`;

export default function SlopPage() {
  const calibration = launchData('slop-calibration');
  const total = DETECTORS.reduce((n, d) => n + d.weight, 0);
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Slop Score', '/slop']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">How <strong>generic</strong> does your site look?</h1>
            <p className="lede">Paste any URL. A real browser reads the page and checks it for the ten tells of AI-made design. Every flag says what was measured and where, so you can see exactly why.</p>
            <div className="pg-hero-cta slop-hero-tool"><SlopTool /></div>
          </div>
          <Art name="slop" priority />
        </div>
      </section>

      <section className="section" aria-labelledby="tells-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="tells-h" className="h2">The ten tells</h2>
              <p className="lede">Deterministic checks over what the browser rendered. No model decides your score; the same page always gets the same number.</p>
            </div>
          </header>
          <ol className="tells">
            {DETECTORS.map((d) => (
              <li key={d.id}>
                <div className="tells-top"><h3>{d.label}</h3><span className="tells-weight" aria-label={`weight ${d.weight} of ${total}`}>{'●'.repeat(d.weight)}</span></div>
                <p>{d.why}</p>
                <code>{d.id}</code>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {calibration ? <section className="section" aria-labelledby="cal-h">
        <div className="wrap launch-split">
          <div>
            <h2 id="cal-h" className="h2">Tested before we called anything generic</h2>
            <p className="lede">We scored {calibration.n.human} sites made by design teams and {calibration.n.ai} pages announced as built with AI app builders.</p>
            <p className="launch-body">The Slop Score measures the stereotyped generic look, not whether AI was involved. Plenty of AI-built pages are styled with care and score as distinct, and that is the point: it tells you whether yours reads as yours.</p>
            <CopyCmd cmd="node bench/slop-calibrate.mjs" hint="" />
          </div>
          <dl className="stat-tiles">
            <div className="stat-tile is-lime"><dt>Hand-made sites marked generic</dt><dd>{pct(calibration.falseAlarmRate)}</dd></div>
            <div className="stat-tile"><dt>AI-built pages with some or many tells</dt><dd>{pct(calibration.flaggedRate)}</dd></div>
            <div className="stat-tile is-navy"><dt>Measured on</dt><dd className="is-date">{new Date(calibration.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
          </dl>
        </div>
      </section> : null}

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>Score pages in your terminal</h2>
              <p>Free and open source. Add <code className="kbd">--brand DESIGN.md</code> to see how close a page is to your brand.</p>
            </div>
            <div className="cta-band-actions"><CopyCmd cmd="npx designlang slop linear.app" hint="" /></div>
          </div>
        </div>
      </section>
    </main>
  );
}
