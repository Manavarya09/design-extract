// /library/<slug>: one section of the Website pack, one UI component, one
// effect, or one mobile app screen. Live preview in each fitting (with controls, for an effect), the
// measured readability, and (for whatever is free) the install command and
// the source.

import { notFound } from 'next/navigation';
import { pageMeta } from '../../../lib/seo/meta.js';
import { SECTIONS, getSection } from '../../../lib/library/sections.js';
import { ALL_ITEMS, getItem } from '../../../lib/library/catalog.js';
import { REGISTRY_URL, installCommand, isFree, FREE_SECTIONS } from '../../../lib/library/registry.js';
import { OFFER } from '../../../lib/packs/offer.js';
import { tabThemes, readabilityRows, sourceOf, themePalettes } from '../../../lib/library/view.js';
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
  const fx = s.kind === 'fx';
  const app = s.kind === 'app';
  return pageMeta({
    title: app ? `${s.name}: React Native app screen — designlang library` : `${s.name}: React and Tailwind ${fx ? 'effect' : ui ? 'component' : 'section'} — designlang library`,
    description: app
      ? `${s.summary} A React Native screen styled with NativeWind, shown in a phone you can press, and fitted to your own site’s colours.`
      : fx
      ? `${s.summary} Change its speed, colour and other settings live, and see it in your own site’s colours.`
      : `${s.summary} ${ui ? 'Written to the shadcn/ui conventions.' : 'Installs with the shadcn CLI.'} Live preview you can fit to your own site, with measured contrast.`,
    path: `/library/${s.slug}`,
  });
}

export default async function SectionPage({ params }) {
  const { slug } = await params;
  const s = getItem(slug);
  if (!s) notFound();
  const ui = s.kind === 'ui';
  const fx = s.kind === 'fx';
  const app = s.kind === 'app';
  const one = app ? 'screen' : fx ? 'effect' : ui ? 'component' : 'section';
  const at = ALL_ITEMS.indexOf(s);
  const prev = ALL_ITEMS[at - 1];
  const next = ALL_ITEMS[at + 1];
  const free = !ui && !app && isFree(s.slug);
  const kindName = app ? 'Mobile app screens' : fx ? 'Effects' : 'Components';
  const code = sourceOf(s);
  const lines = code.split('\n').length - 1;

  const file = app ? `components/mobile/${s.id}.tsx` : ui ? `components/designlang/${s.slug}.tsx` : s.file.replace('registry/', 'components/');
  const freeList = FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{getSection(f).name}</a></span>);
  const others = ALL_ITEMS.filter((x) => x.group === s.group && x !== s).map((x) => ({ slug: x.slug, name: x.name, summary: x.summary, group: x.group, kind: x.kind }));

  return (
    <main className="pk-page lb-page">
      <ThemeProvider themes={tabThemes(s.kind)} storageKey={fx ? 'dl-library-fx-theme' : undefined}>
        <nav aria-label="Breadcrumb">
          <ol className="lb-crumbs">
            <li><a href="/library">Library</a></li>
            <li><a href={`/library#${s.kind === 'section' ? 'ui' : s.kind}`}>{kindName}</a></li>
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
                <p className="lb-note">Writes <code>{file}</code>{s.kit ? <> and the small kit the effects share (<code>components/effects/lib/fx.ts</code>)</> : null}, and adds the library’s type and corner tokens to your stylesheet. Then <code>import {'{ '}{s.component}{' }'} from "@/{file.replace('.tsx', '')}"</code>.</p>
                <h2>Fit it to a brand</h2>
                <FitCommand base={REGISTRY_URL} />
              </>
            ) : app ? (
              <>
                <h2>A preview</h2>
                <p className="lb-note lb-lock">Press and type in the phone. Not installable yet.</p>
              </>
            ) : fx ? (
              <>
                <h2>A preview</h2>
                <p className="lb-note lb-lock">Try it here. Not installable yet.</p>
              </>
            ) : ui ? (
              <>
                <h2>A preview</h2>
                <p className="lb-note lb-lock">Try it here. Not installable yet.</p>
              </>
            ) : (
              <>
                <h2>In the Website pack</h2>
                <p className="lb-note lb-lock">All {SECTIONS.length} sections, fitted to your site, {OFFER.price}.</p>
                <a className="lb-buy" href="/packs">Pre-order the pack</a>
              </>
            )}
            <dl className="lb-facts">
              <div><dt>Group</dt><dd>{s.group}</dd></div>
              <div><dt>Runs</dt><dd>{app ? 'On iOS and Android; the preview here runs in your browser' : s.client ? 'In the browser (client component)' : 'On the server; sends no script'}</dd></div>
              <div><dt>Needs</dt><dd>{app ? `React Native, NativeWind${s.svg ? ', react-native-svg' : ''}` : <>React, Tailwind CSS 4{fx ? '' : ', shadcn/ui'}{s.radix ? ', radix-ui' : ''}{fx && s.deps.length ? `, ${s.deps.join(', ')}` : ''}</>}</dd></div>
              {fx ? <div><dt>Controls</dt><dd>{s.controls.length}</dd></div> : null}
              <div><dt>Licence of sources</dt><dd><a href="/library/credits">Credits</a></dd></div>
            </dl>
          </div>
          <div className="lb-main">
            <Showcase slug={s.slug} title={s.name} file={file} lines={lines} app={app} startHeight={app ? 900 : 520} fx={fx ? { name: s.name, component: s.component, controls: s.controls, palette: themePalettes() } : null}>
              {free
                ? <pre tabIndex={0} aria-label={`Source of ${s.name}`}><code>{code}</code></pre>
                : fx || ui || app
                  ? <p className="lb-locked">The source ({lines} lines) is not published yet. Free to read: {freeList}.</p>
                  : <p className="lb-locked">The source ({lines} lines) comes with the <a href="/packs">Website pack</a>. Free to read: {freeList}.</p>}
            </Showcase>
            <p className="pk-fine">
              {s.source
                ? <>Adapted from <a href={s.source.url}>{s.source.library}</a> ({s.source.component}), {s.source.licence}. {s.source.copyright}. </>
                : <>Written for designlang. </>}
              {s.radix ? <>Built on <a href="https://github.com/radix-ui/primitives">Radix UI</a> (MIT). </> : null}
              {fx && s.deps.includes('motion') ? <>Uses <a href="https://github.com/motiondivision/motion">Motion</a> (MIT). </> : null}
              <a href="/library/credits">Credits and licences</a>.
            </p>
          </div>
        </div>

        <section className="lb-cols" aria-labelledby="lb-read-h">
          <div>
            <h2 id="lb-read-h" className="pk-h">Readability, measured</h2>
            <p className="pk-p">Measured in a browser{fx ? ', in the still state' : app ? ', in the preview' : ''}. Text needs 4.5:1; large text and edges 3:1.</p>
          </div>
          <div>
            <ReadabilityTable rows={readabilityRows(s.slug)} />

          </div>
        </section>

        <section className="lb-cols" aria-labelledby="lb-a11y-h">
          <div>
            <h2 id="lb-a11y-h" className="pk-h">{app ? 'Screen readers and touch' : 'Keyboard and screen readers'}</h2>
          </div>
          <div>
            <p className="lb-prose">{s.access}</p>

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
