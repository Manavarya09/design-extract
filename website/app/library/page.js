// /library: the gallery. Website sections, UI components, effects and mobile
// app screens, each as a live preview. The effects open on designlang's dark stage; sections
// and components are shown unfitted until a visitor fits them to their own site.

import { pageMeta } from '../../lib/seo/meta.js';
import { libraryCollectionLd } from '../../lib/seo/library.js';
import JsonLd from '../components/marketing/JsonLd';
import { SECTIONS } from '../../lib/library/sections.js';
import { KINDS, ALL_GROUPS, ALL_ITEMS, tabOf, countByTab, inGallery } from '../../lib/library/catalog.js';

import { isNewEffect } from '../../lib/library/effects.js';
import { posterOf } from '../../lib/library/view.js';
import { APP_COUNT } from '../../lib/library/mobile.js';

import { SOUND_ITEMS, SOUND_GROUPS, SOUND_COUNT, SOUND_FEATURED, soundBundle } from '../../lib/library/sounds.js';
import { GRADIENT_ITEMS, GRADIENT_GROUPS, GRADIENT_COUNT, GRADIENT_FEATURED } from '../../lib/library/gradients.js';
import { REGISTRY_URL, installCommand } from '../../lib/library/registry.js';
import { tabThemes } from '../../lib/library/view.js';
import { SPONSORS } from '../components/SponsorFlow';
import CopyCmd from '../components/CopyCmd';
import { ThemeProvider, Gallery, FitCommand } from './LibraryPreview';
import '../packs/packs.css';
import './library.css';
import './motion.css';
import StarterButton from './StarterButton';
import './starter.css';
import './sound/sound.css';
import './gradient/gradient.css';

// Search-length title and description (60 and 160 at most); the counts are
// on the page, not in the title, so the title stays put between releases.
export const metadata = pageMeta({
  title: 'Free React and shadcn Component Library | designlang',
  description: 'Free React, Tailwind and shadcn/ui components, sections, animated effects, motions, mobile screens, UI sounds and WebGL and CSS gradients. One shadcn command each.',
  path: '/library',
});

const SHORT = { section: 'Sections', ui: 'Components', fx: 'Effects', motion: 'Motion', sound: 'Sound', gradient: 'Gradients', app: 'Mobile' };

