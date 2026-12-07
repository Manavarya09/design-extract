import { notFound } from 'next/navigation';
import { pageMeta } from '../../../lib/seo/meta.js';
import { DOCS, getDoc } from '../../../lib/marketing/docs.js';
import { docLd } from '../../../lib/marketing/schema.js';
import DocsShell from '../../components/marketing/DocsShell';
import DocBlocks from '../../components/marketing/DocBlocks';
import CliReference from '../../components/marketing/CliReference';
import Crumbs from '../../components/marketing/Crumbs';
import JsonLd from '../../components/marketing/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  return DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const d = getDoc(slug);
  if (!d) return {};
  return pageMeta({
    title: `${d.title} — designlang docs`,
    description: d.summary,
    path: `/docs/${slug}`,
    type: 'article',
    image: `/docs/${slug}/opengraph-image`,
    ...(d.blocks.length ? { markdown: `/docs/${slug}.md` } : {}),
  });
}

export default async function DocPage({ params }) {
  const { slug } = await params;
  const d = getDoc(slug);
  if (!d) notFound();
  const i = DOCS.findIndex((x) => x.slug === slug);
  const next = DOCS[i + 1];
  const prev = DOCS[i - 1];

  return (
    <DocsShell current={slug}>
      <JsonLd data={docLd(d)} />
      <article>
        <Crumbs items={[['Docs', '/docs'], [d.group], [d.title]]} />
        <h1 className="h1" style={{ fontSize: 'clamp(34px, 4.6vw, 56px)', marginBottom: 14 }}>{d.title}</h1>
        <p className="lede" style={{ marginBottom: 28 }}>{d.summary}</p>
        <div className="dk-prose">
          {d.special === 'cli' ? <CliReference /> : <DocBlocks blocks={d.blocks} />}
        </div>
        <nav className="dk-next" aria-label="More docs">
          {prev && <a href={`/docs/${prev.slug}`} className="btn">Previous: {prev.title}</a>}
          {next && <a href={`/docs/${next.slug}`} className="btn">Next: {next.title}</a>}
        </nav>
      </article>
    </DocsShell>
  );
}
