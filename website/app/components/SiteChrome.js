'use client';

// Which frame a page gets. App routes (lib/app-routes.js) get the app shell
// and nothing from the marketing site; every other page gets the marketing
// nav, footer and sponsor slot. The shell is loaded only on app pages, so
// marketing pages do not carry its code.

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { isAppPath } from '../../lib/app-routes.js';

const AppShell = dynamic(() => import('./app/AppShell'));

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
