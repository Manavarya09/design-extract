// /packs: the Website pack. Eighteen website sections, free to install, shown
// here fitted to three public sites from the readings designlang already
// holds for them (lib/brands). The sections themselves are in the library.

import { Inter, IBM_Plex_Sans } from 'next/font/google';
import { pageMeta } from '../../lib/seo/meta.js';
import { publishedBrands } from '../../lib/brands/brands.js';
import { fitBrand, PICKS, UNFITTED } from '../../lib/packs/fit.js';
import { SECTION_COUNT } from '../../lib/packs/contents.js';
import { GROUPS } from '../../lib/library/sections.js';
import { installCommand } from '../../lib/library/registry.js';
import CopyCmd from '../components/CopyCmd';
import PackDemo from './PackDemo';
import './packs.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-pk-inter', display: 'swap', preload: false });
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-pk-plex', display: 'swap', preload: false });

export const metadata = pageMeta({
  title: 'Website pack: sections that arrive in your brand — designlang',
  description: `${SECTION_COUNT} website sections for a marketing site, free to install with one command, and shown fitted to the colours, type and corners of three real sites.`,
  path: '/packs',
});

function themes() {
  const brands = publishedBrands();
  const fitted = Object.keys(PICKS).map((key) => fitBrand(brands.find((b) => b.page === key)));
  return [...fitted, UNFITTED];
}

const FAQ = [
  ['What do I need to use it?', 'A React project with Tailwind CSS 4 and shadcn/ui set up. The sections follow the shadcn/ui conventions, so they sit beside components you already have. You own the code once it is installed.'],
  ['What does “fitted to a brand” mean beyond colours?', 'Colours are the easy part; any shadcn/ui theme does those. A fitting also sets heading sizes, weights and letter spacing, body size, button and card corners and borders, across every section at once, and the contrast of text and buttons is measured.'],
  ['Can I fit it to my own site?', 'Yes. In the library, choose “Your brand” and enter your site’s address. Every preview takes on what designlang reads, and the fitting is given to you as CSS to paste into your stylesheet.'],
  ['What if designlang reads my site wrong?', 'You see every value it read and can change any of them: they are plain CSS variables. In the preview above, we chose by hand which colour is the page, the text and the accent.'],
  ['Where do the components come from?', 'They are built on open-source work under the MIT and Apache licences, with the original authors credited in each file and on the credits page. Nothing comes from a library that forbids redistribution.'],
];

export default function PacksPage() {
  const list = themes();
  return (
    <main className={`pk-page ${inter.variable} ${plex.variable}`}>
      <section className="pk-top">
        <div>
          <h1 className="acct-title">Website sections that arrive <strong>in your brand</strong></h1>
          <p className="acct-lede">
            {SECTION_COUNT} website sections, enough to build a full marketing site. They are free: install them all with one
            command, or one at a time. Below is the same set fitted to three sites designlang has read.
          </p>
          <a className="pk-jump" href="#pk-demo-h">See it in three brands</a>
        </div>
        <aside className="pk-offer pk-get" aria-label="Install the pack">
          <h2>Install all {SECTION_COUNT}</h2>
          <CopyCmd cmd={installCommand('website-pack')} />
          <ul>
            <li>Free, with the source</li>
            <li>React, Tailwind CSS 4 and shadcn/ui</li>
            <li>Each section is in <a href="/library">the library</a> with its own command</li>
          </ul>
        </aside>
      </section>

      <section aria-labelledby="pk-demo-h">
        <h2 id="pk-demo-h" className="pk-h">One pack, three brands</h2>
        <PackDemo themes={list} />
        <p className="pk-fine">
          Every value shown comes from designlang’s reading of that public site. Which colour is the page, the text and the
          accent was chosen by hand for this preview. Stripe, Linear and PostHog are not affiliated with designlang; “Harbor” is a made-up product.
        </p>
        <p className="pk-fine"><a href="/library#ui">See all {SECTION_COUNT} sections in the library, each with its source and install command.</a></p>
      </section>

      <section className="pk-cols" aria-labelledby="pk-in-h">
        <div>
          <h2 id="pk-in-h" className="pk-h">What is in the pack</h2>
          <p className="pk-p">{SECTION_COUNT} sections in four groups. Each name opens its page, with a live preview, the source and the command that installs it.</p>
        </div>
        <div className="pk-contents">
          {GROUPS.map(({ group, sections }) => (
            <div key={group}>
              <h3>{group}</h3>
              <ul>{sections.map((x) => <li key={x.slug}><a href={`/library/${x.slug}`}>{x.name}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="pk-cols" aria-labelledby="pk-how-h">
        <div>
          <h2 id="pk-how-h" className="pk-h">How to use it</h2>
          <p className="pk-p">Three steps, all free.</p>
        </div>
        <ol className="pk-steps">
          <li><h3>Install the sections</h3><p>One command adds every section to your project, or take one from its page in the library.</p><code>{installCommand('website-pack')}</code></li>
          <li><h3>Read your site</h3><p>designlang opens your site in a real browser and measures the colours, type and corners it uses.</p><code>npx designlang yoursite.com</code></li>
          <li><h3>Fit them to your brand</h3><p>In the library, choose “Your brand” and enter your address. Paste the fitting it gives you into your stylesheet.</p></li>
        </ol>
      </section>

      <section className="price-faq" aria-labelledby="pk-faq-h">
        <h2 id="pk-faq-h">Questions</h2>
        <dl>{FAQ.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
      </section>
    </main>
  );
}
