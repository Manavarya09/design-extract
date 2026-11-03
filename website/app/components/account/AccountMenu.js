'use client';

// The marketing nav's account slot. Signed out: "Sign in" and "See plans".
// Signed in: "Open app" (the product on app.designlang.app), plus "See plans"
// only for Free accounts; paid plans never see an upsell. Nothing shows while
// the session loads (lib/app-nav.js navActions).

import useAccount from './useAccount';
import { openPaywall } from '../../../lib/api.js';
import { appHref } from '../../../lib/app-routes.js';
import { navActions } from '../../../lib/app-nav.js';

export default function AccountMenu() {
  const account = useAccount();
  const paid = account.paid || (!!account.credits?.plan && account.credits.plan !== 'free');
  const show = navActions({ ...account, paid });
  return (
    <>
      {show.signIn && (
        <button type="button" className="nav-account" onClick={() => openPaywall('sign_in')}>Sign in</button>
      )}
      {show.openApp && <a href={appHref('/dashboard')} className="nav-cta nav-open-app">Open app</a>}
      {show.plans && <a href="/pricing" className={show.openApp ? 'nav-account' : 'nav-cta'}>See plans</a>}
    </>
  );
}
