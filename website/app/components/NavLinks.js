'use client';

// The centre pill nav. The current section is the filled pill; the pages that
// don't fit sit under More, which lights up when one of them is open.

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/library', 'Library'],
  ['/gallery', 'Gallery'],
  ['/slop', 'Slop Score'],
  ['/leaderboard', 'Leaderboard'],
  ['/pricing', 'Pricing'],
  ['/docs', 'Docs'],
];

// Grouped so the panel reads as two short lists, each item with its painting.
const MORE = [
  { title: 'Tools', items: [
    ['/studio', 'Studio', 'Generate a design system from a brief', 'studio'],
    ['/motion', 'Motion', 'Read the animation of any site', 'motion'],
    ['/design-systems', 'Design systems', 'Real systems, by style', 'design-systems'],
  ] },
  { title: 'Research', items: [
    ['/design-index', 'Design Index', 'A thousand sites, measured', 'index'],
    ['/bench', 'DesignBench', 'How accurate the reads are', 'bench'],
    ['/labs', 'Labs', 'Design evaluations for AI teams', 'labs'],
  ] },
];
const MORE_HREFS = [...MORE.flatMap((g) => g.items.map(([href]) => href)), '/features', '/changelog'];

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

  const moreActive = MORE_HREFS.some((href) => isAt(path, href));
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
          <div id="nav-more-menu" className="nav-more-menu">
            <div className="nav-more-groups">
              {MORE.map((g) => (
                <div key={g.title} className="nav-more-group">
                  <p className="nav-more-title">{g.title}</p>
                  <ul>
                    {g.items.map(([href, label, sub, art]) => (
                      <li key={href}>
                        <a href={href} aria-current={isAt(path, href) ? 'page' : undefined} onClick={() => setOpen(false)}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/art/art-${art}-800.webp`} alt="" width={64} height={48} loading="lazy" />
                          <span><b>{label}</b><small>{sub}</small></span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="nav-more-foot">
              <a href="/features" onClick={() => setOpen(false)}>Features<small>Everything a read gives you</small></a>
              <a href="/changelog" onClick={() => setOpen(false)}>Changelog<small>What shipped, and when</small></a>
              <a href="https://github.com/Manavarya09/design-extract" target="_blank" rel="noreferrer">GitHub<small>Source, issues and releases</small></a>
            </div>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
