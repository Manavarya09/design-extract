'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import StarCount from './StarCount';
import useAccount from './account/useAccount';
import { appHref } from '../../lib/app-routes.js';
import { openPaywall } from '../../lib/api.js';

export default function MobileMenu({ stars }) {
  const [open, setOpen] = useState(false);
  const { enabled, loading, user } = useAccount();
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef(null);
  const burgerRef = useRef(null);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const burger = burgerRef.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      burger?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={burgerRef}
        className="nav-burger"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        <span className={`nav-burger-bar ${open ? 'is-x1' : ''}`} />
        <span className={`nav-burger-bar ${open ? 'is-x2' : ''}`} />
      </button>

      {open && mounted && createPortal(
        (
          <div className="nav-sheet" role="dialog" aria-modal="true" aria-label="Site menu">
            <button type="button" ref={closeRef} className="nav-sheet-close" onClick={() => setOpen(false)} aria-label="Close menu">
              <span className="nav-burger-bar is-x1" />
              <span className="nav-burger-bar is-x2" />
            </button>
            <nav className="nav-sheet-links" aria-label="primary">
              <a href="/library" onClick={() => setOpen(false)}>Library</a>
              <a href="/features" onClick={() => setOpen(false)}>Features</a>
              <a href="/gallery" onClick={() => setOpen(false)}>Gallery</a>
              <a href="/slop" onClick={() => setOpen(false)}>Slop Score</a>
              <a href="/leaderboard" onClick={() => setOpen(false)}>Leaderboard</a>
              <a href="/design-index" onClick={() => setOpen(false)}>Design Index</a>
              <a href="/bench" onClick={() => setOpen(false)}>DesignBench</a>
              <a href="/pricing" onClick={() => setOpen(false)}>Pricing</a>
              <a href="/studio" onClick={() => setOpen(false)}>Studio</a>
              <a href="/motion" onClick={() => setOpen(false)}>Motion</a>
              <a href="/labs" onClick={() => setOpen(false)}>Labs</a>
              <a href="/docs" onClick={() => setOpen(false)}>Docs</a>
              <a href="/contact" onClick={() => setOpen(false)}>Contact</a>
              <a href="/changelog" onClick={() => setOpen(false)}>Changelog</a>
            </nav>
            <div className="nav-sheet-meta">
              {user ? <a href={appHref('/dashboard')} className="btn-pill nav-sheet-cta">Open your dashboard</a> : null}
              {/* The header hides its Sign in button on the narrowest phones; this is the way in there. */}
              {!user && enabled && !loading ? (
                <button type="button" className="btn-pill nav-sheet-cta" onClick={() => { setOpen(false); openPaywall('sign_in'); }}>Sign in</button>
              ) : null}
              <a href="/docs/getting-started" className="btn-pill nav-sheet-cta" onClick={() => setOpen(false)}>
                Get the CLI
                <span className="btn-pill-arrow" aria-hidden>
                  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </a>
              <a href="https://github.com/Manavarya09/design-extract" target="_blank" rel="noreferrer" className="nav-sheet-row">
                <span>GitHub</span>
                <span><StarCount initial={stars} suffix=" stars" /></span>
              </a>
              <a href="https://www.npmjs.com/package/designlang" target="_blank" rel="noreferrer" className="nav-sheet-row">
                <span>npm</span>
                <span className="mono">npm i designlang</span>
              </a>
            </div>
          </div>
        ),
        document.body
      )}
    </>
  );
}
