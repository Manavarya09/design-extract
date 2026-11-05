import Art from '../components/Art';
import CopyCmd from '../components/CopyCmd';
import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { launchData } from '../../lib/launch-data.js';
import '../marketing.css';
import '../launch.css';

export const metadata = {
  title: 'DesignBench: how accurate is design extraction? — designlang',
  description: 'An open benchmark of design extraction against hand-sourced ground truth: official brand colours that are actually on the page, and the font that renders body text. Every result is published, misses included.',
  alternates: { canonical: 'https://designlang.app/bench' },
  openGraph: { title: 'DesignBench — designlang', description: 'Open accuracy benchmark for design extraction, misses included.', images: ['/opengraph-image'] },
};

const pct = (h, n) => (n ? Math.round((h / n) * 100) : 0);
const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

function Mark({ score, ok, value }) {
  if (score === null || score === undefined) return <span className="na">not scored</span>;
  if (!ok) return <span className="miss">failed</span>;
  return <span className={score ? 'hit' : 'miss'}>{score ? '✓' : '✗'} <span className="mono">{value ?? '—'}</span></span>;
}

export default function BenchPage() {
  const bench = launchData('bench');
  const history = launchData('bench-history') || [];
  const holdoutSites = launchData('bench-holdout')?.sites?.length;
  if (!bench) return <main className="wrap" style={{ padding: '96px 0' }}><h1 className="h1">DesignBench</h1><p className="lede">The first run is being measured. Check back soon.</p></main>;
  const d = bench.summary.designlang;
  const r = bench.summary.dembrandt;
  const misses = bench.sites.filter((s) => s.designlang && (s.designlang.score.color === false || s.designlang.score.font === false || !s.designlang.ok));
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['DesignBench', '/bench']])] }} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <h1 className="h1">DesignBench: <strong>measured</strong>, misses included</h1>
            <p className="lede">How often does a design extractor get a brand&apos;s primary colour and body font right? We checked {bench.sites.length} sites against their official brand sources and published every result.</p>
            <div className="pg-hero-cta"><CopyCmd cmd="node bench/run.mjs" hint="" /></div>
          </div>
          <Art name="bench" priority />
        </div>
      </section>

      <section className="section" aria-labelledby="totals-h">
        <div className="wrap launch-split">
          <div>
            <h2 id="totals-h" className="h2">designlang {bench.tools.designlang} against Dembrandt {bench.tools.dembrandt}</h2>
            <p className="lede">Run on {day(bench.date)}, one site at a time on the same machine, alternating which tool goes first.</p>
            <p className="launch-body">A colour counts as right within ΔE {bench.colorTolerance} of an official brand colour that is actually painted on the homepage. Sites whose brand colour is not on the page are not scored for colour.</p>
          </div>
          <dl className="stat-tiles">
            <div className="stat-tile is-lime"><dt>Primary colour right, designlang</dt><dd>{pct(d.colorHits, d.colorSites)}%<small>{d.colorHits} of {d.colorSites}</small></dd></div>
            <div className="stat-tile"><dt>Dembrandt</dt><dd>{pct(r.colorHits, r.colorSites)}%<small>{r.colorHits} of {r.colorSites}</small></dd></div>
            <div className="stat-tile is-navy"><dt>Body font right, designlang</dt><dd>{pct(d.fontHits, d.fontSites)}%<small>Dembrandt {pct(r.fontHits, r.fontSites)}%</small></dd></div>
          </dl>
        </div>
      </section>

      {misses.length ? (
        <section className="section" aria-labelledby="miss-h">
          <div className="wrap">
            <header className="pg-section-head"><div><h2 id="miss-h" className="h2">Where designlang got it wrong</h2><p className="lede">Each miss is a test case we work from. They are listed first on purpose.</p></div></header>
            <div className="ltable-wrap">
              <table className="ltable">
                <thead><tr><th>Site</th><th>Official</th><th>designlang read</th><th>Why it matters</th></tr></thead>
                <tbody>
                  {misses.map((s) => (
                    <tr key={s.site}>
                      <td className="mono">{s.site}</td>
                      <td>{s.primary.map((h) => <span key={h} className="mono"><i className="sw" style={{ background: h }} />{h} </span>)}{s.font?.[0] ? <span className="na"> · {s.font[0]}</span> : null}</td>
                      <td className="mono">{s.designlang.ok ? <>{s.designlang.predicted?.primary ? <><i className="sw" style={{ background: s.designlang.predicted.primary }} />{s.designlang.predicted.primary}</> : '—'} · {s.designlang.predicted?.font || '—'}</> : 'read failed'}</td>
                      <td className="na">{s.evidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section" aria-labelledby="all-h">
        <div className="wrap">
          <header className="pg-section-head"><div><h2 id="all-h" className="h2">Every site</h2><p className="lede">Ground truth, sources and both tools&apos; answers.</p></div></header>
          <div className="ltable-wrap">
            <table className="ltable">
              <thead><tr><th>Site</th><th>designlang colour</th><th>designlang font</th><th>Dembrandt colour</th><th>Dembrandt font</th><th>Source</th></tr></thead>
              <tbody>
                {bench.sites.map((s) => (
                  <tr key={s.site}>
                    <td className="mono">{s.site}</td>
                    <td><Mark score={s.designlang?.score.color} ok={s.designlang?.ok} value={s.designlang?.predicted?.primary} /></td>
                    <td><Mark score={s.designlang?.score.font} ok={s.designlang?.ok} value={s.designlang?.predicted?.font} /></td>
                    <td><Mark score={s.dembrandt?.score.color} ok={s.dembrandt?.ok} value={s.dembrandt?.predicted?.primary} /></td>
                    <td><Mark score={s.dembrandt?.score.font} ok={s.dembrandt?.ok} value={s.dembrandt?.predicted?.font} /></td>
                    <td>{s.sources?.[0] ? <a href={s.sources[0]} rel="nofollow noreferrer" target="_blank">source</a> : <span className="na">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {history.length > 1 ? (
        <section className="section" aria-labelledby="hist-h">
          <div className="wrap">
            <header className="pg-section-head"><div><h2 id="hist-h" className="h2">Every run so far</h2></div></header>
            <div className="ltable-wrap">
              <table className="ltable">
                <thead><tr><th>Date</th><th>designlang</th><th>Sites</th><th>Primary colour</th><th>Body font</th></tr></thead>
                <tbody>
                  {[...history].reverse().map((h) => (
                    <tr key={h.file}><td>{day(h.date)}</td><td className="mono">{h.tools.designlang}</td><td>{h.n}</td><td className="num">{pct(h.summary.designlang.colorHits, h.summary.designlang.colorSites)}%</td><td className="num">{pct(h.summary.designlang.fontHits, h.summary.designlang.fontSites)}%</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>Run it yourself</h2>
              <p>The site list, the sources, the scorer and the runner are all in the repo. {holdoutSites ? `A ${holdoutSites}-site holdout` : 'A holdout set'} no extraction change has seen keeps us honest.</p>
            </div>
            <div className="cta-band-actions">
              <CopyCmd cmd="git clone https://github.com/Manavarya09/design-extract && node bench/run.mjs" hint="" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
