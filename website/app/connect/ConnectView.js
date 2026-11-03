'use client';

import { useEffect, useState } from 'react';
import useAccount from '../components/account/useAccount';
import { SkeletonPage } from '../components/ui/Skeleton';
import ProjectAgentPanel from '../components/context/ProjectAgentPanel';
import { openPaywall } from '../../lib/api.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The project id is read in the browser so the page stays a static export.
export default function ConnectView() {
  const { enabled, loading, user } = useAccount();
  const [projectId, setProjectId] = useState(undefined);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('project') || '';
    setProjectId(UUID.test(id) ? id : null);
  }, []);

  if (projectId === undefined || loading) return <SkeletonPage label="Loading" lines={3} />;
  if (!enabled) return <p className="acct-lede">Accounts are coming soon.</p>;
  if (!user) {
    return (
      <>
        <p className="acct-lede">Sign in to connect an agent to one of your saved projects.</p>
        <button type="button" className="paywall-btn" onClick={() => openPaywall('sign_in')}>Sign in</button>
      </>
    );
  }
  if (!projectId) {
    return <p className="acct-lede">Open this from a project: it needs a project id in the address, like <code>/connect?project=…</code>.</p>;
  }
  return <ProjectAgentPanel projectId={projectId} />;
}
