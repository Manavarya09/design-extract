// /library: the Website pack's sections (in the groups /packs promises,
// lib/packs/offer.js) and the UI components, as real components. Each has a
// live preview that can be switched between three example fittings and the
// stock look.

import { pageMeta } from '../../lib/seo/meta.js';
import { SECTIONS } from '../../lib/library/sections.js';
import { KINDS, ALL_GROUPS, ALL_ITEMS } from '../../lib/library/catalog.js';
import { UI_COUNT } from '../../lib/library/ui.js';
import { REGISTRY_URL, fittedThemes, FREE_SECTIONS } from '../../lib/library/registry.js';
import { OFFER } from '../../lib/packs/offer.js';
import { tabThemes, readabilitySummary } from '../../lib/library/view.js';
import { PAIRS } from '../../lib/packs/theme.js';
import CopyCmd from '../components/CopyCmd';
import { ThemeProvider, Browser, FitCommand, FittingValues } from './LibraryPreview';
import '../packs/packs.css';
import './library.css';

export const metadata = pageMeta({
  title: `Component library: ${SECTIONS.length} website sections and ${UI_COUNT} UI components that take on a brand — designlang`,
  description: `${SECTIONS.length} website sections and ${UI_COUNT} UI components and app screens in React and Tailwind CSS, written to the shadcn/ui conventions. See each one fitted to Stripe, Linear and PostHog, with measured contrast for every fitting.`,
  path: '/library',
});

export default function LibraryPage() {
  const themes = tabThemes();
  const sum = readabilitySummary();
  const fittings = fittedThemes().map((t) => ({ key: t.key, name: t.name, host: t.host, shape: t.shape, border: t.colours.border, field: t.colours.input }));
  const cards = ALL_ITEMS.map((s) => ({ slug: s.slug, name: s.name, summary: s.summary, group: s.group, kind: s.kind }));
  const groups = ALL_GROUPS.map(({ kind, group, items }) => ({ kind, group, count: items.length }));
  const kinds = KINDS.map((k) => ({ ...k, count: ALL_ITEMS.filter((s) => s.kind === k.key).length }));
  return (
    <main className="pk-page lb-page">
      <ThemeProvider themes={themes}>
        <header className="lb-head">
          <div>
            <p className="pk-status">Version 1 of the Website pack, and a first look at the UI components</p>
            <h1 className="lb-h1">Sections and components that take on a brand</h1>
            <p className="lb-lede">
              {SECTIONS.length} sections for a marketing site and {UI_COUNT} UI components and app screens, in React and Tailwind CSS,
              written to the shadcn/ui conventions. Each one reads its colours, corners, heading type and borders from a theme, so
              the same code fits any brand. Pick a brand below to see every preview change.
            </p>
          </div>
          <div className="lb-head-side">
            <h2>Get all {SECTIONS.length} website sections, fitted to your site</h2>
            <a className="lb-buy" href="/packs">Pre-order the pack for {OFFER.price}</a>
            <p className="lb-note">Free to install now: {FREE_SECTIONS.map((f, i) => <span key={f}>{i ? ', ' : ''}<a href={`/library/${f}`}>{f === 'hero-product' ? 'Hero' : f[0].toUpperCase() + f.slice(1)}</a></span>)}. The other sections are previews until the pack is released. The UI components are previews too: they are not part of the Website pack and cannot be installed yet.</p>
          </div>
        </header>

        <Browser kinds={kinds} groups={groups} sections={cards} />
        <p className="pk-fine">
          Every value in a fitted preview comes from designlang’s reading of that public site; which colour is the page, the text
          and the accent was chosen by hand. Stripe, Linear and PostHog are not affiliated with designlang. “Harbor”, its customers
          and the people quoted are made up.
        </p>

        <section className="lb-cols" aria-labelledby="lb-fit-h">
          <div>
            <h2 id="lb-fit-h" className="pk-h">What a fitting sets</h2>
            <p className="pk-p">More than colours. A fitting is one small theme the shadcn CLI writes into your stylesheet; every section and component reads it.</p>
          </div>
          <div>
            <FittingValues fittings={fittings} />
            <FitCommand base={REGISTRY_URL} />
          </div>
        </section>

        <section className="lb-cols" aria-labelledby="lb-read-h">
          <div>
            <h2 id="lb-read-h" className="pk-h">Readability is measured, not promised</h2>
          </div>
          <div>
            <p className="lb-prose">
              Each section and component is opened in a real browser in each fitting, at 1280px and at 360px wide. A script reads every piece of
              visible text and computes its WCAG 2 contrast ratio against the background actually painted behind it. It checks filled
              buttons and form field edges the same way, and that nothing is wider than a 360px screen.
            </p>
            <p className="lb-prose">
              Latest run: {sum.fittedPass} of {sum.fittedChecks} fitted previews pass ({sum.sections} sections and components in three fittings, {sum.pieces.toLocaleString('en-GB')} pieces of text).
              Text must reach 4.5:1, large text and field edges 3:1. A fitting is also checked before it is built, across the {PAIRS.length} colour
              pairs the library uses. With nothing fitted, {sum.stockShort} fall short, because the stock shadcn/ui field edge is 1.25:1; each
              page shows its own numbers.
            </p>
          </div>
        </section>

        <section className="lb-cols" aria-labelledby="lb-credit-h">
          <div>
            <h2 id="lb-credit-h" className="pk-h">Where the code comes from</h2>
          </div>
          <div>
            <p className="lb-prose">
              All {SECTIONS.length} sections and {UI_COUNT} components were written for this library; none is adapted from another library. They follow the shadcn/ui
              conventions (MIT) and are styled with Tailwind CSS (MIT). The interactive components, such as the dialog, the menus and the select, are built on
              Radix UI primitives (MIT), which they import as a dependency. The <a href="/library/credits">credits page</a> lists every
              source and its licence.
            </p>
          </div>
        </section>
      </ThemeProvider>
    </main>
  );
}
