'use client';

// Nav slot: "Sign in" when signed out, a link to /account when signed in.
// Renders nothing on a build without Supabase.

import useAccount from './useAccount';
import { openPaywall } from '../../../lib/api.js';

export default function AccountMenu() {
  const { enabled, loading, user, paid } = useAccount();
  if (!enabled || loading) return null;

  if (!user) {
    return (
      <button type="button" className="nav-account" onClick={() => openPaywall('sign_in')}>
        Sign in
      </button>
    );
  }
  const initial = (user.email || '?').slice(0, 1).toUpperCase();
  return (
    <>
    <a href="/dashboard" className="nav-account nav-dashboard">Dashboard</a>
    <a href="/account" className="nav-account" aria-label="Your account">
      <span className="nav-account-avatar" aria-hidden>{initial}</span>
      <span>{paid ? 'Pro' : 'Account'}</span>
    </a>
    </>
  );
}
