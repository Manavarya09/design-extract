'use client';

import { ContrastIllustration } from './components/Illustrations';

export default function Error({ reset }) {
  return (
    <main>
      <section className="section">
        <div className="wrap">
          <div className="state-card is-error" role="alert">
            <ContrastIllustration />
            <h2>Something <strong>went wrong</strong></h2>
            <p>This page hit an error while loading. It is not you. Try again, or head back to the homepage.</p>
            <div className="pg-hero-cta" style={{ justifyContent: 'center', marginTop: 4 }}>
              <button type="button" className="btn-pill" onClick={() => reset()}>
                Try again
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </button>
              <a href="/" className="btn">Homepage</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
