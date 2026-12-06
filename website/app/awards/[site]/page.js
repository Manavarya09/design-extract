import { notFound } from 'next/navigation';
import JsonLd from '../../components/marketing/JsonLd';
import { breadcrumbLd } from '../../../lib/marketing/schema.js';
import { pageMeta } from '../../../lib/seo/meta.js';
import { awardsView, siteView, palette, fmtDate } from '../../../lib/awards/view.js';
import { CRAFTS, METHOD_VERSION } from '../../../lib/awards/crafts.js';
import { kindById, leagueById } from '../../../lib/awards/categories.js';
import { strengths, fixes, headline } from '../../../lib/awards/copy.js';
import { improvement } from '../../../lib/awards/rank.js';
import { AwardsNav, Ribbon, Mark, short } from '../parts.js';
import OwnerNotice from '../OwnerNotice';
import '../../marketing.css';
import '../awards.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return awardsView().sites.map((s) => ({ site: s.host }));
}

export async function generateMetadata({ params }) {
  const { site: host } = await params;
  const v = siteView(host);
  if (!v) return { title: 'Not on the board', robots: { index: false, follow: true } };
  const { site, stand } = v;
  return pageMeta({
    title: `${site.name}: ranked ${stand.overall.rank} of ${stand.overall.of} in the designlang awards`,
    description: `${site.host} scores ${short(site.result.overall)} of 100 on measured design. Its strengths, three fixes and the evidence behind every number. Read on ${fmtDate(site.readAt)}.`,
    path: `/awards/${site.host}`,
  });
}

const place = (s) => (s ? <>{s.rank}{s.tied ? <small> tied</small> : null}<small> of {s.of}</small></> : <small>not placed</small>);

