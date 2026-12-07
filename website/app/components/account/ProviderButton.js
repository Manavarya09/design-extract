'use client';

// Sign-in buttons in each provider's own brand style: Google's white button
// with the four-colour G (per its sign-in branding guidelines) and GitHub's
// dark button with the Octocat mark.

import { useEffect, useRef, useState } from 'react';
import { signIn, supabase } from '../../../lib/supabase-browser.js';
import {
  GOOGLE_CLIENT_ID, afterSignIn, buttonTheme, buttonWidth, loadGoogleIdentity, makeNonce,
} from '../../../lib/google-identity.js';

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

const PROVIDERS = {
  google: { label: 'Continue with Google', Mark: GoogleMark },
  github: { label: 'Continue with GitHub', Mark: GitHubMark },
};

export default function ProviderButton({ provider, stay = false }) {
  const [going, setGoing] = useState(false);
  const { label, Mark } = PROVIDERS[provider];
  return (
    <button
      type="button"
      className={`oauth-btn oauth-btn-${provider}`}
      disabled={going}
      onClick={() => { setGoing(true); signIn(provider, { stay }).catch(() => setGoing(false)); }}
    >
      <Mark />
      <span>{going ? 'Opening sign-in…' : label}</span>
    </button>
  );
}

// Google's own sign-in button (Google Identity Services), for the sign-in
// dialog. It gives the page an ID token and Supabase makes the session from
// it, so Google's consent screen names this site. Google's script is loaded
// only while `active` (the dialog is open), with a new nonce each time.
//
// Without NEXT_PUBLIC_GOOGLE_CLIENT_ID, or when Google's script cannot load,
// or when a sign-in fails, this is the ordinary Google button above.
//   onSignedIn: called when the person is signed in and stays on this page.
//   onError: called with a plain sentence to show, or '' to clear it.
export function GoogleIdentityButton({ stay = false, active = false, onSignedIn, onError }) {
  const slot = useRef(null);
  const latest = useRef({});
  const [fallback, setFallback] = useState(!GOOGLE_CLIENT_ID);
  useEffect(() => { latest.current = { stay, onSignedIn, onError }; });

  useEffect(() => {
    if (!active || fallback) return undefined;
    const sb = supabase();
    if (!sb) { setFallback(true); return undefined; }
    let cancelled = false;
    (async () => {
      try {
        const [gis, nonce] = await Promise.all([loadGoogleIdentity(), makeNonce()]);
        if (cancelled || !slot.current) return;
        gis.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: nonce.hashed,
          use_fedcm_for_prompt: true,
          callback: async (response) => {
            if (cancelled) return;
            latest.current.onError?.('');
            let failed = !response?.credential;
            if (!failed) {
              try {
                const { error } = await sb.auth.signInWithIdToken({ provider: 'google', token: response.credential, nonce: nonce.raw });
                failed = Boolean(error);
              } catch { failed = true; }
            }
            if (cancelled) return;
            if (failed) {
              // The nonce is spent, so hand over to the redirect sign-in.
              latest.current.onError?.('Google sign-in did not finish. Try the button again, or use GitHub.');
              setFallback(true);
              return;
            }
            const next = afterSignIn(window.location.href, { stay: latest.current.stay });
            if (next.action === 'stay') latest.current.onSignedIn?.();
            else window.location.assign(next.url);
          },
        });
        slot.current.replaceChildren();
        gis.renderButton(slot.current, {
          type: 'standard',
          theme: buttonTheme(document.documentElement.dataset.site),
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: String(buttonWidth(slot.current.clientWidth)),
        });
      } catch {
        if (!cancelled) setFallback(true);
      }
    })();
    return () => { cancelled = true; };
  }, [active, fallback]);

  if (fallback) return <ProviderButton provider="google" stay={stay} />;
  return <div ref={slot} className="signin-google" />;
}
