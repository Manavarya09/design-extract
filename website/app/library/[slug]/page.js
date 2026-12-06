// /library/<slug>: one section of the Website pack. Live preview in each
// fitting, the install command, the measured readability, and the source.

import { notFound } from 'next/navigation';
import { pageMeta } from '../../../lib/seo/meta.js';
import { SECTIONS, getSection } from '../../../lib/library/sections.js';
import { REGISTRY_URL, installCommand } from '../../../lib/library/registry.js';
import { tabThemes, readabilityRows, sourceOf } from '../../../lib/library/view.js';
import CopyCmd from '../../components/CopyCmd';
import { ThemeProvider, Preview, FitCommand, ReadabilityTable, CopySource } from '../LibraryPreview';
import '../../packs/packs.css';
import '../library.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return SECTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const s = getSection(slug);
  if (!s) return {};
  return pageMeta({
    title: `${s.name}: React and Tailwind section — designlang library`,
    description: `${s.summary} Installs with the shadcn CLI. Live preview fitted to three brands, with measured contrast.`,
    path: `/library/${s.slug}`,
  });
}

export default async function SectionPage({ params }) {
  const { slug } = await params;
  const s = getSection(slug);
  if (!s) notFound();
  const at = SECTIONS.indexOf(s);
  const prev = SECTIONS[at - 1];
  const next = SECTIONS[at + 1];
  const code = sourceOf(s);
  const lines = code.split('\n').length - 1;

  return (
    <main className="pk-page">
      <ThemeProvider themes={tabThemes()}>
        <section className="lb-top">
          <nav aria-label="Breadcrumb">
            <ol className="lb-crumbs">
              <li><a href="/library">Library</a></li>
              <li>{s.group}</li>
              <li><span aria-current="page">{s.name}</span></li>
            </ol>
          </nav>
          <h1 className="acct-title lb-title">{s.name}</h1>
          <p className="acct-lede">{s.summary}</p>
          <Preview slug={s.slug} title={s.name} />
          <p className="pk-fine">The preview is the section as it installs, with its default content. Fitted values come from designlang’s reading of each public site; those companies are not affiliated with designlang, and “Harbor” is made up.</p>
        </section>

        <section className="lb-cols" aria-labelledby="lb-install-h">
          <div>
            <h2 id="lb-install-h" className="pk-h">Install</h2>
            <p className="pk-p">Needs React, Tailwind CSS 4 and shadcn/ui. {s.client ? 'Runs in the browser (a client component).' : 'Renders on the server; no script is sent for it.'}</p>
          </div>
          <ol className="lb-steps">
            <li>
              <h3>Add the section</h3>
              <CopyCmd cmd={installCommand(s.slug)} />
              <p className="lb-note">Writes <code>components/website-pack/{s.slug}.tsx</code> and adds the pack’s type and corner tokens to your stylesheet. Then <code>import {'{ '}{s.component}{' }'} from "@/components/website-pack/{s.slug}"</code>.</p>
            </li>
            <li>
              <h3>Fit it to a brand</h3>
              <FitCommand base={REGISTRY_URL} />
            </li>
          </ol>
        </section>

        <section className="lb-cols" aria-labelledby="lb-read-h">
          <div>
            <h2 id="lb-read-h" className="pk-h">Readability, measured</h2>
            <p className="pk-p">Computed from this section rendered in a browser. Text needs 4.5:1; large text and field edges need 3:1.</p>
          </div>
          <div>
            <ReadabilityTable rows={readabilityRows(s.slug)} />
            <p className="lb-note">The swatch beside a number is the weakest pair found: the dot on its background. “Not fitted” is the stock shadcn/ui theme and is shown as it measures.</p>
          </div>
        </section>

        <section className="lb-cols" aria-labelledby="lb-a11y-h">
          <div>
            <h2 id="lb-a11y-h" className="pk-h">Keyboard and screen readers</h2>
          </div>
          <div>
            <p className="lb-prose">{s.access}</p>
            <p className="lb-prose">Every link and control shows a focus ring, and transitions are switched off for people who ask for reduced motion.</p>
          </div>
        </section>

        <section aria-labelledby="lb-src-h">
          <h2 id="lb-src-h" className="pk-h">Source</h2>
          <div className="lb-source">
            <div className="lb-source-head">
              <span>{s.file.replace('registry/', 'components/')} ({lines} lines)</span>
              <CopySource code={code} />
            </div>
            <pre tabIndex={0} aria-label={`Source of ${s.name}`}><code>{code}</code></pre>
          </div>
          <p className="lb-note">
            Credit: written for the designlang Website pack; no third-party code is adapted in this file. It follows the{' '}
            <a href="https://github.com/shadcn-ui/ui">shadcn/ui</a> conventions (MIT) and is styled with{' '}
            <a href="https://github.com/tailwindlabs/tailwindcss">Tailwind CSS</a> (MIT). <a href="/library/credits">All credits and licences</a>.
          </p>
        </section>

        <nav className="lb-pager" aria-label="Other sections">
          {prev ? <a href={`/library/${prev.slug}`}>Previous: {prev.name}</a> : <a href="/library">All sections</a>}
          {next ? <a href={`/library/${next.slug}`}>Next: {next.name}</a> : <a href="/library">All sections</a>}
        </nav>
      </ThemeProvider>
    </main>
  );
}
