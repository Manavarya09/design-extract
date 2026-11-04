'use client';

// The centre pill nav. The current section is the filled pill; the pages that
// don't fit sit under More, which lights up when one of them is open.

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/features', 'Features'],
  ['/gallery', 'Gallery'],
  ['/slop', 'Slop Score'],
  ['/leaderboard', 'Leaderboard'],
  ['/pricing', 'Pricing'],
  ['/docs', 'Docs'],
];

const MORE = [
  ['/studio', 'Studio', 'Generate a design system from a brief'],
  ['/motion', 'Motion', 'Read the animation of any site'],
  ['/design-index', 'Design Index', 'A thousand sites, measured'],
  ['/bench', 'DesignBench', 'How accurate the reads are'],
  ['/labs', 'Labs', 'Design evaluations for AI teams'],
  ['/changelog', 'Changelog', 'What shipped, and when'],
];

const isAt = (path, href) => path === href || path.startsWith(`${href}/`);

export default function NavLinks() {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const moreActive = MORE.some(([href]) => isAt(path, href));
  return (
    <nav className="nav-pillnav" aria-label="primary">
      {LINKS.map(([href, label]) => {
        const active = isAt(path, href);
        return (
          <a key={href} href={href} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
            {label}
          </a>
        );
      })}
      <div className="nav-more" ref={wrap}>
        <button type="button" className={moreActive ? 'is-active' : undefined} aria-expanded={open} aria-controls="nav-more-menu" onClick={() => setOpen((o) => !o)}>
          More
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 3.5 5 6.5 8 3.5" /></svg>
        </button>
        {open ? (
          <ul id="nav-more-menu" className="nav-more-menu">
            {MORE.map(([href, label, sub]) => (
              <li key={href}>
                <a href={href} aria-current={isAt(path, href) ? 'page' : undefined} onClick={() => setOpen(false)}>
                  <b>{label}</b>
                  <span>{sub}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </nav>
  );
}
