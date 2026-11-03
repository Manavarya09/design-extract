'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import WorkspaceSwitcher from './workspace/WorkspaceSwitcher';
import StarCount from './StarCount';

export default function MobileMenu({ stars }) {
  const [open, setOpen] = useState(false);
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
            <WorkspaceSwitcher variant="sheet" />
            <nav className="nav-sheet-links" aria-label="primary">
              <a href="/watch"     onClick={() => setOpen(false)}>Watch it read a site</a>
              <a href="/features"  onClick={() => setOpen(false)}>Features</a>
              <a href="/gallery"   onClick={() => setOpen(false)}>Gallery</a>
              <a href="/studio"    onClick={() => setOpen(false)}>Studio</a>
              <a href="/motion"    onClick={() => setOpen(false)}>Motion analyzer</a>
              <a href="/spec"      onClick={() => setOpen(false)}>DESIGN.md spec</a>
              <a href="/vs/design-extractor" onClick={() => setOpen(false)}>vs design-extractor</a>
              <a href="/compare"   onClick={() => setOpen(false)}>Compare</a>
              <a href="/docs"      onClick={() => setOpen(false)}>Docs</a>
              <a href="/changelog" onClick={() => setOpen(false)}>Changelog</a>
              <a href="/drift"     onClick={() => setOpen(false)}>Drift leaderboard</a>
              <a href="/build"     onClick={() => setOpen(false)}>Build</a>
              <a href="/pricing"   onClick={() => setOpen(false)}>Pricing</a>
              <a href="/dashboard" onClick={() => setOpen(false)}>Dashboard</a>
              <a href="/account"   onClick={() => setOpen(false)}>Account</a>
              <a href="/workspace" onClick={() => setOpen(false)}>Workspace</a>
            </nav>
            <div className="nav-sheet-meta">
              <a href="/watch" className="btn-pill nav-sheet-cta" onClick={() => setOpen(false)}>
                Read your first site free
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
