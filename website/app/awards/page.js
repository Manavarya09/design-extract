import JsonLd from '../components/marketing/JsonLd';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import { pageMeta } from '../../lib/seo/meta.js';
import { awardsView, boardRows, fmtDate, periodLabel } from '../../lib/awards/view.js';
import Board from './Board';
import { AwardsNav, short } from './parts.js';
import '../marketing.css';
import './awards.css';

export const metadata = pageMeta({
  title: 'Design awards, measured: the designlang site board',
  description: 'Real websites ranked on measured design: type, colour, spacing, motion, accessibility and how generic they look. No votes, no jury, no paid places.',
  path: '/awards',
});

const REASONS = { blocked: 'bot check', thin: 'too thin', incomplete: 'incomplete', 'no-score': 'no score' };

export default function AwardsPage() {
  const view = awardsView();
  const rows = boardRows(view);
  const week = view.periods.week[0];
  return (
    <main className="aw">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Awards', '/awards']])] }} />
      <section className="aw-top">
        <div className="wrap">
          <AwardsNav current="/awards" asOf={fmtDate(view.asOf)} />
          <h1 className="h1">Design awards, <strong>measured</strong></h1>
          <p className="lede" style={{ maxWidth: '64ch' }}>Every site here was read in a real browser and scored on what was found: type, colour, spacing, motion, accessibility and how generic it looks. Nobody votes, nobody pays to rank, and every number links to the reading it came from.</p>
          {week ? (
            <div className="aw-lead">
              <span>Site of the week<br />{periodLabel(week)}</span>
              <p>{week.winners.map((s, i) => <span key={s.host}>{i ? ' and ' : ''}<a href={`/awards/${s.host}`}><b>{s.name}</b></a></span>)} scored {short(week.value)} of 100, the best of the {week.reads} sites read that week. It is the latest week with readings.</p>
              <a className="aw-btn is-quiet" href="/awards/winners">All winners</a>
            </div>
          ) : null}
        </div>
      </section>

      <section className="section" aria-labelledby="board-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="board-h" className="h2">The board</h2>
              <p className="lede">{view.sites.length} sites scored, from readings taken between {fmtDate(view.sites.map((s) => s.readAt).sort()[0])} and {fmtDate(view.asOf)}. Pick a kind of site and a size league, or rank by one craft.</p>
            </div>
          </header>
          <Board rows={rows} />
          <p className="aw-note">Equal scores share a rank. The six bars in each row are type, colour, spacing and consistency, accessibility, motion and least generic, in that order. The colours are the ones measured on the site. Size leagues come from the number of elements on the page that was read, not from the size of the company. <a href="/awards/method">Read the method</a>.</p>
        </div>
      </section>

      <section className="section" aria-labelledby="refused-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="refused-h" className="h2">Read, but not scored</h2>
              <p className="lede">{view.refused.length} readings got no score. A bot-check page or a thin reading says nothing about a site's design, so it stays off the board until a new reading works.</p>
            </div>
          </header>
          <ul className="aw-refused">
            {view.refused.map((r) => (
              <li key={r.host}><b>{r.name}</b><code>{REASONS[r.reason]}</code><br />{r.detail} Read on {fmtDate(r.readAt)}.</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="aw-lead">
            <span>For site owners</span>
            <p>Prove you own the domain with a meta tag or a DNS record. You get a badge with your live rank, a certificate image and a new reading when your design changes. You can also hide or remove your page. It is free and it never changes a score. <a href="/#demo">Not read yet? Read your site first.</a></p>
            <a className="aw-btn" href="/awards/claim">Claim your site</a>
          </div>
        </div>
      </section>
    </main>
  );
}
