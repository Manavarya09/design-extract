'use client';

// The header's "See plans" button, hidden once the account already pays (Pro, or
// a Team or Agency workspace), so subscribers aren't asked to buy what they have.

import useAccount from './useAccount';

export default function NavCta() {
  const { paid, credits } = useAccount();
  if (paid || credits?.monthly) return null;
  return <a href="/pricing" className="nav-cta">See plans</a>;
}
