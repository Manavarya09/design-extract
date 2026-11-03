'use client';

// The header's "See plans" button, hidden once the account already pays (Pro)
// or the workspace in use is on a paid plan (Team, Agency), so subscribers
// aren't asked to buy what they have.

import useAccount from './useAccount';
import useWorkspaces from '../workspace/useWorkspaces';

export default function NavCta() {
  const { paid, credits } = useAccount();
  const { current } = useWorkspaces();
  if (paid || credits?.monthly) return null;
  if (current?.plan && current.plan !== 'free') return null;
  return <a href="/pricing" className="nav-cta">See plans</a>;
}
