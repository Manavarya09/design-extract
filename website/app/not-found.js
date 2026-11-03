import { ReadIllustration } from './components/Illustrations';

export const metadata = {
  title: 'Page not found',
  description: 'That page does not exist. Head back to designlang.',
  robots: { index: false, follow: true },
};

const LINKS = [
  ['/watch', 'Watch it read a site'],
  ['/gallery', 'Gallery'],
  ['/features', 'Features'],
  ['/studio', 'Studio'],
];

export default function NotFound() {
  return (
    <main>
      <section className="pg-hero" style={{ paddingBottom: 24 }}>
        <div className="wrap pg-hero-grid">
          <div>
            <span className="count-pill">Error 404</span>
            <h1 className="h1" style={{ marginTop: 18 }}>
              This page <strong>wandered</strong> <span className="script">off</span>.
            </h1>
            <p className="lede">
              The link may be old, or the permalink may have expired. Nothing is broken on your side.
              Pick up from one of these instead.
            </p>
            <div className="pg-hero-cta">
              <a href="/" className="btn-pill">
                Back to the homepage
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </a>
            </div>
          </div>
          <div className="pg-art" data-reveal><ReadIllustration /></div>
        </div>
      </section>
      <section className="section" style={{ paddingBottom: 8 }}>
        <div className="wrap">
          <div className="grid-3 nf-links">
            {LINKS.map(([href, label], i) => (
              <a key={href} href={href} className={`tile is-link ${['tone-purple', 'tone-lime', 'tone-white', 'tone-grey'][i]}`}>
                <h3>{label}</h3>
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
