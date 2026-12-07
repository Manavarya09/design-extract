// /library/all: every item in the library on one plain page, by kind and
// group, each a link to its own page with its one-line summary. The gallery
// at /library draws most of its tabs in the browser; this page is the server-
// drawn index, so every item has a link a crawler (or a person without
// script) can follow.

import { pageMeta } from '../../../lib/seo/meta.js';
import { ALL_GROUPS, ALL_ITEMS } from '../../../lib/library/catalog.js';
import { librarySounds, libraryCollectionLd } from '../../../lib/seo/library.js';
import JsonLd from '../../components/marketing/JsonLd';
import '../../packs/packs.css';
import '../library.css';
import './all.css';

const TABS = [
  { key: 'ui', label: 'Components', kinds: ['ui', 'section'], note: 'React and Tailwind CSS, written to the shadcn/ui conventions: controls, overlays, data, forms, AI chat, and whole website sections.' },
  { key: 'fx', label: 'Effects', kinds: ['fx'], note: 'Animated React effects: shader backgrounds, moving text, pointer and scroll interactions. Each has settings you can change live.' },
  { key: 'motion', label: 'Motion', kinds: ['motion'], note: 'How interface parts move between states, with their springs and curves. Copy each as CSS or for the Motion package.' },
  { key: 'app', label: 'Mobile screens', kinds: ['app'], note: 'React Native screens styled with NativeWind, for iOS and Android.' },
];

const counts = () => {
  const sounds = librarySounds();
  return { sounds, total: ALL_ITEMS.length + sounds.length };
};

export function generateMetadata() {
  const { total, sounds } = counts();
  return pageMeta({
    title: `Every component, effect${sounds.length ? ', motion and sound' : ' and motion'}, A to Z | designlang`,
    description: `All ${total} free items in the designlang library on one page: React and Tailwind components, animated effects, interface motions, React Native screens${sounds.length ? ' and Web Audio sounds' : ''}.`,
    path: '/library/all',
  });
}

function Group({ name, items }) {
  return (
    <div className="la-group">
      <h3>{name}</h3>
      <ul>
        {items.map((x) => (
          <li key={x.slug}>
            <a href={`/library/${x.slug}`}>{x.name}</a>
            <span>{x.summary}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LibraryIndexPage() {
  const { sounds, total } = counts();
  const soundGroups = [...new Set(sounds.map((s) => s.group))].map((group) => ({ group, items: sounds.filter((s) => s.group === group) }));
  const description = `Every item in the designlang library: ${total} free components, effects, motions, mobile screens${sounds.length ? ' and sounds' : ''}, each installable with one shadcn command.`;
  return (
    <main className="pk-page la-page">
      <JsonLd data={libraryCollectionLd({ items: [...ALL_ITEMS.filter((s) => s.kind !== 'section'), ...ALL_ITEMS.filter((s) => s.kind === 'section')], sounds, description })} />
      <section className="lb-top">
        <nav aria-label="Breadcrumb">
          <ol className="lb-crumbs">
            <li><a href="/library">Library</a></li>
            <li><span aria-current="page">Every item</span></li>
          </ol>
        </nav>
        <h1 className="acct-title lb-title">Every item in the library</h1>
        <p className="acct-lede">
          {total} items, all free and open source (MIT). Each one installs into your project with one command,{' '}
          <code>npx shadcn@latest add https://designlang.app/r/&lt;name&gt;.json</code>, and its page has a live preview, the source and the exact command.
          To see them running, open <a href="/library">the gallery</a>.
        </p>
        <nav className="la-jump" aria-label="Kinds">
          {TABS.map((t) => <a key={t.key} href={`#${t.key}`}>{t.label}</a>)}
          {sounds.length ? <a href="#sound">Sounds</a> : null}
        </nav>
      </section>

      {TABS.map((t) => {
        const groups = ALL_GROUPS.filter((g) => t.kinds.includes(g.kind) && g.items.length).sort((x, y) => t.kinds.indexOf(x.kind) - t.kinds.indexOf(y.kind));
        const n = groups.reduce((a, g) => a + g.items.length, 0);
        return (
          <section key={t.key} id={t.key} className="la-kind" aria-labelledby={`la-${t.key}`}>
            <h2 id={`la-${t.key}`} className="pk-h">{t.label} <small>{n}</small></h2>
            <p className="lb-prose">{t.note}</p>
            {groups.map((g) => <Group key={`${g.kind}-${g.group}`} name={g.group} items={g.items} />)}
          </section>
        );
      })}

      {sounds.length ? (
        <section id="sound" className="la-kind" aria-labelledby="la-sound">
          <h2 id="la-sound" className="pk-h">Sounds <small>{sounds.length}</small></h2>
          <p className="lb-prose">Interface sounds made live with the Web Audio API, with no audio file: taps, toggles, feedback, notifications and transitions. Each has pitch, tone and room you can change.</p>
          {soundGroups.map((g) => <Group key={g.group} name={g.group} items={g.items} />)}
        </section>
      ) : null}
    </main>
  );
}
