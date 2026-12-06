import JsonLd from '../../components/marketing/JsonLd';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';
import { pageMeta } from '../../../lib/seo/meta.js';
import { awardsView, palette, fmtDate, periodLabel } from '../../../lib/awards/view.js';
import { METHOD_VERSION } from '../../../lib/awards/crafts.js';
import { strengths } from '../../../lib/awards/copy.js';
import { AwardsNav, Palette, short } from '../parts.js';
import '../../marketing.css';
import '../awards.css';

export const metadata = pageMeta({
  title: 'Award winners: best type, colour, motion and more, measured',
  description: 'The current designlang award winners: site of the week and month, and the best site for each craft. Every winner is decided by measurement and dated.',
  path: '/awards/winners',
});

function Winner({ site, kicker, score, text, lead = false, foot }) {
  return (
    <article className={`aw-trophy${lead ? ' is-lead' : ''}`}>
      <Palette colors={palette(site)} />
      <p className="aw-kicker">{kicker}</p>
      <h3><a href={`/awards/${site.host}`}>{site.name}</a></h3>
      <span className="aw-trophy-score">{short(score)}</span>
      {text ? <p>{text}</p> : null}
      <small className="aw-trophy-foot">{foot}</small>
    </article>
  );
}

export default function WinnersPage() {
  const view = awardsView();
  const { week, month, day } = view.periods;
  const improved = view.improved;
  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Awards', '/awards'], ['Winners', '/awards/winners']])] }} />
      <section className="aw-hero">
        <div className="wrap">
          <AwardsNav current="/awards/winners" />
          <p className="aw-kicker">designlang awards · method {METHOD_VERSION} · as of {fmtDate(view.asOf)}</p>
          <h1 className="h1">The <strong>winners</strong></h1>
          <p className="lede" style={{ maxWidth: '62ch' }}>Each award goes to the best measured score, never to a vote. The last reading on the board was taken on {fmtDate(view.asOf)}, so the awards below are as of that date and stay dated until new readings arrive.</p>
        </div>
      </section>

      <section className="section" aria-labelledby="time-h" style={{ paddingTop: 48 }}>
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="time-h" className="h2">Site of the week and month</h2>
              <p className="lede">The best overall score among the sites read in that period. A period with no readings has no winner.</p>
            </div>
          </header>
          <div className="aw-win">
            {[[week[0], 'week'], [month[0], 'month']].filter(([p]) => p).flatMap(([p, unit]) => p.winners.map((s) => (
              <Winner key={`${unit}${s.host}`} lead site={s} score={p.value}
                kicker={`Site of the ${unit} · ${periodLabel(p)}`}
                text={strengths(s, 1)[0].text}
                foot={`Best of ${p.reads} sites read ${unit === 'week' ? 'that week' : 'that month'}${p.sharedBy > 1 ? `, shared by ${p.sharedBy}` : ''}. The latest ${unit} with readings.`} />
            )))}
          </div>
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
          <div className="aw-win">
            {view.crafts.flatMap((a) => a.winners.map((s) => (
              <Winner key={`${a.id}${s.host}`} site={s} score={a.value}
                kicker={a.award}
                text={s.result.crafts[a.id].evidence.slice(0, 2).map((e) => `${e.label}: ${e.value}`).join('. ')}
                foot={<>{a.topScoreCount > 1 ? `${a.topScoreCount} sites scored ${short(a.value)}; the tie-break decided it. ` : ''}{a.runnersUp.length ? <>Next: {a.runnersUp.map((r) => `${r.site.name} ${short(r.value)}`).join(', ')}. </> : null}<a className="aw-link" href={`/awards?craft=${a.id}`}>Full ranking</a></>} />
            )))}
          </div>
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
            <div className="aw-win">
              {improved.winners.map((w) => (
                <Winner key={w.site.host} site={w.site} score={`+${w.change.delta}`} kicker="Most improved"
                  text={`From ${short(w.change.from)} on ${fmtDate(w.change.fromDate)} to ${short(w.change.to)} on ${fmtDate(w.change.toDate)}.`}
                  foot={`Of ${improved.eligible.length} sites read more than once.`} />
              ))}
            </div>
          ) : (
            <div className="aw-card is-wide">
              <h3>No winner yet</h3>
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
            <table className="aw-archive">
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
