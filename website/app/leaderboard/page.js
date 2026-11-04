import Art from '../components/Art';
import CopyCmd from '../components/CopyCmd';
import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { launchData } from '../../lib/launch-data.js';
import '../marketing.css';
import '../launch.css';

export const metadata = {
  title: 'AI Design Leaderboard: which model designs on brand? — designlang',
  description: 'Each AI model builds the same screens for the same fictional brands. A real browser renders every page and designlang measures how close it stayed to the brand and how generic it looks. Every run is listed, failures included.',
  alternates: { canonical: 'https://designlang.app/leaderboard' },
  openGraph: { title: 'AI Design Leaderboard — designlang', description: 'Which AI model designs on brand? Measured, not judged.' },
};

const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

function Meter({ value, generic = false }) {
  if (value == null) return <span className="na">no passing runs</span>;
  return (
    <span className={`meter${generic ? ' is-generic' : ''}`}>
      <span className="meter-bar"><i style={{ width: `${value}%` }} /></span>
      <b>{value}</b>
    </span>
  );
}

export default function LeaderboardPage() {
  const lb = launchData('leaderboard');
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Leaderboard', '/leaderboard']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">Which AI designs <strong>on brand</strong>?</h1>
            <p className="lede">Every model gets the same brand file and the same screens to build. A real browser renders each page, and designlang measures how close it stayed to the brand and how generic it looks. Measured, not judged.</p>
          </div>
          <Art name="leaderboard" priority />
        </div>
      </section>

      {lb ? (
        <>
          <section className="section" aria-labelledby="table-h">
            <div className="wrap">
              <header className="pg-section-head">
                <div>
                  <h2 id="table-h" className="h2">The table</h2>
                  <p className="lede">Run on {day(lb.date)}: {lb.briefs.length} brands × {lb.prompts.length} screens per model. On brand is higher-is-better; generic look is lower-is-better.</p>
                </div>
              </header>
              <div className="ltable-wrap">
                <table className="ltable">
                  <thead><tr><th>#</th><th>Model</th><th>On brand</th><th>Generic look</th><th>Failed runs</th></tr></thead>
                  <tbody>
                    {lb.table.map((row, i) => (
                      <tr key={row.model}>
                        <td>{row.ranked === false ? <span className="na" title="Not ranked">—</span> : <span className={`rank${i === 0 ? ' is-1' : ''}`}>{i + 1}</span>}</td>
                        <td><b>{row.label}</b><br /><span className="na">{row.vendor}</span></td>
                        <td><Meter value={row.onBrand} /></td>
                        <td><Meter value={row.generic} generic /></td>
                        <td className="num">{row.failures} <span className="na">of {row.n}</span>{row.ranked === false ? <><br /><span className="na">Not ranked: most runs returned nothing</span></> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="ix-optout" style={{ marginTop: 12 }}>A failed run (no reply, something other than one complete HTML page, or a page that would not render) counts against its model and is left out of the averages. Runs the provider dropped were tried once more. A model is ranked only when at least three in four of its runs completed. Models were called through Atlas Cloud; the run cost ${lb.spentUsd.toFixed(2)}.</p>
            </div>
          </section>

          <section className="section" aria-labelledby="briefs-h">
            <div className="wrap">
              <header className="pg-section-head">
                <div>
                  <h2 id="briefs-h" className="h2">The brands</h2>
                  <p className="lede">Five fictional brands, each a DESIGN.md with colours, fonts, corners and a spacing grid. None of them is a real company.</p>
                </div>
              </header>
              <div className="briefs">
                {lb.briefs.map((b) => (
                  <article key={b.id} className="brief">
                    <h3>{b.id[0].toUpperCase() + b.id.slice(1)}</h3>
                    <div className="brief-chips">{['primary', 'secondary', 'accent'].map((k) => b.brand.colors[k] ? <i key={k} style={{ background: b.brand.colors[k] }} title={`${k} ${b.brand.colors[k]}`} /> : null)}</div>
                    <p>{b.brand.fonts.join(' · ')}{b.brand.radii.length ? ` · ${b.brand.radii.join('/')}px corners` : ''}</p>
                  </article>
                ))}
              </div>
              <p className="ix-optout" style={{ marginTop: 12 }}>Screens: {lb.prompts.map((p) => p.label).join(', ')}.</p>
            </div>
          </section>
        </>
      ) : (
        <section className="section"><div className="wrap"><p className="lede">The first run is being measured. Check back soon.</p></div></section>
      )}

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>Run it yourself</h2>
              <p>The briefs, prompts, runner and scorer are open source. Bring your own key and a spending cap.</p>
            </div>
            <div className="cta-band-actions">
              <CopyCmd cmd="ATLAS_API_KEY=… node leaderboard/run.mjs --cap 5" hint="" />
              <a className="btn-pill" href="/labs">Private evals</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
