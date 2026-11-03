'use client';

// The centre pill nav: the three jobs first, then features, pricing and docs.
// The current section is the filled pill. The free tools (Watch, Gallery,
// Studio, Motion) live in the footer and the mobile menu.

import { usePathname } from 'next/navigation';

const LINKS = [
  ['/retheme', 'Re-theme'],
  ['/guard', 'Brand Guard'],
  ['/intel', 'Competitor intel'],
  ['/features', 'Features'],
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
