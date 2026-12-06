// /packs: the pre-sale page for the first brand pack. The preview is real:
// the same sections, redrawn from the readings designlang already holds for
// three public sites (lib/brands). The pack itself is not built yet, and the
// page says so; the terms live in lib/packs/offer.js.

import { Inter, IBM_Plex_Sans } from 'next/font/google';
import { pageMeta } from '../../lib/seo/meta.js';
import { publishedBrands } from '../../lib/brands/brands.js';
import { fitBrand, PICKS, UNFITTED } from '../../lib/packs/fit.js';
import { OFFER, CONTENTS, SECTION_COUNT } from '../../lib/packs/offer.js';
import PackDemo from './PackDemo';
import './packs.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-pk-inter', display: 'swap', preload: false });
const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-pk-plex', display: 'swap', preload: false });

export const metadata = pageMeta({
  title: 'Website pack: sections that arrive in your brand — designlang',
  description: `${SECTION_COUNT} website sections, fitted to your own colours, type and corners from your site’s address, then installed with one command. Pre-order for ${OFFER.price}, one time.`,
  path: '/packs',
});

function themes() {
  const brands = publishedBrands();
  const fitted = Object.keys(PICKS).map((key) => fitBrand(brands.find((b) => b.page === key)));
  return [...fitted, UNFITTED];
}

function Order({ id }) {
  const open = !!OFFER.checkoutUrl;
  return (
    <div className="pk-order" id={id}>
      {open
        ? <a className="pk-buy" href={OFFER.checkoutUrl}>Pre-order for {OFFER.price}</a>
        : <span className="pk-buy is-off" aria-disabled="true">Pre-orders open soon</span>}
      <p>One payment, no subscription. {open ? `Tax is added at checkout where it applies. Refunded in full if the pack is not built.` : `Nothing is charged until pre-orders open.`}</p>
    </div>
  );
}

const FAQ = [
  ['Is the pack built yet?', `Not finished. A first version of the sections exists and you can see it in the library, with three of them free to install. Fitting the pack to your own site, and the command that installs it, are not built. This is a pre-sale. If ${OFFER.goal} people pre-order by ${OFFER.closes}, the pack gets built and delivered by ${OFFER.ships}. If fewer do, everyone is refunded in full and nothing is built.`],
  ['Can I get my money back?', `Yes. Ask for a refund at any time before the pack is delivered and you get all of it back, no reason needed. Write to ${OFFER.contact}.`],
  ['What does “fitted to my brand” mean beyond colours?', 'Colours are the easy part; any shadcn/ui theme does those. The pack also sets heading sizes, weights and letter spacing, body size, button and card corners, borders and spacing from what your own site uses, across every section at once, and checks that text and buttons stay readable.'],
  ['What do I need to use it?', 'A React project with Tailwind CSS. The sections follow the shadcn/ui conventions, so they sit beside components you already have. You own the code once it is installed.'],
  ['What if designlang reads my site wrong?', 'You see every value it read before anything is installed and can correct any of them. In the preview above, we chose by hand which colour is the page, the text and the accent; the pack asks you to confirm the same choice.'],
  ['Where do the components come from?', 'They are built on open-source work under the MIT and Apache licences, with the original authors credited in each file and on a credits page. Nothing comes from a library that forbids redistribution.'],
  ['Who handles payment?', 'Dodo Payments, our merchant of record. They take the payment, handle sales tax and send the receipt. designlang never sees your card details.'],
];

export default function PacksPage() {
  const list = themes();
  return (
    <main className={`pk-page ${inter.variable} ${plex.variable}`}>
      <section className="pk-top">
        <div>
          <p className="pk-status">Pre-sale. Not released yet.</p>
          <h1 className="acct-title">Website sections that arrive <strong>in your brand</strong></h1>
          <p className="acct-lede">
            Give designlang your site’s address. It reads your colours, type and corners, then installs {SECTION_COUNT} website
            sections already fitted to them, with one command. Below is the same set of sections fitted to three sites it has read.
          </p>
          <a className="pk-jump" href="#pk-demo-h">See it in three brands</a>
        </div>
        <aside className="pk-offer" aria-label="The pre-sale offer">
          <p className="pk-offer-price">{OFFER.price}<span> once</span></p>
          <p className="pk-offer-was">{OFFER.laterPrice} after launch</p>
          <ul>
            <li>{SECTION_COUNT} sections, fitted to your site</li>
            <li>A year of updates</li>
            <li>Built if {OFFER.goal} people pre-order by {OFFER.closes}</li>
            <li>Full refund if it is not, or if you ask before delivery</li>
          </ul>
          <Order id="order-top" />
        </aside>
      </section>

      <section aria-labelledby="pk-demo-h">
        <h2 id="pk-demo-h" className="pk-h">One pack, three brands</h2>
        <PackDemo themes={list} />
        <p className="pk-fine">
          Every value shown comes from designlang’s reading of that public site. Which colour is the page, the text and the
          accent was chosen by hand for this preview. Stripe, Linear and PostHog are not affiliated with designlang; “Harbor” is a made-up product.
        </p>
        <p className="pk-fine"><a href="/library">See the first version of all {SECTION_COUNT} sections in the library; three are free to install.</a></p>
      </section>

      <section className="pk-cols" aria-labelledby="pk-in-h">
        <div>
          <h2 id="pk-in-h" className="pk-h">What is planned for the pack</h2>
          <p className="pk-p">{SECTION_COUNT} sections, enough to build a full marketing site. The list may change before delivery; if it does, buyers are told first and can take a refund.</p>
        </div>
        <div className="pk-contents">
          {CONTENTS.map(([group, items]) => (
            <div key={group}>
              <h3>{group}</h3>
              <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="pk-cols" aria-labelledby="pk-how-h">
        <div>
          <h2 id="pk-how-h" className="pk-h">How it will work</h2>
          <p className="pk-p">Three steps, the first two free today in the designlang CLI.</p>
        </div>
        <ol className="pk-steps">
          <li><h3>Read your site</h3><p>designlang opens your site in a real browser and measures what it uses.</p><code>npx designlang yoursite.com</code></li>
          <li><h3>Confirm what it read</h3><p>You see the colours, type and corners and correct anything that is off.</p></li>
          <li><h3>Install the pack</h3><p>One command adds every section to your project, already fitted, with a readability check on each.</p><code>npx designlang pack website</code></li>
        </ol>
      </section>

      <section className="pk-terms" aria-labelledby="pk-terms-h">
        <div>
          <h2 id="pk-terms-h" className="pk-h">The pre-sale, plainly</h2>
          <ul>
            <li><b>{OFFER.price}</b> once, for the Website pack and a year of updates to it. The price after launch is {OFFER.laterPrice}.</li>
            <li>The pack is built only if <b>{OFFER.goal} people</b> pre-order by {OFFER.closes}.</li>
            <li>If it is built, you get it by <b>{OFFER.ships}</b>.</li>
            <li>If it is not, or if you change your mind before delivery, you get a <b>full refund</b>.</li>
          </ul>
        </div>
        <Order id="order-terms" />
      </section>

      <section className="price-faq" aria-labelledby="pk-faq-h">
        <h2 id="pk-faq-h">Before you <strong>pre-order</strong></h2>
        <dl>{FAQ.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
      </section>
    </main>
  );
}
