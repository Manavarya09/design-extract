import Art from '../components/Art';
import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import '../marketing.css';
import '../launch.css';

export const metadata = {
  title: 'designlang Labs: design evaluations for AI labs and app builders',
  description: 'Private design evaluations on the leaderboard engine: your model or app builder, your briefs and screens, measured in a real browser for brand fidelity and the generic look, with every score explained.',
  alternates: { canonical: 'https://designlang.app/labs' },
};

const EMAIL = 'manavarya0178@gmail.com';

const STEPS = [
  ['Your briefs', 'Bring brand files and screens that look like your users’ work, or use ours. Fictional brands are kept fictional.'],
  ['Your model', 'Point the runner at your model or app builder. Runs stay private; nothing is published without your say.'],
  ['Measured', 'Every page is rendered in a real browser and read with designlang: on-brand score, generic tells, failures.'],
  ['Explained', 'A written report with each score traced to what was measured, and the pages themselves.'],
];

export default function LabsPage() {
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Labs', '/labs']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">Design evals for <strong>AI labs</strong> and app builders</h1>
            <p className="lede">Find out how your model or app builder designs before your users do. Private runs on the engine behind the AI Design Leaderboard.</p>
          </div>
          <Art name="labs" priority />
        </div>
      </section>

      <section className="section" aria-labelledby="how-h">
        <div className="wrap">
          <header className="pg-section-head"><div><h2 id="how-h" className="h2">How a private eval runs</h2></div></header>
          <ol className="tells">
            {STEPS.map(([t, b]) => <li key={t}><h3>{t}</h3><p>{b}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>Talk to us</h2>
              <p>Write to <span className="ix-optout"><span>{EMAIL}</span></span> with what you build and what you want measured.</p>
            </div>
            <div className="cta-band-actions">
              <a className="btn-pill" href={`mailto:${EMAIL}?subject=${encodeURIComponent('designlang Labs')}`}>Email us</a>
              <a className="btn-pill" href="/leaderboard">See the leaderboard</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
