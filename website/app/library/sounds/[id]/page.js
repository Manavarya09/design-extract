// /library/sounds/<id>: one sound. The stage (press or Space to hear it, its
// real waveform), a control to try it on, its settings with the call they
// make, the install command, when to use it and when not, its props and its
// source.

import { notFound } from 'next/navigation';
import { pageMeta } from '../../../../lib/seo/meta.js';
import { libraryItemLd, itemTitle, itemDescription, markdownPath, itemsForSound } from '../../../../lib/seo/library.js';
import { ALL_ITEMS } from '../../../../lib/library/catalog.js';
import JsonLd from '../../../components/marketing/JsonLd';
import { SOUND_ITEMS, SOUND_GROUPS, soundBundle, getSound } from '../../../../lib/library/sounds.js';
import { installCommand } from '../../../../lib/library/registry.js';
import { sourceOf } from '../../../../lib/library/view.js';
import CopyCmd from '../../../components/CopyCmd';
import { SideList } from '../../LibraryPreview';
import { SoundShowcase, SoundCard } from '../../sound/Sound';
import '../../../packs/packs.css';
import '../../library.css';
import '../../sound/sound.css';

export const dynamicParams = false;

export function generateStaticParams() {
  return SOUND_ITEMS.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const s = getSound(id);
  if (!s) return {};
  // Search-length title and description (templates in lib/seo/library.js).
  const item = { ...s, kind: 'sound' };
  return pageMeta({ title: itemTitle(item), description: itemDescription(item), path: `/library/${s.slug}`, markdown: markdownPath(s.slug) });
}

// What the client needs of a sound: the page passes no file system data.
const forClient = (s) => ({ id: s.id, slug: s.slug, name: s.name, play: s.play, group: s.group, made: s.made, summary: s.summary, use: s.use, demo: s.demo, length: s.length, controls: s.controls, defaults: Object.fromEntries(s.controls.map((c) => [c.prop, c.default])), bundle: soundBundle() });

const PAIRS = { 'toggle-on': 'toggle-off', 'toggle-off': 'toggle-on', open: 'close', close: 'open' };
const HOW_OFTEN = { 'every time': 'Every time: made to be heard many times a minute', sometimes: 'Sometimes: a few times in a session', rare: 'Rarely: a moment worth marking' };

