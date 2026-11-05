// Static-site stand-in for /watch (see scripts/build-static.mjs). With an API
// server (NEXT_PUBLIC_API_BASE) it is the live page, reading ?u= in the
// browser; without one it shows the one command that reads the site locally.
import { SITE_URL } from '../seo-config';
import { LIVE_API } from '../../lib/api.js';
import { FREE_RUNS } from '../../lib/plan.js';
import RunLocally from './PausedCommand';
import { publishedBrands } from '../../lib/brands/brands.js';
import '../marketing.css';
import LiveWatch from './LiveWatch';

const LIVE_METADATA = {
  title: 'Watch — see designlang read a website, live',
  description:
    'Paste any URL and watch a real headless browser open the page and read its whole design system in real time — palette, type, spacing and motion lifting off the page into a design system as it goes. Share the result; the link unfurls the number.',
  alternates: { canonical: `${SITE_URL}/watch` },
  openGraph: {
    title: 'designlang · watch it read a site',
    description: 'A real browser opens any URL and reads its design system, live. Then share it.',
    url: `${SITE_URL}/watch`,
    images: ['/opengraph-image'],
  },
};

const PAUSED_METADATA = {
  title: 'Read any site from your terminal — designlang',
  description: 'One command reads any live site’s colours, type and spacing and writes DTCG tokens, Tailwind, shadcn, Figma variables and rules for Cursor and Claude. Free, no account.',
  alternates: { canonical: `${SITE_URL}/watch` },
  robots: { index: false },
};

export const metadata = LIVE_API ? LIVE_METADATA : PAUSED_METADATA;

export default function WatchPage() {
  if (LIVE_API) {
    return (
      <main>
        <section className="section" style={{ paddingTop: 72, paddingBottom: 24 }}>
          <div className="wrap">
            <h1 className="h1" style={{ fontSize: 'clamp(38px, 6vw, 68px)', maxWidth: '18ch' }}>
              Watch the browser <strong>read</strong> a <span className="script">site</span>
            </h1>
            <p className="lede" style={{ marginTop: 18, maxWidth: '52ch' }}>
              Real headless Chromium opens the page and reads its design system in real time.
              Your first read is free. Sign in for {FREE_RUNS} more, or run any site free in your terminal.
            </p>
          </div>
        </section>
        <section className="section" style={{ paddingTop: 8 }}>
          <div className="wrap">
            <LiveWatch />
          </div>
        </section>
      </main>
    );
  }
  // Sites already in the gallery get a link to their page.
  const read = Object.fromEntries(publishedBrands().map((b) => [b.host, { page: b.page, name: b.name }]));
  return (
    <main>
      <RunLocally read={read} />
    </main>
  );
}
