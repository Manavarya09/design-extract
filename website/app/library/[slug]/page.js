// /library/<slug>: one section of the Website pack, one UI component, one
// effect, or one mobile app screen. Live preview in each fitting (with controls, for an effect), the
// measured readability, and (for whatever is free) the install command and
// the source.

import { notFound } from 'next/navigation';
import { preloadModule, preload } from 'react-dom';
import { pageMeta } from '../../../lib/seo/meta.js';
import { libraryItemLd, itemTitle, itemDescription, librarySounds, soundsFor, relatedAcross, markdownPath } from '../../../lib/seo/library.js';
import JsonLd from '../../components/marketing/JsonLd';
import { SECTIONS, getSection } from '../../../lib/library/sections.js';
import { ALL_ITEMS, ALL_GROUPS, getItem } from '../../../lib/library/catalog.js';
import { isNewEffect } from '../../../lib/library/effects.js';
import { REGISTRY_URL, installCommand, isPublished } from '../../../lib/library/registry.js';
import { tabThemes, readabilityRows, sourceOf, themePalettes, posterOf, preloadsOf, installedFileOf, demoSourceOf } from '../../../lib/library/view.js';
import CopyCmd from '../../components/CopyCmd';
import { ThemeProvider, Showcase, Card, FitCommand, ReadabilityTable, SideList } from '../LibraryPreview';
import '../../packs/packs.css';
import '../library.css';
import '../motion.css';
import '../prompt.css';
import CopyPrompt from '../CopyPrompt';
import CopyBlock from '../CopyBlock';
import { promptFor, propsOf, usesOf, exportsOf, keysOf } from '../../../lib/library/prompt.js';
import { liveControls } from '../../../lib/library/live-controls.js';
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
  // Search-length title and description that say what the item is and that
  // it is free (templates in lib/seo/library.js).
  return pageMeta({ title: itemTitle(s), description: itemDescription(s), path: `/library/${s.slug}`, markdown: markdownPath(s.slug) });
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
  const kindName = app ? 'Mobile app screens' : mo ? 'Motion' : fx ? 'Effects' : 'Components';
  const feel = mo ? resolveFeel(s.feel, Object.fromEntries(s.controls.map((c) => [c.prop, c.default]))) : [];
  // The stage's own files are asked for with the page, so the frame finds
  // them already on their way.
  const pre = preloadsOf(s.slug);
  if (pre.css) preload(pre.css, { as: 'style' });
  for (const m of pre.modules) preloadModule(m);
  const code = sourceOf(s);
  const lines = code.split('\n').length - 1;
  const file = installedFileOf(s);
  const demo = demoSourceOf(s);
  const prompt = promptFor(s, code, { demo, install: isPublished(s.slug) ? installCommand(s.slug) : null, file });
  // The API for components without controls, read from their exported types,
  // and how the demo composes them.
  const api = fx || mo ? [] : propsOf(code).filter((g) => g.rows.length);
  const liveCtl = fx || mo ? [] : liveControls(code, s.component);
  const parts = exportsOf(code).filter((n) => /^[A-Z]/.test(n));
  const uses = usesOf(demo, parts.length ? parts : [s.component]);
  const usage = uses.length ? `import { ${(parts.length ? parts : [s.component]).join(', ')} } from "@/${file.replace('.tsx', '')}"\n\n${uses.join('\n')}` : '';
  const baseOf = (b) => {
    const el = /ComponentProps(?:WithoutRef)?<"(\w+)">/.exec(b);
    if (el) return <>Also takes every prop of a <code>&lt;{el[1]}&gt;</code>.</>;
    const radix = /typeof (\w+)Primitive\.(\w+)/.exec(b);
    if (radix) return <>Also takes every prop of Radix UI’s <code>{radix[1]}.{radix[2]}</code>.</>;
    return null;
  };
  // A prop typed as the keys of an object (look, variant) is explained by the notes on those keys.
  const keyDocs = Object.fromEntries([...code.matchAll(/^\s+(\w+)\??: keyof typeof (\w+)/gm)].map(([, prop, obj]) => [prop, keysOf(code, obj).filter((k) => k.doc).map((k) => `"${k.key}": ${k.doc}`).join(' ')]));
  const noteFor = (prop) => keyDocs[prop] || '';
  const shortDefault = (d) => (d == null ? '' : d.length > 48 ? 'sample content' : d);
  const inGroup = ALL_ITEMS.filter((x) => x.group === s.group && x.kind === s.kind);
  const here = inGroup.indexOf(s);
  const others = [...inGroup.slice(here + 1), ...inGroup.slice(0, here)].slice(0, 3).map((x) => ({ slug: x.slug, name: x.name, summary: x.summary, group: x.group, kind: x.kind, poster: posterOf(x.slug) }));

  // Across the tabs: the motion of the same part (or the component a motion
  // belongs to), and the sounds that suit it, when the checkout has sounds.
  const across = relatedAcross(s, ALL_ITEMS);
  const fits = soundsFor(s, librarySounds());
  const typeOf = (c) => (c.type === 'range' ? 'number' : c.type === 'toggle' ? 'boolean' : c.type === 'select' ? c.options.map((o) => JSON.stringify(o.value)).join(' | ') : 'string');
  const noteOf = (c) => (c.type === 'range' ? `${c.label}. From ${c.min} to ${c.max}.` : c.type === 'colour' ? `${c.label}. Any CSS colour, or one of the theme’s own.` : `${c.label}.`);
  const listName = app ? 'Screens' : mo ? 'Motions' : fx ? 'Effects' : 'Components';

  return (
    <main className="pk-page lb-page lb-item">
      <JsonLd data={libraryItemLd(s, { published: isPublished(s.slug) })} />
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

            <Showcase slug={s.slug} title={s.name} file={file} lines={lines} app={app} startHeight={app ? 900 : 560} fx={fx || mo ? { name: s.name, component: s.component, controls: s.controls, palette: themePalettes() } : null} motion={mo ? { feel: s.feel, code: s.code, trigger: s.trigger, controls: s.controls } : null} live={liveCtl.length ? { name: s.name, component: s.component, controls: liveCtl, palette: {} } : null}>
              <pre tabIndex={0} aria-label={`Source of ${s.name}`}><code>{code}</code></pre>
            </Showcase>

            <div className="lb-ask"><CopyPrompt prompt={prompt} name={s.name} textHref={`/library-prompt/${s.slug}.md`} /></div>

            <section className="lb-use" aria-labelledby="lb-use-h">
              <div className="lb-use-get">
                <h2 id="lb-use-h">Install, free</h2>
                <CopyCmd cmd={installCommand(s.slug)} />
                {app ? (
                  <p className="lb-note">Writes <code>{file}</code>{s.kit ? <> and the icon file the screens share (<code>components/mobile/lib/icons.tsx</code>)</> : null} into a React Native project that uses NativeWind and has a <code>components.json</code>. Or copy the file from the Code tab. Then <code>import {'{ '}{s.component}{' }'} from "@/{file.replace('.tsx', '')}"</code>.</p>
                ) : (
                  <>
                    <p className="lb-note">Writes <code>{file}</code>{s.kit ? <> and the small kit {mo ? 'the motions' : 'the effects'} share (<code>{mo ? 'components/motion/lib/motion.ts' : 'components/effects/lib/fx.ts'}</code>)</> : null}, and adds the library’s type and corner tokens to your stylesheet. Then <code>import {'{ '}{s.component}{' }'} from "@/{file.replace('.tsx', '')}"</code>.</p>
                    <h2>Fit it to a brand</h2>
                    <FitCommand base={REGISTRY_URL} />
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
                    : <>Written for designlang, MIT licence. </>}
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

            {api.length ? (
              <section className="lb-block" aria-labelledby="lb-props-h">
                <div className="lb-block-head"><h2 id="lb-props-h">Props</h2><span>Read from the component’s own types</span></div>
                {api.map((g) => (
                  <div key={g.name} className="lb-api">
                    {api.length > 1 ? <h3 className="lb-api-h"><code>{g.component}</code></h3> : null}
                    {baseOf(g.base) ? <p className="lb-note lb-api-base">{baseOf(g.base)}</p> : null}
                    <div className="lb-table-wrap">
                      <table className="lb-table lb-props">
                        <thead><tr><th scope="col">Property</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">What it does</th></tr></thead>
                        <tbody>
                          {g.rows.map((r) => (
                            <tr key={r.prop}>
                              <th scope="row"><code>{r.prop}</code>{r.optional ? null : <span className="lb-req"> required</span>}</th>
                              <td><code>{r.type.length > 70 ? `${r.type.slice(0, 67)}…` : r.type}</code></td>
                              <td>{r.def ? <code className="lb-default">{shortDefault(r.def)}</code> : <span className="lb-none">none</span>}</td>
                              <td>{r.doc || noteFor(r.prop) || (/^on[A-Z]/.test(r.prop) ? 'Called when it happens.' : r.prop === 'className' ? 'Classes added to the root.' : r.prop === 'children' ? 'What goes inside.' : '')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </section>
            ) : null}

            {usage ? (
              <section className="lb-block" aria-labelledby="lb-usage-h">
                <div className="lb-block-head"><h2 id="lb-usage-h">Usage</h2><span>Each part, with the props the preview gives it</span></div>
                <div className="lb-block-body"><CopyBlock code={usage} label="Copy the usage" /></div>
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

            {across.length || fits.length ? (
              <section className="lb-block" aria-labelledby="lb-with-h">
                <div className="lb-block-head"><h2 id="lb-with-h">Goes with</h2></div>
                {across.length ? (
                  <p className="lb-prose lb-block-body">
                    {mo ? 'The component it moves: ' : 'Its motion: '}
                    {across.map((x, i) => <span key={x.slug}>{i ? ', ' : ''}<a href={`/library/${x.slug}`}>{x.name}</a></span>)}.
                  </p>
                ) : null}
                {fits.length ? (
                  <p className="lb-prose lb-block-body">
                    Sounds that fit: {fits.map((x, i) => <span key={x.slug}>{i ? ', ' : ''}<a href={`/library/${x.slug}`}>{x.name}</a></span>)}. Made live with the Web Audio API.
                  </p>
                ) : null}
              </section>
            ) : null}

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
