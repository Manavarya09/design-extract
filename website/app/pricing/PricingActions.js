'use client';

import { useState } from 'react';
import useAccount from '../components/account/useAccount';
import { openPaywall, startCheckout } from '../../lib/api.js';
import { PLAN, INTERVALS } from '../../lib/plan.js';
import IntervalToggle from '../components/account/IntervalToggle';

export default function PricingActions() {
  const { enabled, loading, user, paid } = useAccount();
  const [busy, setBusy] = useState(false);
  const [interval, setInterval] = useState('month');
  const [error, setError] = useState(null);

  if (!enabled) return <p className="acct-note">Accounts are coming soon.</p>;
  if (loading) return null;
  if (paid) return <a className="paywall-btn" href="/account">You're on {PLAN.name}. Manage it</a>;

  const go = async () => {
    if (!user) { openPaywall('sign_in'); return; }
    setBusy(true);
    setError(await startCheckout(interval));
    setBusy(false);
  };
  const chosen = INTERVALS[interval];
  return (
    <>
      <IntervalToggle value={interval} onChange={setInterval} />
      <button type="button" className="paywall-btn" onClick={go} disabled={busy}>
        {busy ? 'Opening checkout…' : user ? `Subscribe for ${chosen.price}/${chosen.period}` : 'Sign in to subscribe'}
      </button>
      {error && <p className="paywall-error" role="alert">{error}</p>}
    </>
  );
}
