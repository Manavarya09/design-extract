// /library/<slug>: one section of the Website pack, one UI component, one
// effect, or one mobile app screen. Live preview in each fitting (with controls, for an effect), the
// measured readability, and (for whatever is free) the install command and
// the source.

import { notFound } from 'next/navigation';
import { preloadModule, preload } from 'react-dom';
import { pageMeta } from '../../../lib/seo/meta.js';
import { SECTIONS, getSection } from '../../../lib/library/sections.js';
import { ALL_ITEMS, ALL_GROUPS, getItem } from '../../../lib/library/catalog.js';
import { isNewEffect } from '../../../lib/library/effects.js';
import { REGISTRY_URL, installCommand, isFree, FREE_SECTIONS } from '../../../lib/library/registry.js';
import { OFFER } from '../../../lib/packs/offer.js';
import { tabThemes, readabilityRows, sourceOf, themePalettes, posterOf, preloadsOf } from '../../../lib/library/view.js';
import CopyCmd from '../../components/CopyCmd';
import { ThemeProvider, Showcase, Card, FitCommand, ReadabilityTable, SideList } from '../LibraryPreview';
import '../../packs/packs.css';
import '../library.css';
import '../motion.css';
import '../prompt.css';
import CopyPrompt from '../CopyPrompt';
import { promptFor } from '../../../lib/library/prompt.js';
import { resolveFeel } from '../../../lib/library/motion-code.js';
import { dampingRatio, springRest, EASINGS } from '../../../lib/library/motion-math.js';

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
  if (s.kind === 'motion') return pageMeta({ title: `${s.name}: interface motion in React and CSS — designlang library`, description: `${s.summary} Slow it down, change its timing, compare it with no motion, and copy it as CSS or for the motion package.`, path: `/library/${s.slug}` });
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
  const mo = s.kind === 'motion';
  const one = app ? 'screen' : mo ? 'motion' : fx ? 'effect' : ui ? 'component' : 'section';
  // The list beside the page, and previous and next, stay inside one tab of
  // the gallery: components (with the website sections), effects, or mobile.
  const tabOf = (k) => (k === 'section' ? 'ui' : k);
  const side = ALL_GROUPS.filter((g) => tabOf(g.kind) === tabOf(s.kind)).sort((x, y) => (y.kind === 'ui') - (x.kind === 'ui'))
    .map((g) => ({ group: g.group, items: g.items.map((x) => ({ slug: x.slug, name: x.name, isNew: g.kind === 'fx' && isNewEffect(x) })) }));
  const row = side.flatMap((g) => g.items);
  const at = row.findIndex((x) => x.slug === s.slug);
  const prev = row[at - 1];
  const next = row[at + 1];
  const free = !ui && !app && !mo && isFree(s.slug);
  const kindName = app ? 'Mobile app screens' : mo ? 'Motion' : fx ? 'Effects' : 'Components';
  const feel = mo ? resolveFeel(s.feel, Object.fromEntries(s.controls.map((c) => [c.prop, c.default]))) : [];
  // The stage's own files are asked for with the page, so the frame finds
  // them already on their way.
  const pre = preloadsOf(s.slug);
  if (pre.css) preload(pre.css, { as: 'style' });
  for (const m of pre.modules) preloadModule(m);
  const code = sourceOf(s);
  const lines = code.split('\n').length - 1;
  const prompt = promptFor(s, code);

  const file = app ? `components/mobile/${s.id}.tsx` : mo ? `components/motion/${s.id}.tsx` : ui ? `components/designlang/${s.slug}.tsx` : s.file.replace('registry/', 'components/');
  const freeList = FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{getSection(f).name}</a></span>);
  const inGroup = ALL_ITEMS.filter((x) => x.group === s.group && x.kind === s.kind);
  const here = inGroup.indexOf(s);
  const others = [...inGroup.slice(here + 1), ...inGroup.slice(0, here)].slice(0, 3).map((x) => ({ slug: x.slug, name: x.name, summary: x.summary, group: x.group, kind: x.kind, poster: posterOf(x.slug) }));

  const typeOf = (c) => (c.type === 'range' ? 'number' : c.type === 'toggle' ? 'boolean' : c.type === 'select' ? c.options.map((o) => JSON.stringify(o.value)).join(' | ') : 'string');
  const noteOf = (c) => (c.type === 'range' ? `${c.label}. From ${c.min} to ${c.max}.` : c.type === 'colour' ? `${c.label}. Any CSS colour, or one of the theme’s own.` : `${c.label}.`);
  const listName = app ? 'Screens' : mo ? 'Motions' : fx ? 'Effects' : 'Components';

  return (
    <main className="pk-page lb-page lb-item">
      <ThemeProvider themes={tabThemes(s.kind)} storageKey={fx || mo ? 'dl-library-fx-theme' : undefined}>
        <div className="lb-doc">
          <SideList groups={side} current={s.slug} label={listName} all={`/library#${tabOf(s.kind)}`} />
          <div className="lb-doc-main">
            <nav aria-label="Breadcrumb">
              <ol className="lb-crumbs">
                <li><a href="/library">Library</a></li>
                <li><a href={`/library#${tabOf(s.kind)}`}>{kindName}</a></li>
                <li>{s.group}</li>
              </ol>
            </nav>
            <header className="lb-dhead">
              <h1 className="lb-h1 lb-h1-item">{s.name}</h1>
              <p className="lb-lede">{s.summary}</p>
            </header>

            <Showcase slug={s.slug} title={s.name} file={file} lines={lines} app={app} startHeight={app ? 900 : 560} fx={fx || mo ? { name: s.name, component: s.component, controls: s.controls, palette: themePalettes() } : null} motion={mo ? { feel: s.feel, code: s.code, trigger: s.trigger, controls: s.controls } : null}>
              {free
                ? <pre tabIndex={0} aria-label={`Source of ${s.name}`}><code>{code}</code></pre>
                : fx || ui || app || mo
                  ? <p className="lb-locked">The source ({lines} lines) is not published yet. Free to read: {freeList}.</p>
                  : <p className="lb-locked">The source ({lines} lines) comes with the <a href="/packs">Website pack</a>. Free to read: {freeList}.</p>}
            </Showcase>

            <div className="lb-ask"><CopyPrompt prompt={prompt} name={s.name} textHref={`/library-prompt/${s.slug}.md`} /></div>

            <section className="lb-use" aria-labelledby="lb-use-h">
              <div className="lb-use-get">
                {free ? (
                  <>
                    <h2 id="lb-use-h">Install, free</h2>
                    <CopyCmd cmd={installCommand(s.slug)} />
                    <p className="lb-note">Writes <code>{file}</code>{s.kit ? <> and the small kit the effects share (<code>components/effects/lib/fx.ts</code>)</> : null}, and adds the library’s type and corner tokens to your stylesheet. Then <code>import {'{ '}{s.component}{' }'} from "@/{file.replace('.tsx', '')}"</code>.</p>
                    <h2>Fit it to a brand</h2>
                    <FitCommand base={REGISTRY_URL} />
                  </>
                ) : app ? (
                  <>
                    <h2 id="lb-use-h">A preview</h2>
                    <p className="lb-note lb-lock">Press and type in the phone. Not installable yet.</p>
                  </>
                ) : mo ? (
                  <>
                    <h2 id="lb-use-h">A preview</h2>
                    <p className="lb-note lb-lock">Try it, slow it down and copy its timing here. The component is not installable yet.</p>
                  </>
                ) : fx || ui ? (
                  <>
                    <h2 id="lb-use-h">A preview</h2>
                    <p className="lb-note lb-lock">Try it here. Not installable yet.</p>
                  </>
                ) : (
                  <>
                    <h2 id="lb-use-h">In the Website pack</h2>
                    <p className="lb-note lb-lock">All {SECTIONS.length} sections, fitted to your site, {OFFER.price}.</p>
                    <a className="lb-buy" href="/packs">Pre-order the pack</a>
                  </>
                )}
              </div>
              <div>
                <dl className="lb-facts">
                  <div><dt>Group</dt><dd>{s.group}</dd></div>
                  <div><dt>Runs</dt><dd>{app ? 'On iOS and Android; the preview here runs in your browser' : s.client ? 'In the browser (client component)' : 'On the server; sends no script'}</dd></div>
                  <div><dt>Needs</dt><dd>{app ? `React Native, NativeWind${s.svg ? ', react-native-svg' : ''}` : <>React, Tailwind CSS 4{fx || mo ? '' : ', shadcn/ui'}{s.radix ? ', radix-ui' : ''}{fx && s.deps.length ? `, ${s.deps.join(', ')}` : ''}</>}</dd></div>
                  {mo ? <div><dt>Set off by</dt><dd>{{ click: 'A press or click', hover: 'Pointing at it, or focus', press: 'Holding it down', drag: 'Dragging', scroll: 'Scrolling', key: 'A key', auto: 'Nothing: it runs while it is shown', load: 'Arriving on the page' }[s.trigger]}</dd></div> : null}
                  {mo ? <div><dt>How often it should be seen</dt><dd>{{ 'every time': 'Every time', sometimes: 'Sometimes', rare: 'Rarely: a moment worth marking' }[s.frequency]}</dd></div> : null}
                  <div><dt>Source</dt><dd>{lines} lines</dd></div>
                </dl>
                <p className="pk-fine">
                  {s.source
                    ? <>Adapted from <a href={s.source.url}>{s.source.library}</a> ({s.source.component}), {s.source.licence}. {s.source.copyright}. </>
                    : <>Written for designlang. </>}
                  {s.radix ? <>Built on <a href="https://github.com/radix-ui/primitives">Radix UI</a> (MIT). </> : null}
                  {fx && s.deps.includes('motion') ? <>Uses <a href="https://github.com/motiondivision/motion">Motion</a> (MIT). </> : null}
                  <a href="/library/credits">Credits and licences</a>.
                </p>
              </div>
            </section>

            {mo ? (
              <section className="lb-block" aria-labelledby="lb-feel-h">
                <div className="lb-block-head"><h2 id="lb-feel-h">The feel, in numbers</h2><span>The defaults, and where each comes from</span></div>
                <div className="lb-table-wrap">
                  <table className="lb-table lb-props mo-table">
                    <thead><tr><th scope="col">Part</th><th scope="col">Timing</th><th scope="col">Where the numbers come from</th></tr></thead>
                    <tbody>
                      {feel.map((p) => (
                    <tr key={p.key}>
                      <th scope="row">{p.label}</th>
                      <td>{p.kind === 'spring' ? <>Spring: stiffness {p.stiffness}, damping {p.damping} (ratio {dampingRatio(p).toFixed(2)}). Settles in {Math.round(springRest(p) * 1000)}ms.</> : <>{p.unit === 'scroll' ? 'The whole scroll' : p.unit === 'px' ? `The first ${p.duration}px of scroll` : `${p.duration}ms`}, {EASINGS.find((e) => e.value === p.easing)?.label || p.easing}{p.delay ? `, after ${p.delay}ms` : ''}<br /><code>{p.easing}</code></>}</td>
                      <td>{p.authority}.</td>
                    </tr>
                  ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            {fx || mo ? (
              <section className="lb-block" aria-labelledby="lb-props-h">
                <div className="lb-block-head"><h2 id="lb-props-h">Props</h2><span>{s.controls.length} you can set</span></div>
                <div className="lb-table-wrap">
                  <table className="lb-table lb-props">
                    <thead><tr><th scope="col">Property</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">What it sets</th></tr></thead>
                    <tbody>
                      {s.controls.map((c) => (
                        <tr key={c.prop}>
                          <th scope="row"><code>{c.prop}</code></th>
                          <td><code>{typeOf(c)}</code></td>
                          <td><code className="lb-default">{typeof c.default === 'string' ? JSON.stringify(c.default) : String(c.default)}</code></td>
                          <td>{noteOf(c)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : null}

            <section className="lb-block" aria-labelledby="lb-read-h">
              <div className="lb-block-head"><h2 id="lb-read-h">Readability, measured</h2><span>Text needs 4.5:1; large text and edges 3:1</span></div>
              <ReadabilityTable rows={readabilityRows(s.slug)} />
            </section>

            <section className="lb-block" aria-labelledby="lb-a11y-h">
              <div className="lb-block-head"><h2 id="lb-a11y-h">{app ? 'Screen readers and touch' : 'Keyboard and screen readers'}</h2></div>
              <p className="lb-prose lb-block-body">{s.access}</p>
              {mo ? <p className="lb-prose lb-block-body"><b>With reduced motion.</b> {s.reduced}</p> : null}
            </section>

            {others.length ? (
              <section className="lb-block" aria-labelledby="lb-more-h">
                <div className="lb-block-head"><h2 id="lb-more-h">More in {s.group}</h2><a href={`/library#${tabOf(s.kind)}`}>See them all</a></div>
                <ul className="lb-grid lb-grid-3">
                  {others.map((x) => <Card key={x.slug} section={x} />)}
                </ul>
              </section>
            ) : null}

            <nav className="lb-pager" aria-label="Previous and next">
              {prev ? <a href={`/library/${prev.slug}`}><span>Previous</span><b>{prev.name}</b></a> : <a href="/library"><span>Back to</span><b>The whole library</b></a>}
              {next ? <a href={`/library/${next.slug}`} className="is-next"><span>Next</span><b>{next.name}</b></a> : <a href="/library" className="is-next"><span>Back to</span><b>The whole library</b></a>}
            </nav>
          </div>
        </div>
      </ThemeProvider>
    </main>
  );
}
