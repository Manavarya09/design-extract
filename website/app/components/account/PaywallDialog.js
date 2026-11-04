'use client';

// The one dialog for every wall: sign in, subscribe, out of credits, a Pro-only
// option, a full team (seats) and a full plan (projects). Opened from anywhere
// with openPaywall(reason, feature); the words come from lib/paywall.js, so a
// Pro-gated feature only needs its entry in FEATURES.

import { useEffect, useRef, useState } from 'react';
import { PAYWALL_EVENT, startCheckout } from '../../../lib/api.js';
import { INTERVALS, nextResetAt } from '../../../lib/plan.js';
import { FEATURES, REASONS, paywallCopy } from '../../../lib/paywall.js';
import useAccount from './useAccount';
import IntervalToggle from './IntervalToggle';
import ProviderButton from './ProviderButton';
import '../ui/ui.css';

const LINKS = { plans: '/pricing', usage: '/account/usage' };

export default function PaywallDialog() {
  const ref = useRef(null);
  const [wall, setWall] = useState(null); // { reason, feature }
  const [busy, setBusy] = useState(false);
  const [interval, setInterval] = useState('month');
  const [error, setError] = useState(null);
  const { enabled, user } = useAccount();

  useEffect(() => {
    const onOpen = (e) => {
      setError(null);
      const reason = REASONS.includes(e.detail?.code) ? e.detail.code : 'sign_in';
      const feature = FEATURES[e.detail?.feature] ? e.detail.feature : 'run';
      setWall({ reason, feature });
      // A second request while it is open just updates what it says.
      if (!ref.current?.open) ref.current?.showModal();
    };
    window.addEventListener(PAYWALL_EVENT, onOpen);
    return () => window.removeEventListener(PAYWALL_EVENT, onOpen);
  }, []);

  if (!enabled) return null;
  // A signed-in user who hits the sign-in wall has an expired session; show sign-in anyway.
  const copy = paywallCopy({
    reason: wall?.reason || 'sign_in',
    feature: wall?.feature,
    signedIn: !!user,
    resetOn: nextResetAt().toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
  });
  const chosen = INTERVALS[interval];
  const close = () => ref.current?.close();

  const run = async (id) => {
    if (id === 'close') close();
    else if (id === 'subscribe') {
      setBusy(true);
      setError(await startCheckout(interval));
      setBusy(false);
    }
  };

  return (
    <dialog ref={ref} className="paywall" onClose={() => setWall(null)} aria-labelledby="paywall-title" aria-describedby="paywall-body">
      <button type="button" className="paywall-close" aria-label="Close" onClick={close}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
      <h2 id="paywall-title">{copy.title}</h2>
      <p id="paywall-body">{copy.body}</p>
      {copy.gets.length > 0 && (
        <>
          <p className="paywall-gets-label" id="paywall-gets">What you get</p>
          <ul className="paywall-perks" aria-labelledby="paywall-gets">
            {copy.gets.map((p) => <li key={p}>{p}</li>)}
          </ul>
        </>
      )}
      {copy.actions.some((a) => a.id === 'subscribe') && <IntervalToggle value={interval} onChange={setInterval} />}
      <div className="paywall-actions">
        {copy.actions.map((a) => {
          if (a.id === 'sign_in_google') return <ProviderButton key={a.id} provider="google" />;
          if (a.id === 'sign_in_github') return <ProviderButton key={a.id} provider="github" />;
          const cls = `paywall-btn${a.kind === 'quiet' ? ' paywall-btn-quiet' : ''}`;
          if (LINKS[a.id]) return <a key={a.id} className={cls} href={LINKS[a.id]}>{a.label}</a>;
          const label = a.id === 'subscribe' ? (busy ? 'Opening checkout…' : `Subscribe for ${chosen.price}/${chosen.period}`) : a.label;
          return <button key={a.id} type="button" className={cls} onClick={() => run(a.id)} disabled={busy && a.id === 'subscribe'}>{label}</button>;
        })}
      </div>
      {error && <p className="paywall-error" role="alert">{error}</p>}
      {copy.cli && <p className="paywall-cli">{copy.cli.replace('npx designlang <site>', '')}<code>npx designlang &lt;site&gt;</code></p>}
    </dialog>
  );
}
