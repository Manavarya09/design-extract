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
  openGraph: { title: 'AI Design Leaderboard — designlang', description: 'Which AI model designs on brand? Measured, not judged.', images: ['/opengraph-image'] },
};

const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// On-brand scores sit between 80 and 100, so the strip starts at 70: a
// 0-100 axis would draw every model as the same blur at the right edge.
const AXIS_MIN = 70;
const at = (v) => `${((Math.max(AXIS_MIN, v) - AXIS_MIN) / (100 - AXIS_MIN)) * 100}%`;

function RunStrip({ runs }) {
  return (
    <span className="strip-track">
      {runs.filter((r) => r.ok).map((r, i) => (
        <i key={i} style={{ left: at(r.onBrand) }} title={`${r.brief} · ${r.prompt}: ${r.onBrand}`} />
      ))}
    </span>
  );
}

const name = (id) => id[0].toUpperCase() + id.slice(1);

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
              <div className="sheet" role="table" aria-label="Leaderboard">
                <div className="sheet-head" role="row">
                  <span role="columnheader">Model</span>
                  <span role="columnheader" className="sheet-axis">
                    <span>Every run, on brand</span>
                    <span className="sheet-ticks">{[70, 80, 90, 100].map((t) => <i key={t} style={{ left: at(t) }}>{t}</i>)}</span>
                  </span>
                  <span role="columnheader">Failed</span>
                  <span role="columnheader" className="num">On brand</span>
                  <span role="columnheader" className="num">Generic</span>
                </div>
                {lb.table.map((row, i) => (
                  <div key={row.model} role="row" className={`sheet-row${row.ranked === false ? ' is-unranked' : ''}`}>
                    <span role="cell" className="sheet-model">
                      <b className="sheet-rank">{row.ranked === false ? '–' : i + 1}</b>
                      <span><b>{row.label}</b><small>{row.vendor}{row.ranked === false ? ' · not ranked, most runs returned nothing' : ''}</small></span>
                    </span>
                    <span role="cell"><RunStrip runs={(lb.runs || []).filter((r) => r.model === row.model)} /></span>
                    <span role="cell" className="strip-fail">{row.failures ? <><span aria-hidden>{'×'.repeat(Math.min(row.failures, 8))}</span> {row.failures}</> : <span className="na">0</span>}<span className="sr-only"> of {row.n} failed</span></span>
                    <span role="cell" className="num sheet-big">{row.onBrand ?? '–'}</span>
                    <span role="cell" className="num">{row.generic ?? '–'}</span>
                  </div>
                ))}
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
              <ul className="brands">
                {lb.briefs.map((b) => {
                  const cols = ['primary', 'secondary', 'accent'].map((k) => b.brand.colors[k]).filter(Boolean);
                  return (
                    <li key={b.id} className="brand-row">
                      <span className="brand-bar">{cols.map((c, j) => <i key={c} style={{ background: c, flex: j === 0 ? 3 : 1 }} title={c} />)}</span>
                      <b>{name(b.id)}</b>
                      <span className="brand-spec">{b.brand.fonts.join(', ')}</span>
                      <span className="brand-spec">{cols.join('  ')}</span>
                      <span data-keep-radius className="brand-corner" style={{ borderTopLeftRadius: b.brand.radii[0] ?? 0 }} title={`${b.brand.radii.join('/')}px corners`} />
                    </li>
                  );
                })}
              </ul>
              <p className="ix-optout" style={{ marginTop: 12 }}>Screens: {lb.prompts.map((p) => p.label).join(', ')}.</p>
            </div>
          </section>
        </>
      ) : (
        <section className="section"><div className="wrap"><p className="lede">The first run is being measured. Check back soon.</p></div></section>
      )}

      <section className="section" aria-labelledby="run-h">
        <div className="wrap term-line">
          <h2 id="run-h" className="h3">Run it yourself</h2>
          <p>The briefs, prompts, runner and scorer are open source. Bring your own key and a spending cap, or ask about <a href="/labs">private evals</a>.</p>
          <CopyCmd cmd="ATLAS_API_KEY=… node leaderboard/run.mjs --cap 5" hint="" />
        </div>
      </section>
    </main>
  );
}
