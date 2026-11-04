'use client';

// The public site's only dialog: sign in for three more free browser reads.
import { useEffect, useRef } from 'react';
import { PAYWALL_EVENT } from '../../../lib/api.js';
import ProviderButton from '../account/ProviderButton';
import Art from '../Art';

export default function SignInDialog() {
  const ref = useRef(null);
  useEffect(() => {
    const open = () => { if (!ref.current?.open) ref.current?.showModal(); };
    window.addEventListener(PAYWALL_EVENT, open);
    return () => window.removeEventListener(PAYWALL_EVENT, open);
  }, []);
  return (
    <dialog ref={ref} className="paywall" aria-labelledby="signin-title" aria-describedby="signin-body">
      <button type="button" className="paywall-close" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
      <Art name="signin" className="signin-art" sizes="400px" alt="" />
      <h2 id="signin-title">Sign in for 3 more free reads</h2>
      <p id="signin-body">Your first browser read is free for everyone. Sign in and you get three more. Nothing to pay.</p>
      <div className="paywall-actions">
        <ProviderButton provider="google" />
        <ProviderButton provider="github" />
      </div>
      <p className="paywall-cli">Every site is free in your terminal too: <code>npx designlang &lt;site&gt;</code></p>
    </dialog>
  );
}
