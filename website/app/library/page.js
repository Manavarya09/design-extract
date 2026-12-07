// /library: the gallery. Website sections, UI components, effects and mobile
// app screens, each as a live preview. The effects open on designlang's dark stage; sections
// and components are shown unfitted until a visitor fits them to their own site.

import { pageMeta } from '../../lib/seo/meta.js';
import { libraryCollectionLd } from '../../lib/seo/library.js';
import JsonLd from '../components/marketing/JsonLd';
import { SECTIONS } from '../../lib/library/sections.js';
import { KINDS, ALL_GROUPS, ALL_ITEMS } from '../../lib/library/catalog.js';
import { UI_COUNT } from '../../lib/library/ui.js';
import { FX_COUNT, isNewEffect } from '../../lib/library/effects.js';
import { posterOf } from '../../lib/library/view.js';
import { APP_COUNT } from '../../lib/library/mobile.js';
import { MOTION_COUNT } from '../../lib/library/motion.js';
import { SOUND_ITEMS, SOUND_GROUPS, SOUND_COUNT, SOUND_FEATURED, soundBundle } from '../../lib/library/sounds.js';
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

// Search-length title and description (60 and 160 at most); the counts are
// on the page, not in the title, so the title stays put between releases.
export const metadata = pageMeta({
  title: 'Free React and shadcn Component Library | designlang',
  description: 'Free React, Tailwind and shadcn/ui components, website sections, animated effects, motions, mobile screens and UI sounds. One npx shadcn add command each.',
  path: '/library',
});

const SHORT = { section: 'Sections', ui: 'Components', fx: 'Effects', motion: 'Motion', sound: 'Sound', app: 'Mobile' };

export default function LibraryPage() {
  // The gallery has four tabs. Website sections are components too, so they
  // are listed under Components, after the UI components, in their own groups.
  const tab = (kind) => (kind === 'section' ? 'ui' : kind);
  const listed = [...ALL_ITEMS.filter((s) => s.kind !== 'section'), ...ALL_ITEMS.filter((s) => s.kind === 'section')];
  // Sounds are not in ALL_ITEMS (that list is for things you look at); they
  // join the gallery here, as their own tab, after Motion.
  const sounds = [...SOUND_ITEMS].sort((a, b) => Number(b.id === SOUND_FEATURED) - Number(a.id === SOUND_FEATURED)).map((s) => ({ slug: s.slug, id: s.id, name: s.name, summary: s.summary, use: s.use, group: s.group, made: s.made, kind: 'sound', component: s.play, play: s.play, length: s.length, controls: s.controls, defaults: Object.fromEntries(s.controls.map((c) => [c.prop, c.default])), bundle: soundBundle(), isNew: true }));
  const items = [...listed.map((s) => ({ slug: s.slug, name: s.name, summary: s.summary, group: s.group, kind: tab(s.kind), component: s.component, poster: posterOf(s.slug), isNew: s.kind === 'app' || s.kind === 'motion' || (s.kind === 'fx' && isNewEffect(s)) })), ...sounds];
  const groups = [...ALL_GROUPS.filter((g) => g.kind !== 'section'), ...SOUND_GROUPS.map((g) => ({ kind: 'sound', ...g })), ...ALL_GROUPS.filter((g) => g.kind === 'section')].filter((g) => g.items.length).map(({ kind, group, items: list }) => ({ kind: tab(kind), group, count: list.length }));
  const SOUND_KIND = { key: 'sound', label: 'Sound', lower: 'sounds', one: 'sound' };
  const order = KINDS.filter((k) => k.key !== 'section').flatMap((k) => (k.key === 'motion' ? [k, SOUND_KIND] : [k]));
  const kinds = order.map((k) => ({ ...k, ...(k.key === 'ui' ? { label: 'Components', lower: 'components' } : {}), short: SHORT[k.key], count: items.filter((s) => s.kind === k.key).length }));
  return (
    <main className="pk-page lb-page">
      <JsonLd data={libraryCollectionLd({ items: listed, sounds: SOUND_ITEMS, description: 'Every item in the designlang library: free components, effects, motions, mobile screens and sounds, each installable with one shadcn command.' })} />
      <ThemeProvider themes={tabThemes()}>
        <header className="lb-hero">
          <h1 className="lb-h1">Free component library</h1>
          <p className="lb-lede">{FX_COUNT} effects, {MOTION_COUNT} interface motions and {SECTIONS.length + UI_COUNT} components in React and Tailwind CSS. {SOUND_COUNT} interface sounds, made live in the browser. {APP_COUNT} mobile app screens in React Native. All free and open source (MIT); see <a href="/library/all">every item, A to Z</a>.</p>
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
