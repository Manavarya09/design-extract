// Static-site stand-in for /watch (see scripts/build-static.mjs). With an API
// server (NEXT_PUBLIC_API_BASE) it is the live page, reading ?u= in the
// browser; without one it says live reads are paused and hands over the CLI.
import { SITE_URL } from '../seo-config';
import { LIVE_API } from '../../lib/api.js';
import PausedCommand from './PausedCommand';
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
  },
};

const PAUSED_METADATA = {
  title: 'Watch — live reads are paused',
  description: 'Live reads on designlang.app are paused. Run any site through designlang on your own machine with one command.',
  alternates: { canonical: `${SITE_URL}/watch` },
};

export const metadata = LIVE_API ? LIVE_METADATA : PAUSED_METADATA;

export default function WatchPage() {
  if (LIVE_API) {
    return (
      <main>
        <section className="section" style={{ paddingTop: 72, paddingBottom: 24 }}>
          <div className="wrap">
            <p className="eyebrow">watch · live</p>
            <h1 className="h1" style={{ fontSize: 'clamp(38px, 6vw, 68px)', maxWidth: '16ch' }}>
              Watch the browser <em style={{ fontStyle: 'normal', color: 'var(--red-3)' }}>read</em> a site.
            </h1>
            <p className="lede" style={{ marginTop: 18, maxWidth: '52ch' }}>
              Real headless Chromium opens the page and reads its design system in real time.
              Your first run is free when you sign in. Then share the result.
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
  return (
    <main>
      <section className="section" style={{ paddingTop: 72, paddingBottom: 72 }}>
        <div className="wrap">
          <p className="eyebrow">watch · paused</p>
          <h1 className="h1" style={{ fontSize: 'clamp(38px, 6vw, 68px)', maxWidth: '16ch' }}>
            Live reads are paused.
          </h1>
          <p className="lede" style={{ marginTop: 18, maxWidth: '52ch' }}>
            This site can't run a browser right now. The same extraction runs on your
            machine in about ten seconds, free, with nothing to sign up for.
          </p>
          <PausedCommand />
          <p style={{ marginTop: 28 }}>
            <a className="btn btn-ghost" href="/gallery">Browse the gallery</a>
          </p>
        </div>
      </section>
    </main>
  );
}
