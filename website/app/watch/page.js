import { SITE_URL } from '../seo-config';
import WatchClient from './WatchClient';

export const metadata = {
  title: 'Read a site, live — designlang',
  description: 'Paste any URL and watch a real browser open the page and read its design system: colours, type, spacing and components, then the files to take with you.',
  alternates: { canonical: `${SITE_URL}/watch` },
  openGraph: { title: 'Watch designlang read a site', description: 'A real browser opens any URL and reads its design system, live.', url: `${SITE_URL}/watch` },
};

export default function WatchPage() {
  return (
    <main>
      <section className="section" style={{ paddingTop: 72, paddingBottom: 24 }}>
        <div className="wrap">
          <h1 className="h1" style={{ fontSize: 'clamp(38px, 6vw, 68px)', maxWidth: '18ch' }}>Watch a browser read a site</h1>
          <p className="lede" style={{ marginTop: 18, maxWidth: '54ch' }}>
            A real browser opens the page and reads its colours, type, spacing and components as you watch. Your first read is free; sign in for three more.
          </p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 8 }}>
        <div className="wrap">
          <WatchClient />
        </div>
      </section>
    </main>
  );
}
