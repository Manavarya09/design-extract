'use client';

// The centre pill nav. The current section is the filled pill.

import { usePathname } from 'next/navigation';

const LINKS = [
  ['/watch', 'Watch'],
  ['/features', 'Features'],
  ['/gallery', 'Gallery'],
  ['/studio', 'Studio'],
  ['/motion', 'Motion'],
  ['/pricing', 'Pricing'],
  ['/docs', 'Docs'],
];

export default function NavLinks() {
  const path = usePathname() || '/';
  return (
    <nav className="nav-pillnav" aria-label="primary">
      {LINKS.map(([href, label]) => {
        const active = path === href || path.startsWith(`${href}/`);
        return (
          <a key={href} href={href} className={active ? 'is-active' : undefined} aria-current={active ? 'page' : undefined}>
            {label}
          </a>
        );
      })}
    </nav>
  );
}
