'use client';

// The public site's only dialog: sign in. What it says depends on why it was
// opened (openPaywall in lib/api.js): for three more free browser reads, or to
// subscribe to a plan or claim the founding offer. The last two come back to
// the same page after sign-in so the buyer carries on to checkout.
import { useEffect, useRef, useState } from 'react';
import { PAYWALL_EVENT, SIGN_IN_REASONS } from '../../../lib/api.js';
import { FOUNDING, FREE_RUNS } from '../../../lib/plan.js';
import ProviderButton from '../account/ProviderButton';
import Art from '../Art';

function copyFor(reason, plan) {
  if (reason === 'claim') {
    return {
      title: 'Sign in to claim the founding offer',
      body: `Pro for ${FOUNDING.price} a year, plus tax. Sign in and you come straight back here to check out.`,
    };
  }
  if (reason === 'subscribe') {
    return {
      title: `Sign in to subscribe${plan ? ` to ${plan}` : ''}`,
      body: 'Sign in and you come straight back here to check out.',
    };
  }
  return {
    title: `Sign in for ${FREE_RUNS} more free reads`,
    body: `Your first browser read is free for everyone. Sign in and you get ${FREE_RUNS} more. Nothing to pay.`,
  };
}

export default function SignInDialog() {
  const ref = useRef(null);
  const [wall, setWall] = useState({ reason: 'sign_in', plan: null });
  useEffect(() => {
    const open = (e) => {
      const reason = SIGN_IN_REASONS.includes(e.detail?.code) ? e.detail.code : 'sign_in';
      setWall({ reason, plan: typeof e.detail?.plan === 'string' ? e.detail.plan : null });
      if (!ref.current?.open) ref.current?.showModal();
    };
    window.addEventListener(PAYWALL_EVENT, open);
    return () => window.removeEventListener(PAYWALL_EVENT, open);
  }, []);
  const copy = copyFor(wall.reason, wall.plan);
  const stay = wall.reason !== 'sign_in';
  return (
    <dialog ref={ref} className="paywall" aria-labelledby="signin-title" aria-describedby="signin-body">
      <button type="button" className="paywall-close on-art" aria-label="Close" onClick={() => ref.current?.close()}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
      <Art name="signin" className="signin-art" sizes="400px" alt="" />
      <h2 id="signin-title">{copy.title}</h2>
      <p id="signin-body">{copy.body}</p>
      <div className="paywall-actions">
        <ProviderButton provider="google" stay={stay} />
        <ProviderButton provider="github" stay={stay} />
      </div>
      <p className="paywall-cli">Every site is free in your terminal too: <code>npx designlang &lt;site&gt;</code></p>
    </dialog>
  );
}
