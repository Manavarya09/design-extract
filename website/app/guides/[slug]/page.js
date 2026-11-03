import { notFound } from 'next/navigation';
import { GUIDES, getGuide } from '../../../lib/marketing/guides.js';
import { guideLd } from '../../../lib/marketing/schema.js';
import { pageMeta } from '../../../lib/seo/meta.js';
import DocBlocks, { Inline } from '../../components/marketing/DocBlocks';
import Crumbs from '../../components/marketing/Crumbs';
import JsonLd from '../../components/marketing/JsonLd';
import Faq from '../../components/marketing/Faq';
import PillLink from '../../components/marketing/PillLink';
import '../../marketing.css';
import '../guides.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) return {};
  return pageMeta({
    title: `${g.metaTitle} — designlang`.length <= 66 ? `${g.metaTitle} — designlang` : g.metaTitle,
    description: g.description,
    path: `/guides/${slug}`,
    type: 'article',
    image: `/guides/${slug}/opengraph-image`,
    markdown: `/guides/${slug}.md`,
  });
}

const fmt = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default async function GuidePage({ params }) {
  const { slug } = await params;
  const g = getGuide(slug);
  if (!g) notFound();
  const others = GUIDES.filter((x) => x.slug !== slug).slice(0, 3);

  return (
    <main>
      <JsonLd data={guideLd(g)} />
      <div className="wrap gd-shell">
        <article className="gd-article">
          <Crumbs items={[['Guides', '/guides'], [g.title]]} />
          <h1 className="h1 gd-h1">{g.title}</h1>
          <p className="gd-updated">Updated {fmt(g.updated)}. Every command and output on this page is real.</p>
          <p className="gd-answer"><Inline text={g.definition} /></p>

          <section aria-labelledby="gd-steps" className="gd-steps">
            <h2 id="gd-steps">Steps</h2>
            <ol>
              {g.steps.map((s, i) => (
                <li key={s.name} id={`step-${i + 1}`}><strong>{s.name}.</strong> {s.text}</li>
              ))}
            </ol>
          </section>

          <div className="dk-prose">
            <DocBlocks blocks={g.blocks} />
          </div>

          {g.faq?.length ? (
            <section className="gd-faq" aria-labelledby="gd-faq">
              <h2 id="gd-faq">Questions</h2>
              <Faq items={g.faq.map(([q, a]) => [q, <Inline key={q} text={a} />])} />
            </section>
          ) : null}
        </article>

        <aside className="gd-side" aria-label="Related">
          <div className="gd-card tone-lime">
            <h2>Try it now</h2>
            <pre className="gd-pre"><code>npx designlang stripe.com</code></pre>
            <p>Free, MIT licensed, no signup. Node.js 20 or later.</p>
          </div>
          <div className="gd-card">
            <h2>Related</h2>
            <ul>{g.related.map((r) => <li key={r.href}><a href={r.href}>{r.label}</a></li>)}</ul>
          </div>
          <div className="gd-card tone-purple">
            <h2>More guides</h2>
            <ul>{others.map((o) => <li key={o.slug}><a href={`/guides/${o.slug}`}>{o.title}</a></li>)}</ul>
            <a href="/guides" className="btn btn-sm">All guides</a>
          </div>
        </aside>
      </div>

      <section className="section">
        <div className="wrap">
          <div className="cta-band">
            <div>
              <h2>Make your AI build <strong>on-brand</strong></h2>
              <p>Read a site with the free CLI, or let designlang re-theme your repo and keep Cursor and Claude on your brand.</p>
            </div>
            <div className="cta-band-actions">
              <PillLink href="/docs/getting-started">Get started free</PillLink>
              <a href="/pricing" className="btn">See pricing</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
