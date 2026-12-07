'use client';

// The footer's "Get started": the getting-started guide for visitors, the
// library once signed in.
import useAccount from '../account/useAccount';

export default function FooterCta() {
  const { user } = useAccount();
  return (
    <a href={user ? '/library' : '/docs/getting-started'} className="btn-pill">
      {user ? 'Open the library' : 'Get started'}
      <span className="btn-pill-arrow" aria-hidden>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14 14 4M6 4h8v8" /></svg>
      </span>
    </a>
  );
}
