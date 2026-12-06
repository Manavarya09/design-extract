import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { pageMeta } from '../../lib/seo/meta.js';
import { awardsView, boardRows, palette, fmtDate, periodLabel } from '../../lib/awards/view.js';
import { METHOD_VERSION } from '../../lib/awards/crafts.js';
import { kindById } from '../../lib/awards/categories.js';
import Board from './Board';
import { AwardsNav, Palette, CraftBars, short } from './parts.js';
import '../marketing.css';
import './awards.css';

export const metadata = pageMeta({
  title: 'Design awards, measured: the designlang site board',
  description: 'Real websites ranked on measured design: type, colour, spacing, motion, accessibility and how generic they look. No votes, no jury, no paid places.',
  path: '/awards',
});

const REASONS = { blocked: 'Bot check', thin: 'Too thin', incomplete: 'Incomplete', 'no-score': 'No score' };

export default function AwardsPage() {
  const view = awardsView();
  const rows = boardRows(view);
  const week = view.periods.week[0];
  const top = view.overall.slice(0, 3);
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Awards', '/awards']])] }} />
      <section className="aw-hero">
        <div className="wrap">
          <AwardsNav current="/awards" />
          <div className="aw-plate">
            <div>
              <p className="aw-kicker">designlang awards · method {METHOD_VERSION} · as of {fmtDate(view.asOf)}</p>
              <h1>Design awards, <em>measured</em>.</h1>
              <p>Every site here was read in a real browser and scored on what was found: type, colour, spacing, motion, accessibility and how generic it looks. Nobody votes, nobody pays to rank, and every number links to the reading it came from.</p>
              <div className="aw-plate-actions">
                <a className="aw-btn" href="/awards/claim">Claim your site</a>
                <a className="aw-btn is-line" href="/awards/method">How the score works</a>
              </div>
            </div>
            {week ? (
              <div className="aw-week">
                <p className="aw-kicker">Site of the week · {periodLabel(week)}</p>
                {week.winners.map((s) => (
                  <a key={s.host} href={`/awards/${s.host}`}>
                    <b>{s.name}</b>
                    <span className="aw-fig">{short(s.result.overall)} of 100 · {s.host}</span>
                    <Palette colors={palette(s)} />
                  </a>
                ))}
                <p>The best score among the {week.reads} sites read that week. It is the latest week with readings. <a className="aw-link" href="/awards/winners" style={{ color: '#fff' }}>All winners</a></p>
              </div>
            ) : null}
          </div>
          <div className="aw-podium">
            {top.map((r) => (
              <a key={r.site.host} className="aw-pod" href={`/awards/${r.site.host}`}>
                <Palette colors={palette(r.site)} />
                <span className="aw-pod-rank">No. {r.rank} overall</span>
                <span className="aw-pod-name">{r.site.name}</span>
                <small>{kindById(r.site.kind).label} · {r.site.host}</small>
                <span className="aw-pod-foot">
                  <span className="aw-pod-score aw-fig">{short(r.value)}</span>
                  <CraftBars crafts={r.site.result.crafts} />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="board-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="board-h" className="h2">The board</h2>
              <p className="lede">{view.sites.length} sites scored. Pick a kind of site and a size league to see who leads it, or rank by one craft.</p>
            </div>
            <span className="count-pill">Readings from {fmtDate(view.sites.map((s) => s.readAt).sort()[0])} to {fmtDate(view.asOf)}</span>
          </header>
          <Board rows={rows} />
          <p className="aw-note" style={{ marginTop: 14 }}>Equal scores share a rank. The six bars in each row are type, colour, spacing and consistency, accessibility, motion and least generic, in that order. Size leagues come from the number of elements on the page that was read, not from the size of the company. <a href="/awards/method">Read the method</a>.</p>
        </div>
      </section>

      <section className="section" aria-labelledby="refused-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="refused-h" className="h2">Read, but not scored</h2>
              <p className="lede">{view.refused.length} readings got no score. A bot-check page or a thin reading says nothing about a site's design, so it is left off the board until a new reading works.</p>
            </div>
          </header>
          <ul className="aw-refused">
            {view.refused.map((r) => (
              <li key={r.host}><b>{r.name} <code>{REASONS[r.reason]}</code></b>{r.detail} Read on {fmtDate(r.readAt)}.</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="aw-claim">
            <div>
              <h2>Is your site on the board, or should it be?</h2>
              <p>Prove you own the domain with a meta tag or a DNS record. You get a badge that shows your live rank, a certificate image, and a new reading when your design changes. You can also hide or remove your page. It is free, and it never changes a score.</p>
            </div>
            <div className="aw-claim-side">
              <a className="aw-btn is-ink" href="/awards/claim">Claim your site</a>
              <a className="aw-link" href="/#demo">Not read yet? Read your site first</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
