// /library/<slug>: one section of the Website pack, or one UI component.
// Live preview in each fitting, the measured readability, and (for the free
// sections) the install command and the source.

import { notFound } from 'next/navigation';
import { pageMeta } from '../../../lib/seo/meta.js';
import { SECTIONS, getSection } from '../../../lib/library/sections.js';
import { ALL_ITEMS, getItem } from '../../../lib/library/catalog.js';
import { REGISTRY_URL, installCommand, isFree, FREE_SECTIONS } from '../../../lib/library/registry.js';
import { OFFER } from '../../../lib/packs/offer.js';
import { tabThemes, readabilityRows, sourceOf } from '../../../lib/library/view.js';
import CopyCmd from '../../components/CopyCmd';
import { ThemeProvider, Showcase, Card, FitCommand, ReadabilityTable } from '../LibraryPreview';
import '../../packs/packs.css';
import '../library.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_ITEMS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const s = getItem(slug);
  if (!s) return {};
  const ui = s.kind === 'ui';
  return pageMeta({
    title: `${s.name}: React and Tailwind ${ui ? 'component' : 'section'} — designlang library`,
    description: `${s.summary} ${ui ? 'Written to the shadcn/ui conventions.' : 'Installs with the shadcn CLI.'} Live preview fitted to three brands, with measured contrast.`,
    path: `/library/${s.slug}`,
  });
}

export default async function SectionPage({ params }) {
  const { slug } = await params;
  const s = getItem(slug);
  if (!s) notFound();
  const ui = s.kind === 'ui';
  const one = ui ? 'component' : 'section';
  const at = ALL_ITEMS.indexOf(s);
  const prev = ALL_ITEMS[at - 1];
  const next = ALL_ITEMS[at + 1];
  const free = !ui && isFree(s.slug);
  const code = sourceOf(s);
  const lines = code.split('\n').length - 1;

  const file = ui ? `components/designlang/${s.slug}.tsx` : s.file.replace('registry/', 'components/');
  const others = ALL_ITEMS.filter((x) => x.group === s.group && x !== s).map((x) => ({ slug: x.slug, name: x.name, summary: x.summary, group: x.group }));

  return (
    <main className="pk-page lb-page">
      <ThemeProvider themes={tabThemes()}>
        <nav aria-label="Breadcrumb">
          <ol className="lb-crumbs">
            <li><a href="/library">Library</a></li>
            <li><a href={ui ? '/library#ui' : '/library#section'}>{ui ? 'UI components' : 'Website sections'}</a></li>
            <li>{s.group}</li>
            <li><span aria-current="page">{s.name}</span></li>
          </ol>
        </nav>
        <div className="lb-detail">
          <header className="lb-dhead">
            <h1 className="lb-h1 lb-h1-sm">{s.name}</h1>
            <p className="lb-lede">{s.summary}</p>
          </header>
          <div className="lb-rail">
            {free ? (
              <>
                <h2>Install, free</h2>
                <CopyCmd cmd={installCommand(s.slug)} />
                <p className="lb-note">Writes <code>{file}</code> and adds the pack’s type and corner tokens to your stylesheet. Then <code>import {'{ '}{s.component}{' }'} from "@/{file.replace('.tsx', '')}"</code>.</p>
                <h2>Fit it to a brand</h2>
                <FitCommand base={REGISTRY_URL} />
              </>
            ) : ui ? (
              <>
                <h2>A preview</h2>
                <p className="lb-note lb-lock">This component can be tried here but not installed yet. The UI components are not part of the Website pack, and they are not on sale.</p>
                <p className="lb-note">It reads the same theme as the website sections, so a fitting made for the pack fits it too. Three sections are free to install now: {FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{getSection(f).name}</a></span>)}.</p>
              </>
            ) : (
              <>
                <h2>In the Website pack</h2>
                <p className="lb-note lb-lock">This section comes with the pack: all {SECTIONS.length} sections, fitted to your own site, for {OFFER.price} once.</p>
                <a className="lb-buy" href="/packs">Pre-order the pack</a>
                <p className="lb-note">Three sections are free to install now: {FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{getSection(f).name}</a></span>)}.</p>
              </>
            )}
            <dl className="lb-facts">
              <div><dt>Group</dt><dd>{s.group}</dd></div>
              <div><dt>Runs</dt><dd>{s.client ? 'In the browser (client component)' : 'On the server; sends no script'}</dd></div>
              <div><dt>Needs</dt><dd>React, Tailwind CSS 4, shadcn/ui{s.radix ? ', radix-ui' : ''}</dd></div>
              <div><dt>Licence of sources</dt><dd><a href="/library/credits">Credits</a></dd></div>
            </dl>
          </div>
          <div className="lb-main">
            <Showcase slug={s.slug} title={s.name} file={file} lines={lines}>
              {free
                ? <pre tabIndex={0} aria-label={`Source of ${s.name}`}><code>{code}</code></pre>
                : ui
                  ? <p className="lb-locked">The source of this component ({lines} lines) is not published yet. You can read the source of a free website section: {FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{getSection(f).name}</a></span>)}.</p>
                  : <p className="lb-locked">The source of this section ({lines} lines) comes with the Website pack. <a href="/packs">Pre-order the pack</a>, or read the source of a free one: {FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{getSection(f).name}</a></span>)}.</p>}
            </Showcase>
            <p className="pk-fine">
              The preview is the {one} {ui ? 'in a worked example' : 'as it installs, with its default content'}. Fitted values come from designlang’s reading of each public site; those companies are not affiliated with designlang, and “Harbor” is made up.
              Credit: written for the designlang {ui ? 'library' : 'Website pack'}; no third-party code is adapted in this file.{' '}
              {s.radix ? <>It imports <a href="https://github.com/radix-ui/primitives">Radix UI</a> primitives (MIT, copyright WorkOS) as a dependency. </> : null}It follows the{' '}
              <a href="https://github.com/shadcn-ui/ui">shadcn/ui</a> conventions (MIT) and is styled with{' '}
              <a href="https://github.com/tailwindlabs/tailwindcss">Tailwind CSS</a> (MIT). <a href="/library/credits">All credits and licences</a>.
            </p>
          </div>
        </div>

        <section className="lb-cols" aria-labelledby="lb-read-h">
          <div>
            <h2 id="lb-read-h" className="pk-h">Readability, measured</h2>
            <p className="pk-p">Computed from this {one} rendered in a browser. Text needs 4.5:1; large text and field edges need 3:1.</p>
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

        {others.length ? (
          <section aria-labelledby="lb-more-h">
            <h2 id="lb-more-h" className="pk-h">More in {s.group}</h2>
            <ul className="lb-grid">
              {others.map((x) => <Card key={x.slug} section={x} />)}
            </ul>
          </section>
        ) : null}

        <nav className="lb-pager" aria-label="Other sections and components">
          {prev ? <a href={`/library/${prev.slug}`}>Previous: {prev.name}</a> : <a href="/library">The whole library</a>}
          {next ? <a href={`/library/${next.slug}`}>Next: {next.name}</a> : <a href="/library">The whole library</a>}
        </nav>
      </ThemeProvider>
    </main>
  );
}
