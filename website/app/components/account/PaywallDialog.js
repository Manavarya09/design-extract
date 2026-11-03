'use client';

// One dialog for both walls: sign in (before the free run) and subscribe
// (after it). Opened from anywhere with openPaywall('sign_in' | 'subscribe').

import { useEffect, useRef, useState } from 'react';
import { PAYWALL_EVENT, startCheckout } from '../../../lib/api.js';
import { signIn } from '../../../lib/supabase-browser.js';
import { PLAN } from '../../../lib/plan.js';
import useAccount from './useAccount';

export default function PaywallDialog() {
  const ref = useRef(null);
  const [mode, setMode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const { enabled, user } = useAccount();

  useEffect(() => {
    const onOpen = (e) => {
      setError(null);
      setMode(e.detail?.code === 'subscribe' ? 'subscribe' : 'sign_in');
      ref.current?.showModal();
    };
    window.addEventListener(PAYWALL_EVENT, onOpen);
    return () => window.removeEventListener(PAYWALL_EVENT, onOpen);
  }, []);

  if (!enabled) return null;
  // A signed-in user who hits the sign-in wall has an expired session; show sign-in anyway.
  const wall = mode === 'subscribe' && user ? 'subscribe' : 'sign_in';

  const subscribe = async () => {
    setBusy(true);
    setError(await startCheckout());
    setBusy(false);
  };

  return (
    <dialog ref={ref} className="paywall" onClose={() => setMode(null)} aria-labelledby="paywall-title">
      <button type="button" className="paywall-close" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
      {wall === 'sign_in' ? (
        <>
          <h2 id="paywall-title">Sign in to run it here</h2>
          <p>Your first live run on the website is free. After that it's {PLAN.price} a {PLAN.period}.</p>
          <div className="paywall-actions">
            <button type="button" className="paywall-btn" onClick={() => signIn('github')}>Continue with GitHub</button>
            <button type="button" className="paywall-btn paywall-btn-quiet" onClick={() => signIn('google')}>Continue with Google</button>
          </div>
        </>
      ) : (
        <>
          <h2 id="paywall-title">You've used your free run</h2>
          <p>{PLAN.name} is {PLAN.price} a {PLAN.period}.</p>
          <ul className="paywall-perks">
            {PLAN.perks.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <div className="paywall-actions">
            <button type="button" className="paywall-btn" onClick={subscribe} disabled={busy}>
              {busy ? 'Opening checkout…' : `Subscribe for ${PLAN.price}/${PLAN.period}`}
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