export default function LibraryPage() {
  // Website sections are components too, and so are the effects and motions
  // that are whole sections of a page: Components lists the UI components,
  // then those showpieces, then the website sections (see tabOf).
  const moved = (s) => s.kind !== 'section' && tabOf(s.kind, s.group) !== s.kind;
  const listed = [...ALL_ITEMS.filter((s) => s.kind !== 'section' && !moved(s)), ...ALL_ITEMS.filter(moved), ...ALL_ITEMS.filter((s) => s.kind === 'section' && inGallery(s))];
  // Sounds are not in ALL_ITEMS (that list is for things you look at); they
  // join the gallery here, as their own tab, after Motion.
  const sounds = [...SOUND_ITEMS].sort((a, b) => Number(b.id === SOUND_FEATURED) - Number(a.id === SOUND_FEATURED)).map((s) => ({ slug: s.slug, id: s.id, name: s.name, summary: s.summary, use: s.use, group: s.group, made: s.made, kind: 'sound', component: s.play, play: s.play, length: s.length, controls: s.controls, defaults: Object.fromEntries(s.controls.map((c) => [c.prop, c.default])), bundle: soundBundle(), isNew: true }));
  // Gradients are not in ALL_ITEMS either: plain CSS, painted on the page.
  const gradients = [...GRADIENT_ITEMS].sort((a, b) => Number(b.id === GRADIENT_FEATURED) - Number(a.id === GRADIENT_FEATURED)).map((g) => ({ slug: g.slug, id: g.id, name: g.name, summary: g.summary, group: g.group, kind: 'gradient', component: g.component, isNew: true }));
  const items = [...listed.map((s) => ({ slug: s.slug, name: s.name, summary: s.summary, group: s.group, kind: tabOf(s.kind, s.group), from: s.kind, component: s.component, poster: posterOf(s.slug), isNew: s.kind === 'app' || s.kind === 'motion' || (s.kind === 'fx' && isNewEffect(s)) })), ...sounds, ...gradients];
  const movedGroup = (g) => g.kind !== 'section' && tabOf(g.kind, g.group) !== g.kind;
  const groups = [...ALL_GROUPS.filter((g) => g.kind !== 'section' && !movedGroup(g)), ...SOUND_GROUPS.map((g) => ({ kind: 'sound', ...g })), ...GRADIENT_GROUPS.map((g) => ({ kind: 'gradient', ...g })), ...ALL_GROUPS.filter(movedGroup), ...ALL_GROUPS.filter((g) => g.kind === 'section').map((g) => ({ ...g, items: g.items.filter((s) => inGallery({ ...s, kind: 'section' })) }))].filter((g) => g.items.length).map(({ kind, group, items: list }) => ({ kind: tabOf(kind, group), group, count: list.length }));
  const SOUND_KIND = { key: 'sound', label: 'Sound', lower: 'sounds', one: 'sound' };
  const GRADIENT_KIND = { key: 'gradient', label: 'Gradients', lower: 'gradients', one: 'gradient' };
  const order = KINDS.filter((k) => k.key !== 'section').flatMap((k) => (k.key === 'motion' ? [k, SOUND_KIND, GRADIENT_KIND] : [k]));
  const kinds = order.map((k) => ({ ...k, ...(k.key === 'ui' ? { label: 'Components', lower: 'components' } : {}), short: SHORT[k.key], count: items.filter((s) => s.kind === k.key).length }));
  return (
    <main className="pk-page lb-page">
      <JsonLd data={libraryCollectionLd({ items: listed, sounds: SOUND_ITEMS, description: 'Every item in the designlang library: free components, effects, motions, mobile screens and sounds, each installable with one shadcn command.' })} />
      <ThemeProvider themes={tabThemes()}>
        <header className="lb-hero">
          <h1 className="lb-h1">Free component library</h1>
          <p className="lb-lede">{countByTab('fx')} effects, {countByTab('motion')} interface motions and {countByTab('ui')} components and page sections in React and Tailwind CSS. {SOUND_COUNT} interface sounds, made live in the browser. {GRADIENT_COUNT} customisable gradients in CSS, SVG and live WebGL. {APP_COUNT} mobile app screens in React Native. All free and open source (MIT); see <a href="/library/all">every item, A to Z</a>.</p>
          <StarterButton items={items} />
        </header>

        <Gallery kinds={kinds} groups={groups} items={items} sponsors={SPONSORS} />

        <section className="lb-cols" id="lb-intro" aria-labelledby="lb-intro-h">
          <h2 id="lb-intro-h" className="pk-h">Introduction</h2>
          <ul className="lb-points">
            <li>Every preview is the real component, running.</li>
            <li>Colours, corners and type come from one theme. Choose “Your brand”, enter your site, and every preview takes it on.</li>
            <li>Motion stops for people who ask for less of it.</li>
            <li>Every motion can be slowed down, compared with no motion, and copied as CSS or for the motion package with the values you set.</li>
            <li>Every gradient can be changed: colours, angle, softness, grain and motion, then copied as CSS, Tailwind or React. The WebGL ones are live shaders in a React component, with no package.</li>
            <li>Every sound is made in the browser with the Web Audio API: no audio files, a few hundred bytes each, and its pitch, tone and room change with one argument.</li>
            <li>Contrast is measured for every item. <a href="/library/credits">Credits and licences</a>.</li>
          </ul>
        </section>

        <section className="lb-cols" id="lb-install" aria-labelledby="lb-install-h">
          <h2 id="lb-install-h" className="pk-h">Installation</h2>
          <div>
            <p className="lb-note">Everything is free to install. Each item’s page has its own command; this one adds all {SECTIONS.length} website sections at once.</p>
            <CopyCmd cmd={installCommand('website-pack')} />
            <FitCommand base={REGISTRY_URL} />
          </div>
        </section>
        <p className="pk-fine">“Harbor” and the people in the previews are made up.</p>
      </ThemeProvider>
    </main>
  );
}
