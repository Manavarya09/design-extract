import Art from '../components/Art';
import CopyCmd from '../components/CopyCmd';
import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { DETECTORS } from '../../../src/slop/detectors.js';
import SlopTool from './SlopTool';
import TellSpecimen from '../components/TellSpecimen';
import { launchData } from '../../lib/launch-data.js';
import '../marketing.css';
import '../slop-result.css';
import '../launch.css';

export const metadata = {
  title: 'Slop Score: how generic does your site look? — designlang',
  description: 'Paste any URL. A real browser reads the page and checks it for the measured tells of AI-made design, from indigo gradients to hero-then-three-cards. The score is free; the full report with fixes comes with Pro.',
  alternates: { canonical: 'https://designlang.app/slop' },
  openGraph: { title: 'Slop Score — designlang', description: 'How generic does your site look? Measured in a real browser, not guessed.', images: ['/opengraph-image'] },
};

const pct = (x) => `${Math.round(x * 100)}%`;

export default function SlopPage() {
  const calibration = launchData('slop-calibration');
  // The classic tells are published with the open-source CLI; the rest are
  // measured on the server and named only in the full report.
  const classic = DETECTORS.filter((d) => !d.pageLevel);
  const more = DETECTORS.length - classic.length;
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Slop Score', '/slop']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">How <strong>generic</strong> does your site look?</h1>
            <p className="lede">Paste any URL. A real browser reads the page and checks it for the measured tells of AI-made design. The score is free; the full report names every tell, where it is, and how to fix it.</p>
          </div>
          <Art name="slop" priority />
        </div>
      </section>

      <section className="section slop-section" aria-label="Score a page">
        <div className="wrap slop-hero-tool"><SlopTool /></div>
      </section>

      <section className="section" aria-labelledby="tells-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="tells-h" className="h2">What it looks for</h2>
              <p className="lede">{DETECTORS.length} deterministic checks over what the browser rendered. No model decides your score; the same page always gets the same number. Here are the classic ten.</p>
            </div>
          </header>
          <ol className="plates">
            {classic.map((d) => (
              <li key={d.id} className="plate">
                <TellSpecimen id={d.id} />
                <div className="plate-text">
                  <h3>{d.label}</h3>
                  <p>{d.why}</p>
                  <span className="plate-meta"><code>{d.id}</code></span>
                </div>
              </li>
            ))}
          </ol>
          <div className="plates-more">
            <div className="plates-more-art" aria-hidden>{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div>
            <div>
              <h3>{more} more tells, in the full report</h3>
              <p>Measured in the browser on every read: type, layout, motion, iconography and theme tells we keep to ourselves, so the score stays hard to game. Pro reports name each one on your page and give the fix.</p>
              <a className="btn-pill" href="/pricing">See Pro</a>
            </div>
          </div>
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
          <figure className="calib" aria-label="Calibration result">
            <div className="calib-row">
              <span className="calib-label">Hand-made sites marked generic</span>
              <span className="calib-bar"><i style={{ width: `${Math.max(1, calibration.falseAlarmRate * 100)}%` }} /></span>
              <b>{pct(calibration.falseAlarmRate)}</b>
              <small>of {calibration.n.human} sites by design teams</small>
            </div>
            <div className="calib-row is-ai">
              <span className="calib-label">AI-built pages with some or many tells</span>
              <span className="calib-bar"><i style={{ width: `${calibration.flaggedRate * 100}%` }} /></span>
              <b>{pct(calibration.flaggedRate)}</b>
              <small>of {calibration.n.ai} pages from AI app builders</small>
            </div>
            <figcaption>Measured {new Date(calibration.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.</figcaption>
          </figure>
        </div>
      </section> : null}

      <section className="section" aria-labelledby="cli-h">
        <div className="wrap term-line">
          <h2 id="cli-h" className="h3">Score pages in your terminal</h2>
          <p>Free and open source. Add <code className="kbd">--brand DESIGN.md</code> to see how close a page is to your brand.</p>
          <CopyCmd cmd="npx designlang slop linear.app" hint="" />
        </div>
      </section>
    </main>
  );
}