export default async function SoundPage({ params }) {
  const { id } = await params;
  const s = getSound(id);
  if (!s) notFound();
  const side = SOUND_GROUPS.map((g) => ({ group: g.group, items: g.items.map((x) => ({ slug: x.slug, name: x.name })) }));
  const row = SOUND_ITEMS;
  const at = row.indexOf(s);
  const prev = row[at - 1];
  const next = row[at + 1];
  const pair = PAIRS[s.id] ? forClient(getSound(PAIRS[s.id])) : null;
  const code = sourceOf(s);
  const lines = code.split('\n').length - 1;
  const file = `components/sounds/${s.id}.ts`;
  const inGroup = SOUND_ITEMS.filter((x) => x.group === s.group && x !== s).slice(0, 3);
  // The components and motions this sound suits: the other side of the
  // "Sounds that fit" line on their pages.
  const fits = itemsForSound(s, ALL_ITEMS);
  const usage = `import { ${s.play} } from "@/components/sounds/${s.id}"

export function SaveButton() {
  return <button onClick={() => ${s.play}()}>Save</button>
}`;

  return (
    <main className="pk-page lb-page lb-item">
      <JsonLd data={libraryItemLd({ ...s, kind: 'sound' })} />
      <div className="lb-doc">
        <SideList groups={side} current={s.slug} label="Sounds" all="/library#sound" />
        <div className="lb-doc-main">
          <nav aria-label="Breadcrumb">
            <ol className="lb-crumbs">
              <li><a href="/library">Library</a></li>
              <li><a href="/library#sound">Sound</a></li>
              <li>{s.group}</li>
            </ol>
          </nav>
          <header className="lb-dhead">
            <h1 className="lb-h1 lb-h1-item">{s.name}</h1>
            <p className="lb-lede">{s.summary}</p>
          </header>

          <SoundShowcase item={forClient(s)} pair={pair} />

          <section className="lb-block" aria-labelledby="sd-when-h">
            <div className="lb-block-head"><h2 id="sd-when-h">When to use it</h2><span>{HOW_OFTEN[s.frequency]}</span></div>
            <div className="sd-when">
              <div><h3>Use it for</h3><p>{s.use}</p></div>
              <div><h3>Not for</h3><p>{s.avoid}</p></div>
            </div>
          </section>

          <section className="lb-use" aria-labelledby="lb-use-h">
            <div className="lb-use-get">
              <h2 id="lb-use-h">Install, free</h2>
              <CopyCmd cmd={installCommand(s.registryName)} />
              <p className="lb-note">Writes <code>{file}</code> and the kit every sound shares (<code>components/sounds/lib/sound.ts</code>). No package, no audio file, and it works outside React too. Then call <code>{s.play}()</code> from a click, a key press or a tap.</p>
              <pre className="sd-usage" tabIndex={0} aria-label="Using it"><code>{usage}</code></pre>
            </div>
            <div>
              <dl className="lb-facts">
                <div><dt>Sounds like</dt><dd>{s.made}, made live with Web Audio</dd></div>
                <div><dt>Group</dt><dd>{s.group}</dd></div>
                <div><dt>Length</dt><dd>{Math.round(s.length * 1000)}ms, before the room’s tail</dd></div>
                <div><dt>Runs</dt><dd>In the browser, with the Web Audio API</dd></div>
                <div><dt>Needs</dt><dd>Nothing: no package, no file</dd></div>
                <div><dt>Source</dt><dd>{lines} lines, plus the kit</dd></div>
              </dl>
              <p className="pk-fine">Written for designlang, MIT licence. <a href="/library/credits">Credits and licences</a>.</p>
            </div>
          </section>

          <section className="lb-block" aria-labelledby="lb-props-h">
            <div className="lb-block-head"><h2 id="lb-props-h">Options</h2><span>{s.play}(options)</span></div>
            <div className="lb-table-wrap">
              <table className="lb-table lb-props">
                <thead><tr><th scope="col">Option</th><th scope="col">Type</th><th scope="col">Default</th><th scope="col">What it sets</th></tr></thead>
                <tbody>
                  {s.controls.map((c) => (
                    <tr key={c.prop}>
                      <th scope="row"><code>{c.prop}</code></th>
                      <td><code>number</code></td>
                      <td><code className="lb-default">{String(c.default)}</code></td>
                      <td>{c.note || `${c.label}. From ${c.min} to ${c.max}.`}</td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row"><code>vary</code></th>
                    <td><code>number</code></td>
                    <td><code className="lb-default">{String(s.id === 'key' ? 0.5 : s.id === 'slider' ? 0.03 : 0.12)}</code></td>
                    <td>How far each play may wander in pitch, in semitones, so a sound heard often does not tire the ear. 0 plays it the same every time.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="lb-block" aria-labelledby="lb-a11y-h">
            <div className="lb-block-head"><h2 id="lb-a11y-h">Being kind with sound</h2></div>
            <p className="lb-prose lb-block-body">Sound is a second channel, never the only one: whatever it marks is also on screen. Give people a switch for interface sound; the kit keeps it for you (<code>setSoundOn(false)</code>), and <code>{s.play}()</code> stays silent while it is off, while the tab is hidden, and for a repeat within 25ms. Browsers keep audio silent until the person has pressed something on the page, so call it from a click, a key or a tap. It never asks to play through the phone’s silent switch.</p>
          </section>

          <section className="lb-block" aria-labelledby="lb-src-h">
            <div className="lb-block-head"><h2 id="lb-src-h">Source</h2><span>{file}</span></div>
            <div className="lb-code"><pre tabIndex={0} aria-label={`Source of ${s.name}`}><code>{code}</code></pre></div>
          </section>

          {fits.length ? (
            <section className="lb-block" aria-labelledby="sd-with-h">
              <div className="lb-block-head"><h2 id="sd-with-h">Goes with</h2></div>
              <p className="lb-prose lb-block-body">Components and motions this sound suits: {fits.map((x, i) => <span key={x.slug}>{i ? ', ' : ''}<a href={`/library/${x.slug}`}>{x.name}</a></span>)}.</p>
            </section>
          ) : null}

          {inGroup.length ? (
            <section className="lb-block" aria-labelledby="lb-more-h">
              <div className="lb-block-head"><h2 id="lb-more-h">More in {s.group}</h2><a href="/library#sound">See them all</a></div>
              <ul className="lb-grid lb-grid-3">
                {inGroup.map((x) => <SoundCard key={x.slug} item={forClient(x)} />)}
              </ul>
            </section>
          ) : null}

          <nav className="lb-pager" aria-label="Previous and next">
            {prev ? <a href={`/library/${prev.slug}`}><span>Previous</span><b>{prev.name}</b></a> : <a href="/library#sound"><span>Back to</span><b>All sounds</b></a>}
            {next ? <a href={`/library/${next.slug}`} className="is-next"><span>Next</span><b>{next.name}</b></a> : <a href="/library#sound" className="is-next"><span>Back to</span><b>All sounds</b></a>}
          </nav>
        </div>
      </div>
    </main>
  );
}
