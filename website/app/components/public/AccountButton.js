'use client';

// Header slot on the public site: "Sign in", or, once signed in, a Dashboard
// button into the app and the person's initial with a menu of app pages.
import { useEffect, useRef, useState } from 'react';
import useAccount from '../account/useAccount';
import { openPaywall } from '../../../lib/api.js';
import { signOut } from '../../../lib/supabase-browser.js';
import { appHref } from '../../../lib/app-routes.js';

const MENU = [
  ['/dashboard', 'Dashboard'],
  ['/read', 'Read a site'],
  ['/projects', 'Projects'],
  ['/brand', 'Your brand'],
  ['/account/usage', 'Usage & billing'],
  ['/account', 'Settings'],
];

export default function AccountButton() {
  const { enabled, loading, user, credits } = useAccount();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  if (!enabled || loading) return null;
  if (!user) {
    return <button type="button" className="nav-account" onClick={() => openPaywall('sign_in')}>Sign in</button>;
  }
  const name = user.user_metadata?.full_name || user.user_metadata?.name || user.email || '';
  const left = credits && typeof credits.credits_limit === 'number' ? Math.max(0, credits.credits_limit - (credits.credits_used || 0)) : null;
  return (
    <>
    <a className="nav-account pub-dash" href={appHref('/dashboard')}>Dashboard</a>
    <div className="pub-acct" ref={box}>
      <button type="button" className="pub-acct-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} aria-label="Account">
        <span aria-hidden="true">{(name.trim()[0] || '?').toUpperCase()}</span>
      </button>
      {open && (
        <div className="pub-acct-menu" role="menu">
          <p className="pub-acct-name">{name}</p>
          {left != null && <p className="pub-acct-left">{left} of {credits.credits_limit} credits left</p>}
          {MENU.map(([path, label]) => <a key={path} role="menuitem" href={appHref(path)}>{label}</a>)}
          <button type="button" role="menuitem" onClick={async () => { await signOut(); window.location.reload(); }}>Sign out</button>
        </div>
      )}
    </div>
    </>
  );
}
