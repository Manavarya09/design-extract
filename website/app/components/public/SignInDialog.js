'use client';

// The public site's only dialog: sign in. What it says depends on why it was
// opened (openPaywall in lib/api.js): to use the hosted tools, or to copy a
// library prompt, which comes back to the same page after sign-in.
import { useEffect, useRef, useState } from 'react';
import { PAYWALL_EVENT, SIGN_IN_REASONS } from '../../../lib/api.js';
import ProviderButton, { GoogleIdentityButton } from '../account/ProviderButton';

function copyFor(reason) {
  if (reason === 'prompt') {
    return {
      title: 'Sign in to copy the prompt',
      body: 'Prompts and downloads from the library are free with a Google account. Sign in and you come straight back to this page.',
    };
  }
  return {
    title: 'Sign in to keep going',
    body: 'The hosted tools are free with a Google account, with a daily limit. Nothing to pay.',
  };
}

export default function SignInDialog() {
  const ref = useRef(null);
  const [wall, setWall] = useState({ reason: 'sign_in', plan: null });
  // Google's sign-in script is loaded only while the dialog is open.
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const open = (e) => {
      const reason = SIGN_IN_REASONS.includes(e.detail?.code) ? e.detail.code : 'sign_in';
      setWall({ reason, plan: typeof e.detail?.plan === 'string' ? e.detail.plan : null });
      if (!ref.current?.open) ref.current?.showModal();
      setError('');
      setIsOpen(true);
    };
    window.addEventListener(PAYWALL_EVENT, open);
    return () => window.removeEventListener(PAYWALL_EVENT, open);
  }, []);
  const copy = copyFor(wall.reason);
  const stay = wall.reason !== 'sign_in';
  return (
    <dialog ref={ref} className="paywall signin" aria-labelledby="signin-title" aria-describedby="signin-body" onClose={() => setIsOpen(false)} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="signin-top">
        <span>Free account</span>
        <button type="button" className="signin-x" aria-label="Close" onClick={() => ref.current?.close()}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></button>
      </div>
      <h2 id="signin-title">{copy.title}</h2>
      <p id="signin-body">{copy.body}</p>
      <div className="paywall-actions">
        <GoogleIdentityButton stay={stay} active={isOpen} onSignedIn={() => ref.current?.close()} onError={setError} />
        <ProviderButton provider="github" stay={stay} />
        {error ? <p className="paywall-error" role="alert">{error}</p> : null}
      </div>
      {wall.reason === 'sign_in' ? <p className="paywall-cli">Every site is free in your terminal too: <code>npx designlang &lt;site&gt;</code></p> : <p className="paywall-cli">Signing in opens Google or GitHub and brings you back.</p>}
    </dialog>
  );
}
