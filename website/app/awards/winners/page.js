import JsonLd from '../../components/marketing/JsonLd';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';
import { pageMeta } from '../../../lib/seo/meta.js';
import { awardsView, palette, fmtDate, periodLabel } from '../../../lib/awards/view.js';
import { strengths } from '../../../lib/awards/copy.js';
import { AwardsNav, Palette, short } from '../parts.js';
import '../../marketing.css';
import '../awards.css';

export const metadata = pageMeta({
  title: 'Award winners: best type, colour, motion and more, measured',
  description: 'The current designlang award winners: site of the week and month, and the best site for each craft. Every winner is decided by measurement and dated.',
  path: '/awards/winners',
});

function Winner({ site, label, when, score, text, foot }) {
  return (
    <li>
      <span className="aw-row-label">{label}{when ? <small>{when}</small> : null}</span>
      <div className="aw-row-text">
        <h3><a href={`/awards/${site.host}`}>{site.name}</a> <Palette colors={palette(site)} /></h3>
        {text ? <p>{text}</p> : null}
        <p>{foot}</p>
      </div>
      <span className="aw-row-fig">{typeof score === 'number' ? short(score) : score}</span>
    </li>
  );
}

export default function WinnersPage() {
  const view = awardsView();
  const { week, month, day } = view.periods;
  const improved = view.improved;
  return (
    <main className="aw">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Awards', '/awards'], ['Winners', '/awards/winners']])] }} />
      <section className="aw-top">
        <div className="wrap">
          <AwardsNav current="/awards/winners" asOf={fmtDate(view.asOf)} />
          <h1 className="h1">The <strong>winners</strong></h1>
          <p className="lede" style={{ maxWidth: '62ch' }}>Each award goes to the best measured score, never to a vote. The last reading on the board was taken on {fmtDate(view.asOf)}, so the awards below are as of that date and stay dated until new readings arrive.</p>
        </div>
      </section>

      <section className="section" aria-labelledby="time-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="time-h" className="h2">Site of the week and month</h2>
              <p className="lede">The best overall score among the sites read in that period. A period with no readings has no winner.</p>
            </div>
          </header>
          <ul className="aw-ledger">
            {[[week[0], 'week'], [month[0], 'month']].filter(([p]) => p).flatMap(([p, unit]) => p.winners.map((s) => (
              <Winner key={`${unit}${s.host}`} site={s} score={p.value}
                label={`Site of the ${unit}`} when={periodLabel(p)}
                text={strengths(s, 1)[0].text}
                foot={`Best of ${p.reads} sites read ${unit === 'week' ? 'that week' : 'that month'}${p.sharedBy > 1 ? `, shared by ${p.sharedBy}` : ''}. The latest ${unit} with readings.`} />
            )))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="craft-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="craft-h" className="h2">Best in each craft</h2>
              <p className="lede">The highest score for each craft across all {view.sites.length} scored sites. A tie goes to the site with more evidence behind the score, then to the higher overall score. If those are equal too, the award is shared.</p>
            </div>
          </header>
          <ul className="aw-ledger">
            {view.crafts.flatMap((a) => a.winners.map((s) => (
              <Winner key={`${a.id}${s.host}`} site={s} score={a.value}
                label={a.award}
                text={s.result.crafts[a.id].evidence.slice(0, 2).map((e) => `${e.label}: ${e.value}`).join('. ')}
                foot={<>{a.topScoreCount > 1 ? `${a.topScoreCount} sites scored ${short(a.value)}; the tie-break decided it. ` : ''}{a.runnersUp.length ? <>Next: {a.runnersUp.map((r) => `${r.site.name} ${short(r.value)}`).join(', ')}. </> : null}<a href={`/awards?craft=${a.id}`}>Full ranking</a></>} />
            )))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="improved-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="improved-h" className="h2">Most improved</h2>
              <p className="lede">For a site read more than once: its newest overall score minus the one before, both under the same method version. Only a rise counts.</p>
            </div>
          </header>
          {improved.winners.length ? (
            <ul className="aw-ledger">
              {improved.winners.map((w) => (
                <Winner key={w.site.host} site={w.site} score={`+${w.change.delta}`} label="Most improved"
                  text={`From ${short(w.change.from)} on ${fmtDate(w.change.fromDate)} to ${short(w.change.to)} on ${fmtDate(w.change.toDate)}.`}
                  foot={`Of ${improved.eligible.length} sites read more than once.`} />
              ))}
            </ul>
          ) : (
            <div className="aw-lead" style={{ marginTop: 0 }}>
              <span>No winner yet</span>
              <p>
                {improved.eligible.length
                  ? `${improved.eligible.map((e) => `${e.site.name} was read on ${fmtDate(e.change.fromDate)} and ${fmtDate(e.change.toDate)} and scored ${short(e.change.to)} both times`).join('; ')}. No site has a second reading with a higher score, so this award is not given.`
                  : 'No site has been read twice yet, so this award is not given.'}
                {' '}Owners who claim their page can ask for a new reading after they change their design.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="section" aria-labelledby="past-h" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="past-h" className="h2">Every period with readings</h2>
              <p className="lede">Days, weeks and months in which sites were read, newest first. Weeks run Monday to Sunday.</p>
            </div>
          </header>
          <div className="aw-table-wrap">
            <table className="aw-table">
              <thead><tr><th>Award</th><th>Period</th><th>Winner</th><th className="num">Score</th><th className="num">Sites read</th></tr></thead>
              <tbody>
                {[...month.map((p) => ['Site of the month', p]), ...week.map((p) => ['Site of the week', p]), ...day.map((p) => ['Site of the day', p])].map(([label, p]) => (
                  <tr key={`${label}${p.key}`}>
                    <td>{label}</td>
                    <td>{periodLabel(p)}</td>
                    <td>{p.winners.map((s, i) => <span key={s.host}>{i ? ', ' : ''}<a href={`/awards/${s.host}`}>{s.name}</a></span>)}</td>
                    <td className="num">{short(p.value)}</td>
                    <td className="num">{p.reads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
