import { SITE_URL } from '../seo-config';
import { docsByGroup, EXTERNAL_DOCS } from '../../lib/marketing/docs.js';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import DocsShell from '../components/marketing/DocsShell';
import JsonLd from '../components/marketing/JsonLd';
import Art from '../components/Art';

export const metadata = {
  title: 'Docs — designlang',
  description: "Help center for designlang: getting started, the CLI reference, MCP setup, the GitHub Action, the Figma plugin, the API and billing.",
  alternates: { canonical: `${SITE_URL}/docs` },
  openGraph: { title: 'designlang docs', description: 'Guides for the free designlang CLI.', url: `${SITE_URL}/docs` },
};

const TONES = ['tone-white', 'tone-purple', 'tone-lime', 'tone-grey'];

export default function DocsHome() {
  const groups = docsByGroup();
  return (
    <DocsShell current="">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Docs', '/docs']])] }} />
      <Art name="docs" className="is-hero" sizes="(max-width: 900px) 100vw, 900px" priority />
      <h1 className="h1" style={{ fontSize: 'clamp(36px, 5vw, 60px)', marginBottom: 14 }}>Help <strong>center</strong></h1>
      <p className="lede">Guides for the free CLI and its integrations. Use the search box, or pick a topic.</p>
      {groups.map((g) => (
        <section key={g.group} aria-labelledby={`g-${g.group}`}>
          <h2 className="dk-group" id={`g-${g.group}`}>{g.group}</h2>
          <div className="dk-home-grid">
            {g.docs.map((d, i) => (
              <a key={d.slug} href={`/docs/${d.slug}`} className={`tile is-link ${TONES[i % 4]}`}>
                <h3>{d.title}</h3>
                <p>{d.summary}</p>
              </a>
            ))}
            {EXTERNAL_DOCS.filter((e) => e.group === g.group).map((e) => (
              <a key={e.href} href={e.href} className="tile is-link tone-navy">
                <h3>{e.title}</h3>
                <p>{e.summary}</p>
              </a>
            ))}
          </div>
        </section>
      ))}
    </DocsShell>
  );
}
