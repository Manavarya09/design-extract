// /library: the Website pack as real components. Every section is listed in
// the groups /packs promises (lib/packs/offer.js), with a live preview that
// can be switched between three example fittings and the stock look.

import { pageMeta } from '../../lib/seo/meta.js';
import { GROUPS, SECTIONS } from '../../lib/library/sections.js';
import { REGISTRY_URL, installCommand, fittedThemes } from '../../lib/library/registry.js';
import { tabThemes, readabilitySummary } from '../../lib/library/view.js';
import { PAIRS } from '../../lib/packs/theme.js';
import CopyCmd from '../components/CopyCmd';
import { ThemeProvider, ThemeTabs, Thumb, FitCommand, FittingValues } from './LibraryPreview';
import '../packs/packs.css';
import './library.css';

export const metadata = pageMeta({
  title: `Component library: ${SECTIONS.length} website sections that take on a brand — designlang`,
  description: `${SECTIONS.length} React and Tailwind CSS website sections that install with the shadcn CLI. See each one fitted to Stripe, Linear and PostHog, with measured contrast for every fitting.`,
  path: '/library',
});

export default function LibraryPage() {
  const themes = tabThemes();
  const sum = readabilitySummary();
  const fittings = fittedThemes().map((t) => ({ key: t.key, name: t.name, host: t.host, shape: t.shape, border: t.colours.border, field: t.colours.input }));
  return (
    <main className="pk-page">
      <ThemeProvider themes={themes}>
        <section className="pk-top lb-top">
          <p className="pk-status">Version 1 of the Website pack</p>
          <h1 className="acct-title">Website sections that <strong>take on a brand</strong></h1>
          <p className="acct-lede">
            {SECTIONS.length} sections for a marketing site, written in React and Tailwind CSS to the shadcn/ui conventions.
            Each one reads its colours, corners, heading type and borders from a theme, so the same code can be fitted to
            any brand. The previews below show three example fittings from sites designlang has read.
          </p>
          <CopyCmd cmd={installCommand('website-pack')} />
          <p className="lb-note">Installs all {SECTIONS.length} sections into <code>components/website-pack</code>. You need a React project with Tailwind CSS 4 and shadcn/ui set up. Fitting the pack to your own site is what the <a href="/packs">pre-sale</a> is for.</p>
        </section>

        <section aria-labelledby="lb-all-h">
          <h2 id="lb-all-h" className="pk-h">All {SECTIONS.length} sections</h2>
          <div className="lb-sticky">
            <ThemeTabs label="Brand every preview on this page is fitted to" />
          </div>
          {GROUPS.map(({ group, sections }) => (
            <div key={group} className="lb-group">
              <div className="lb-group-head">
                <h3 className="pk-h">{group}</h3>
                <span>{sections.length} sections</span>
              </div>
              <ul className="lb-grid">
                {sections.map((s) => (
                  <li key={s.slug} className="lb-card">
                    <Thumb slug={s.slug} title={s.name} />
                    <div className="lb-card-text">
                      <h3><a href={`/library/${s.slug}`}>{s.name}</a></h3>
                      <p>{s.summary}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="pk-fine">
            Every value in a fitted preview comes from designlang’s reading of that public site; which colour is the page, the text
            and the accent was chosen by hand. Stripe, Linear and PostHog are not affiliated with designlang. “Harbor”, its customers
            and the people quoted are made up.
          </p>
        </section>

        <section className="lb-cols" aria-labelledby="lb-fit-h">
          <div>
            <h2 id="lb-fit-h" className="pk-h">What a fitting sets</h2>
            <p className="pk-p">More than colours. A fitting is one small theme the shadcn CLI writes into your stylesheet; every section reads it.</p>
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
              Each section is opened in a real browser in each fitting, at 1280px and at 360px wide. A script reads every piece of
              visible text and computes its WCAG 2 contrast ratio against the background actually painted behind it. It checks filled
              buttons and form field edges the same way, and that nothing is wider than a 360px screen.
            </p>
            <p className="lb-prose">
              Latest run: {sum.fittedPass} of {sum.fittedChecks} fitted previews pass ({sum.sections} sections in three fittings, {sum.pieces.toLocaleString('en-GB')} pieces of text).
              Text must reach 4.5:1, large text and field edges 3:1. A fitting is also checked before it is built, across the {PAIRS.length} colour
              pairs the sections use. With nothing fitted, {sum.stockShort} sections fall short, because the stock shadcn/ui field edge is 1.25:1; each
              section’s page shows its own numbers.
            </p>
          </div>
        </section>

        <section className="lb-cols" aria-labelledby="lb-credit-h">
          <div>
            <h2 id="lb-credit-h" className="pk-h">Where the code comes from</h2>
          </div>
          <div>
            <p className="lb-prose">
              All {SECTIONS.length} sections were written for this pack; none is adapted from another library. They follow the shadcn/ui
              conventions (MIT) and are styled with Tailwind CSS (MIT). The <a href="/library/credits">credits page</a> lists every
              source and its licence.
            </p>
          </div>
        </section>
      </ThemeProvider>
    </main>
  );
}
