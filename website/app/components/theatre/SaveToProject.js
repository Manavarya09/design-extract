'use client';

// "Save as a project" after a live read: keeps the read in the Vault without
// spending another credit (the server builds the snapshot from its cache).

import { useState } from 'react';
import { apiFetch, paywallFrom } from '../../../lib/api.js';
import useAccount from '../account/useAccount';
import { appHref } from '../../../lib/app-routes.js';

export default function SaveToProject({ url, hash }) {
  const { user, loading } = useAccount();
  const [state, setState] = useState({ status: 'idle' });
  if (loading || !user || !hash) return null;

  const save = async () => {
    setState({ status: 'saving' });
    let host = url;
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { /* keep url */ }
    const res = await apiFetch('/api/vault/snapshots', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ hash, project: { name: host, root_url: url } }),
    });
    if (!res.ok) {
      const gated = await paywallFrom(res);
      const body = gated || (await res.json().catch(() => null));
      setState({ status: 'error', error: body?.error || 'Could not save this read.' });
      return;
    }
    const body = await res.json();
    setState({ status: 'saved', project: body.project });
  };

  if (state.status === 'saved') {
    return (
      <a className="btn btn-sm share-primary" href={appHref(`/projects/view?id=${encodeURIComponent(state.project.id)}`)}>
        Saved. Open the project
      </a>
    );
  }
  return (
    <>
      <button type="button" className="btn btn-sm share-primary" onClick={save} disabled={state.status === 'saving'}>
        {state.status === 'saving' ? 'Saving…' : 'Save as a project'}
      </button>
      {state.status === 'error' && <span className="thtr-note" role="alert" style={{ margin: 0 }}>{state.error}</span>}
    </>
  );
}
