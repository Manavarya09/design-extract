import { notFound } from 'next/navigation';
import { SITE_URL } from '../../seo-config';
import { COMPARE_ORDER, BENCH, CHECKED, getComparison } from '../../../lib/marketing/compare.js';
import { compareLd } from '../../../lib/marketing/schema.js';
import JsonLd from '../../components/marketing/JsonLd';
import Faq from '../../components/marketing/Faq';
import Crumbs from '../../components/marketing/Crumbs';
import PillLink from '../../components/marketing/PillLink';
import CopyCmd from '../../components/CopyCmd';
import { DriftIllustration } from '../../components/Illustrations';
import '../../marketing.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return COMPARE_ORDER.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const c = getComparison(slug);
  if (!c) return {};
  const url = `${SITE_URL}/compare/${slug}`;
  return {
    title: c.title,
    description: c.description,
    alternates: { canonical: url },
    openGraph: { title: c.title, description: c.description, url, type: 'article' },
    twitter: { card: 'summary_large_image', title: c.title, description: c.description },
  };
}

function Edge({ edge, rival }) {
  if (edge === 'neutral') return null;
  const label = edge === 'us' ? 'designlang' : edge === 'them' ? rival : 'Even';
  return <span className={`mk-edge is-${edge}`}>{label}</span>;
}

export default async function ComparePage({ params }) {
  const { slug } = await params;
  const c = getComparison(slug);
  if (!c) notFound();
  const hasEdge = c.rows.some((r) => r[3] !== 'neutral');
  const [pre, strong, post] = c.h1;

  return (
    <main>
      <JsonLd data={compareLd({ slug, title: c.title, description: c.description, faq: c.faq })} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <Crumbs items={[['Compare', '/compare'], [c.name]]} />
            <span className="count-pill">Checked {CHECKED}</span>
            <h1 className="h1" style={{ marginTop: 18 }}>{pre}<strong>{strong}</strong>{post}</h1>
            <p className="lede">{c.lede}</p>
          </div>
          <div className="pg-art tone-grey" data-reveal><DriftIllustration /></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="mk-verdict">
            <article className="tile tone-lime">
              <span className="tile-chip">Pick designlang if</span>
              <ul className="mk-list">{c.verdict.us.map((t) => <li key={t}>{t}</li>)}</ul>
            </article>
            <article className="tile tone-purple">
              <span className="tile-chip">Pick {c.name} if</span>
              <ul className="mk-list">{c.verdict.them.map((t) => <li key={t}>{t}</li>)}</ul>
            </article>
            <article className="tile tone-grey">
              <span className="tile-chip">How to read this page</span>
              <p>{c.rivalFacts}</p>
            </article>
          </div>
        </div>
      </section>

      {c.bench && (
        <section className="section" id="benchmark">
          <div className="wrap">
            <header className="pg-section-head">
              <div>
                <h2 className="h2">The <strong>benchmark</strong></h2>
                <p className="lede">Eight sites, run on {BENCH.date}: designlang {BENCH.designlang.version} against {BENCH.rival.name} {BENCH.rival.version}.</p>
              </div>
              <a className="btn btn-sm" href={BENCH.repo} target="_blank" rel="noreferrer">Raw results</a>
            </header>
            <div className="card cmp-card">
              <div style={{ overflowX: 'auto' }}>
                <table className="mk-bench">
                  <caption className="visually-hidden">Benchmark results on {BENCH.sites} sites</caption>
                  <thead><tr><th scope="col">Measure</th><th scope="col">designlang</th><th scope="col">{BENCH.rival.name}</th></tr></thead>
                  <tbody>
                    <tr><th scope="row">Primary colour correct</th><td className="is-win">{BENCH.designlang.primary}</td><td>{BENCH.rival.primary}</td></tr>
                    <tr><th scope="row">Body font correct</th><td>{BENCH.designlang.font}</td><td>{BENCH.rival.font}</td></tr>
                    <tr><th scope="row">Failed runs</th><td>{BENCH.designlang.failed}</td><td>{BENCH.rival.failed}</td></tr>
                    <tr><th scope="row">Median time</th><td className="is-win">{BENCH.designlang.median}</td><td>{BENCH.rival.median}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mk-note" style={{ marginTop: 14 }}>
              <strong>Read it carefully. </strong>
              The sites were {BENCH.siteList}. {BENCH.method} Both tools missed paypal.com. This is eight sites, run by the designlang author
              on one machine, so treat it as evidence about those sites and not as a general ranking. Re-run it with <code>node bench/run.mjs</code>.
            </div>
          </div>
        </section>
      )}

      <section className="section" id="table">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">Feature <strong>comparison</strong></h2>
              <p className="lede">{c.rows.length} rows. Cells say what we could confirm and nothing more.</p>
            </div>
          </header>
          <div className="card cmp-card">
            <div style={{ overflowX: 'auto' }}>
              <table className="cmp mk-cmp">
                <caption className="visually-hidden">designlang compared with {c.name}</caption>
                <thead>
                  <tr>
                    <th scope="col">Capability</th>
                    <th scope="col">designlang</th>
                    <th scope="col">{c.name}</th>
                    {hasEdge && <th scope="col">Ahead</th>}
                  </tr>
                </thead>
                <tbody>
                  {c.rows.map(([cap, us, them, edge]) => (
                    <tr key={cap}>
                      <th scope="row" className="mk-text-cell">{cap}</th>
                      <td className="mk-text-cell">{us}</td>
                      <td className="mk-text-cell">{them}</td>
                      {hasEdge && <td><Edge edge={edge} rival={c.name} /></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="sources">
        <div className="wrap mk-two">
          <h2 className="h2">Sources</h2>
          <div>
            <ul className="mk-sources">
              {c.sources.map(([label, href]) => (
                <li key={href}><a href={href} rel="noopener" target="_blank">{label}</a></li>
              ))}
            </ul>
            <p className="acct-note">Found something wrong? Open a pull request on the repository and we will fix it.</p>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap mk-two">
          <h2 className="h2">Questions, <strong>answered</strong></h2>
          <Faq items={c.faq} />
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band" data-reveal>
            <div>
              <h2>Run it on <strong>your</strong> site</h2>
              <p>The CLI is free and needs no account. See for yourself.</p>
            </div>
            <div className="cta-band-actions">
              <CopyCmd cmd="npx designlang stripe.com" hint="" />
              <PillLink href="/docs/getting-started">Get started</PillLink>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
