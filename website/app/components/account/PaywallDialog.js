'use client';

// One dialog for the walls: sign in, subscribe (the free runs are used up) and
// out of credits (Pro, this month). Opened from anywhere with
// openPaywall('sign_in' | 'subscribe' | 'quota').

import { useEffect, useRef, useState } from 'react';
import { PAYWALL_EVENT, startCheckout } from '../../../lib/api.js';
import { signIn } from '../../../lib/supabase-browser.js';
import { PLAN, INTERVALS, FREE_RUNS, nextResetAt } from '../../../lib/plan.js';
import useAccount from './useAccount';
import IntervalToggle from './IntervalToggle';

export default function PaywallDialog() {
  const ref = useRef(null);
  const [mode, setMode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [interval, setInterval] = useState('month');
  const [error, setError] = useState(null);
  const { enabled, user } = useAccount();

  useEffect(() => {
    const onOpen = (e) => {
      setError(null);
      const code = e.detail?.code;
      setMode(code === 'subscribe' || code === 'quota' ? code : 'sign_in');
      ref.current?.showModal();
    };
    window.addEventListener(PAYWALL_EVENT, onOpen);
    return () => window.removeEventListener(PAYWALL_EVENT, onOpen);
  }, []);

  if (!enabled) return null;
  // A signed-in user who hits the sign-in wall has an expired session; show sign-in anyway.
  const wall = (mode === 'subscribe' || mode === 'quota') && user ? mode : 'sign_in';
  const chosen = INTERVALS[interval];

  const subscribe = async () => {
    setBusy(true);
    setError(await startCheckout(interval));
    setBusy(false);
  };

  return (
    <dialog ref={ref} className="paywall" onClose={() => setMode(null)} aria-labelledby="paywall-title">
      <button type="button" className="paywall-close" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
      {wall === 'sign_in' ? (
        <>
          <h2 id="paywall-title">Sign in to run it here</h2>
          <p>You get {FREE_RUNS} free runs on the website. After that, {PLAN.name} is {PLAN.price} a {PLAN.period} or {PLAN.yearlyPrice} a year, with {PLAN.credits} credits a month.</p>
          <div className="paywall-actions">
            <button type="button" className="paywall-btn" onClick={() => signIn('github')}>Continue with GitHub</button>
            <button type="button" className="paywall-btn paywall-btn-quiet" onClick={() => signIn('google')}>Continue with Google</button>
          </div>
        </>
      ) : wall === 'quota' ? (
        <>
          <h2 id="paywall-title">You've used this month's credits</h2>
          <p>
            Your {PLAN.credits} credits reset on {nextResetAt().toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })}.
            Until then you can run it free with the CLI.
          </p>
        </>
      ) : (
        <>
          <h2 id="paywall-title">You've used your {FREE_RUNS} free runs</h2>
          <p>{PLAN.name} is {PLAN.price} a {PLAN.period} or {PLAN.yearlyPrice} a year.</p>
          <ul className="paywall-perks">
            {PLAN.perks.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <IntervalToggle value={interval} onChange={setInterval} />
          <div className="paywall-actions">
            <button type="button" className="paywall-btn" onClick={subscribe} disabled={busy}>
              {busy ? 'Opening checkout…' : `Subscribe for ${chosen.price}/${chosen.period}`}
            </button>
          </div>
          {error && <p className="paywall-error" role="alert">{error}</p>}
        </>
      )}
      <p className="paywall-cli">
        The CLI stays free: <code>npx designlang &lt;site&gt;</code>
      </p>
    </dialog>
  );
}
