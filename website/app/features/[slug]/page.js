import { notFound } from 'next/navigation';
import { SITE_URL } from '../../seo-config';
import { FEATURE_ORDER, getFeature, featureList } from '../../../lib/marketing/features.js';
import { featureLd } from '../../../lib/marketing/schema.js';
import FeatureArt from '../../components/marketing/FeatureArt';
import JsonLd from '../../components/marketing/JsonLd';
import Faq from '../../components/marketing/Faq';
import Crumbs from '../../components/marketing/Crumbs';
import PillLink from '../../components/marketing/PillLink';
import { jobForFeature } from '../../../lib/marketing/jobs.js';
import '../../marketing.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return FEATURE_ORDER.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const f = getFeature(slug);
  if (!f) return {};
  const url = `${SITE_URL}/features/${slug}`;
  return {
    title: f.title,
    description: f.summary,
    alternates: { canonical: url },
    openGraph: { title: f.title, description: f.summary, url, type: 'website' },
    twitter: { card: 'summary_large_image', title: f.title, description: f.summary },
  };
}

const TONE_CLASS = { purple: 'tone-purple', lime: '', grey: 'tone-grey', white: 'tone-white', navy: 'tone-navy' };
const USE_TONES = ['tone-white', 'tone-purple', 'tone-lime'];

export default async function FeaturePage({ params }) {
  const { slug } = await params;
  const f = getFeature(slug);
  if (!f) notFound();
  const planned = f.status === 'planned';
  const job = jobForFeature(f.slug);
  // Siblings under the same job first, then the rest.
  const all = featureList().filter((x) => x.slug !== f.slug);
  const others = [...all.filter((x) => job?.features.includes(x.slug)), ...all.filter((x) => !job?.features.includes(x.slug))].slice(0, 3);
  const [pre, strong, post] = f.h1;

  return (
    <main>
      <JsonLd data={featureLd(f)} />
      <section className="pg-hero">
        <div className="wrap pg-hero-grid">
          <div>
            <Crumbs items={job ? [['Features', '/features'], [job.title, `/features#job-${job.key}`], [f.name]] : [['Features', '/features'], [f.name]]} />
            <div className="mk-status-row">
              <span className={`mk-status${planned ? ' is-planned' : ''}`}>{planned ? 'Planned, not available yet' : 'Available now'}</span>
              <span className="count-pill">{f.plan}</span>
            </div>
            <h1 className="h1">{pre}<strong>{strong}</strong>{post}</h1>
            <p className="lede">{f.lede}</p>
            <div className="pg-hero-cta">
              <PillLink href={f.cta.href}>{f.cta.label}</PillLink>
              {job ? <a href={job.href} className="btn">Part of {job.name}</a> : <a href="/pricing" className="btn">See pricing</a>}
            </div>
          </div>
          <FeatureArt slug={f.slug} className={`pg-art mk-art ${TONE_CLASS[f.tone] || ''}`.trim()} />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="mk-facts">
            {f.facts.map(([num, label], i) => (
              <div key={label} className={`stat-tile ${['tone-purple', 'tone-lime', 'tone-grey'][i % 3]}`} data-reveal style={{ '--i': i }}>
                <span className="stat-num">{num}</span>
                <span className="stat-label">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">How it <strong>works</strong></h2>
              <p className="lede">{planned ? 'The planned flow. Steps marked as available in the CLI run today.' : 'From a saved project to a result, in four steps.'}</p>
            </div>
          </header>
          <ol className="mk-steps">
            {f.how.map(([title, body], i) => (
              <li key={title} data-reveal style={{ '--i': i % 2 }}>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" id="use-cases">
        <div className="wrap">
          <header className="pg-section-head">
            <div>
              <h2 className="h2">Where it <strong>helps</strong></h2>
            </div>
          </header>
          <div className="grid-3">
            {f.uses.map(([title, body], i) => (
              <article key={title} className={`tile ${USE_TONES[i % 3]}`} data-reveal style={{ '--i': i }}>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
          <div className="mk-note" style={{ marginTop: 14 }}>
            <strong>{planned ? 'Honest status. ' : 'Limits. '}</strong>{f.caveats}
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap mk-two">
          <h2 className="h2">Questions, <strong>answered</strong></h2>
          <Faq items={f.faq} />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <header className="pg-section-head">
            <div><h2 className="h2">{job ? <>More for {job.title.charAt(0).toLowerCase() + job.title.slice(1)}</> : <>More from <strong>designlang</strong></>}</h2></div>
            <a href="/features" className="btn btn-sm">All features</a>
          </header>
          <div className="grid-3">
            {others.map((o) => (
              <a key={o.slug} href={`/features/${o.slug}`} className="tile is-link tone-white">
                <span className="tile-chip">{o.status === 'planned' ? 'Planned' : o.plan}</span>
                <h3>{o.name}</h3>
                <p>{o.summary}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="cta-band" data-reveal>
            <div>
              <h2>{planned ? <>Start with what <strong>works today</strong></> : <>Try {f.name} <strong>now</strong></>}</h2>
              <p>{planned ? 'The CLI is free and MIT licensed, and the pieces this feature builds on already run there.' : 'Free accounts get 3 live runs. Pro is $9 a month with 200 credits.'}</p>
            </div>
            <div className="cta-band-actions">
              <PillLink href={f.cta.href}>{f.cta.label}</PillLink>
              <a href={`/docs/${f.docs}`} className="btn">Read the guide</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
