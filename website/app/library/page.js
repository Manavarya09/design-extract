// /library: the gallery. Website sections, UI components, effects and mobile
// app screens, each as a live preview. The effects open on designlang's dark stage; sections
// and components are shown unfitted until a visitor fits them to their own site.

import { pageMeta } from '../../lib/seo/meta.js';
import { SECTIONS } from '../../lib/library/sections.js';
import { KINDS, ALL_GROUPS, ALL_ITEMS } from '../../lib/library/catalog.js';
import { UI_COUNT } from '../../lib/library/ui.js';
import { FX_COUNT, isNewEffect } from '../../lib/library/effects.js';
import { APP_COUNT } from '../../lib/library/mobile.js';
import { MOTION_COUNT } from '../../lib/library/motion.js';
import { REGISTRY_URL, FREE_SECTIONS, installCommand } from '../../lib/library/registry.js';
import { OFFER } from '../../lib/packs/offer.js';
import { tabThemes } from '../../lib/library/view.js';
import { SPONSORS } from '../components/SponsorFlow';
import CopyCmd from '../components/CopyCmd';
import { ThemeProvider, Gallery, FitCommand } from './LibraryPreview';
import '../packs/packs.css';
import './library.css';
import './motion.css';
import Starter from './Starter';
import './starter.css';

export const metadata = pageMeta({
  title: `Component library: ${FX_COUNT} animated effects, ${MOTION_COUNT} interface motions, ${SECTIONS.length + UI_COUNT} components and ${APP_COUNT} mobile app screens — designlang`,
  description: `${FX_COUNT} animated effects (shader backgrounds, moving text, pointer and scroll interactions), ${MOTION_COUNT} interface motions with their curves and springs (how dialogs, sheets, lists and controls move between states), and ${SECTIONS.length + UI_COUNT} components, from buttons to whole website sections, in React and Tailwind CSS, and ${APP_COUNT} mobile app screens in React Native. Every one is a live preview you can change.`,
  path: '/library',
});

const SHORT = { section: 'Sections', ui: 'Components', fx: 'Effects', motion: 'Motion', app: 'Mobile' };

export default function LibraryPage() {
  // The gallery has four tabs. Website sections are components too, so they
  // are listed under Components, after the UI components, in their own groups.
  const tab = (kind) => (kind === 'section' ? 'ui' : kind);
  const listed = [...ALL_ITEMS.filter((s) => s.kind !== 'section'), ...ALL_ITEMS.filter((s) => s.kind === 'section')];
  const items = listed.map((s) => ({ slug: s.slug, name: s.name, summary: s.summary, group: s.group, kind: tab(s.kind), isNew: s.kind === 'app' || s.kind === 'motion' || (s.kind === 'fx' && isNewEffect(s)) }));
  const bySlug = new Map(ALL_ITEMS.map((s) => [s.slug, s.component]));
  const groups = [...ALL_GROUPS.filter((g) => g.kind !== 'section'), ...ALL_GROUPS.filter((g) => g.kind === 'section')].filter((g) => g.items.length).map(({ kind, group, items: list }) => ({ kind: tab(kind), group, count: list.length }));
  const kinds = KINDS.filter((k) => k.key !== 'section').map((k) => ({ ...k, ...(k.key === 'ui' ? { label: 'Components', lower: 'components' } : {}), short: SHORT[k.key], count: items.filter((s) => s.kind === k.key).length }));
  return (
    <main className="pk-page lb-page">
      <ThemeProvider themes={tabThemes()}>
        <header className="lb-hero">
          <h1 className="lb-h1">Component library</h1>
          <p className="lb-lede">{FX_COUNT} effects, {MOTION_COUNT} interface motions and {SECTIONS.length + UI_COUNT} components in React and Tailwind CSS. {APP_COUNT} mobile app screens in React Native.</p>
          <Starter items={items.map((s) => ({ ...s, component: bySlug.get(s.slug) }))} />
        </header>

        <Gallery kinds={kinds} groups={groups} items={items} offer={{ pack: OFFER.pack, price: OFFER.price, count: SECTIONS.length }} sponsors={SPONSORS} />

        <section className="lb-cols" id="lb-intro" aria-labelledby="lb-intro-h">
          <h2 id="lb-intro-h" className="pk-h">Introduction</h2>
          <ul className="lb-points">
            <li>Every preview is the real component, running.</li>
            <li>Colours, corners and type come from one theme. Choose “Your brand”, enter your site, and every preview takes it on.</li>
            <li>Motion stops for people who ask for less of it.</li>
            <li>Every motion can be slowed down, compared with no motion, and copied as CSS or for the motion package with the values you set.</li>
            <li>Contrast is measured for every item. <a href="/library/credits">Credits and licences</a>.</li>
          </ul>
        </section>

        <section className="lb-cols" id="lb-install" aria-labelledby="lb-install-h">
          <h2 id="lb-install-h" className="pk-h">Installation</h2>
          <div>
            <p className="lb-note">Free now: {FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{f === 'hero-product' ? 'Hero' : f[0].toUpperCase() + f.slice(1)}</a></span>)}. Everything else is a preview.</p>
            <CopyCmd cmd={installCommand(FREE_SECTIONS[0])} />
            <FitCommand base={REGISTRY_URL} />
          </div>
        </section>
        <p className="pk-fine">“Harbor” and the people in the previews are made up.</p>
      </ThemeProvider>
    </main>
  );
}