export default async function AwardsSitePage({ params }) {
  const { site: host } = await params;
  const v = siteView(host);
  if (!v) notFound();
  const { site, stand, honours } = v;
  const r = site.result;
  const kind = kindById(site.kind);
  const league = leagueById(site.league);
  const good = strengths(site);
  const todo = fixes(site);
  const change = improvement(site);
  const colors = palette(site, 8);

  return (
    <main>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Awards', '/awards'], [site.name, `/awards/${site.host}`]])] }} />
      <section className="aw-hero">
        <div className="wrap">
          <AwardsNav />
          <OwnerNotice host={site.host} />
          <div className="aw-cert" data-awards-page>
            <span className="aw-cert-band" aria-hidden="true">{colors.map((c) => <i key={c} style={{ background: c }} />)}</span>
            <div className="aw-cert-top">
              <span>designlang awards · method {METHOD_VERSION}</span>
              <span>Read on {fmtDate(site.readAt)} · <a href={site.evidence.reading}>the reading</a></span>
            </div>
            <div className="aw-cert-grid">
              <div>
                <h1>{site.name}</h1>
                <p className="aw-cert-host"><a href={`https://${site.host}`} rel="nofollow noopener">{site.host}</a> · {kind.label} · {league ? `${league.label} league` : 'no league'}</p>
                <p className="aw-cert-line">{headline(site, stand)}</p>
                {honours.length ? (
                  <div className="aw-ribbons">{honours.map((h) => <Ribbon key={`${h.label}${h.note}`} note={h.note}>{h.label}</Ribbon>)}</div>
                ) : null}
              </div>
              <div className="aw-cert-score">
                <Mark value={r.overall} size={64} />
                <b>{short(r.overall)}</b>
                <span>of 100, overall</span>
              </div>
            </div>
            <dl className="aw-stand">
              <div><dt>Overall</dt><dd>{place(stand.overall)}</dd></div>
              <div><dt>Among {kind.plural}</dt><dd>{place(stand.kind)}</dd></div>
              <div><dt>{league ? `${league.label} league (${league.range})` : 'Size league'}</dt><dd>{place(stand.league)}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="good-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="good-h" className="h2">What {site.name} does well</h2>
              <p className="lede">Its highest craft scores, with the measurements behind them.</p>
            </div>
          </header>
          <div className="aw-two">
            {good.map((g) => (
              <article key={g.craft} className={`aw-card tone-lime${good.length < 3 ? ' is-half' : ''}`}>
                <div className="aw-card-top"><span>{g.label}</span><b>{short(g.score)}</b></div>
                <p style={{ color: 'var(--fg)' }}>{g.text}</p>
                <p className="aw-gain" style={{ color: 'var(--fg-2)' }}>Ranked {stand.crafts[g.craft].rank}{stand.crafts[g.craft].tied ? ' (tied)' : ''} of {stand.crafts[g.craft].of} for this craft</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="fix-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="fix-h" className="h2">Three fixes</h2>
              <p className="lede">The changes that would move the score most, in order. Each one names what was measured.</p>
            </div>
          </header>
          <div className="aw-two">
            {todo.map((f, i) => (
              <article key={f.title} className="aw-card">
                <span className="aw-fix-n">{i + 1}</span>
                <h3>{f.title}</h3>
                <p>{f.detail}</p>
                <p className="aw-gain">{f.label}{f.upTo ? ` · this craft has up to ${f.upTo} points of the overall score left to gain` : ''}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="ev-h">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 id="ev-h" className="h2">Every number, and where it came from</h2>
              <p className="lede">Six crafts make the overall score. Each row shows the score, its share of the total, its source and the measurements, with the section of the reading to check them in.</p>
            </div>
            <span className="count-pill"><a href={site.evidence.reading}>Open the reading file</a></span>
          </header>
          <div className="aw-sheet">
            {CRAFTS.map((c) => {
              const craft = r.crafts[c.id];
              const s = stand.crafts[c.id];
              return (
                <article key={c.id} className="aw-craft" id={c.id}>
                  <div>
                    <h3>{c.label}</h3>
                    <p className="aw-craft-meta">{craft.measured ? `${r.weights[c.id]}% of the overall score` : 'not counted'}{s ? ` · rank ${s.rank}${s.tied ? ' tied' : ''} of ${s.of}` : ''}</p>
                  </div>
                  <div className="aw-craft-score">
                    {craft.measured ? short(craft.score) : '–'}
                    {craft.measured ? <span className="aw-meter"><b style={{ width: `${craft.score}%` }} /></span> : <small>not measured</small>}
                  </div>
                  <div>
                    <dl className="aw-evidence">
                      {craft.evidence.map((e, i) => (
                        <div key={i}><dt>{e.label}</dt><dd>{e.value}<small>Reading: {e.where}</small></dd></div>
                      ))}
                    </dl>
                    <p className="aw-source">{craft.note ? `${craft.note} ` : ''}Source: {craft.source}. <a className="aw-link" href={`/awards/method#${c.id}`}>How it is scored</a></p>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="aw-note" style={{ marginTop: 14 }}>
            Overall {short(r.overall)} is the weighted mean of the crafts above. The extractor's own Design System Score for this reading is {r.extractor.overall} (grade {r.extractor.grade}); it does not count motion or genericness, so the two differ.
            {' '}Evidence: <a href={site.evidence.reading}>the reading</a>, <a href={site.evidence.tokens}>the design tokens</a>, <a href={site.evidence.book}>the brand book</a>.
            {site.history.length > 1 && change ? ` This site has ${site.history.length} readings. Between ${fmtDate(change.fromDate)} and ${fmtDate(change.toDate)} its score ${change.delta === 0 ? 'did not change' : `moved by ${change.delta > 0 ? '+' : ''}${change.delta}`}.` : ''}
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="aw-claim">
            <div>
              <h2>Do you run {site.host}?</h2>
              <p>Claim this page by proving you own the domain. You get a badge with the live rank, a certificate image and a new reading when the design changes. You can also hide the page or remove it. Claiming is free and does not change the score.</p>
            </div>
            <div className="aw-claim-side">
              <a className="aw-btn is-ink" href={`/awards/claim?site=${site.host}`}>Claim this page</a>
              <a className="aw-link" href="/takedown">Ask for removal without an account</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
