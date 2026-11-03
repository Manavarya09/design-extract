'use client';

// Which frame a page gets. App routes (lib/app-routes.js) get the app shell
// and nothing from the marketing site; every other page gets the marketing
// nav, footer and sponsor slot.

import { usePathname } from 'next/navigation';
import { isAppPath } from '../../lib/app-routes.js';

// Imported directly, not lazily: a lazy shell rendered nothing until its
// code arrived, so every app page flashed blank before the sidebar appeared.
import AppShell from './app/AppShell';

export default function SiteChrome({ nav, footer, extras, children }) {
  const pathname = usePathname() || '/';
  if (isAppPath(pathname)) return <AppShell>{children}</AppShell>;
  return (
    <>
      {nav}
      {children}
      {footer}
      {extras}
    </>
  );
}
