'use client';

// The page an invite email links to: /workspace/join?token=...
// It says what you are being invited to, asks you to sign in, then accepts.
// The signed-in email has to be the address the invite was sent to.

import { useEffect, useState } from 'react';
import useAccount from '../../components/account/useAccount';
import { forgetWorkspaces } from '../../components/workspace/useWorkspaces';
import { apiFetch, openPaywall } from '../../../lib/api.js';
import { signOut } from '../../../lib/supabase-browser.js';
import { ROLE_BLURB, ROLE_LABEL } from '../../../lib/workspace/permissions.js';
import '../../projects/projects.css';
import '../workspace.css';

const KEY = 'designlang:workspace';

export default function JoinView() {
  const { enabled, loading, user } = useAccount();
  const [token, setToken] = useState(undefined);
  const [invite, setInvite] = useState(null);
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setToken(new URLSearchParams(window.location.search).get('token') || ''); }, []);

  useEffect(() => {
    if (!token) return;
    apiFetch(`/api/invites?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (res.ok) setInvite(body); else setProblem(body?.error || 'This invite link is not valid.');
      })
      .catch(() => setProblem('Could not reach designlang. Check your connection and try again.'));
  }, [token]);

  const accept = async () => {
    setBusy(true);
    setProblem(null);
    const res = await apiFetch('/api/invites', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }),
    });
    const body = await res.json().catch(() => null);
    if (res.status === 401) { setBusy(false); openPaywall('sign_in'); return; }
    if (!res.ok) { setBusy(false); setProblem({ message: body?.error || 'Could not accept the invite.', code: body?.code }); return; }
    try { window.localStorage.setItem(KEY, body.workspace_id); } catch { /* the switcher falls back to personal */ }
    forgetWorkspaces();
    window.location.href = '/workspace';
  };

  const message = typeof problem === 'string' ? problem : problem?.message;

  if (!enabled && !loading) return <p className="vt-note">Workspaces are coming soon to this build.</p>;
  if (token === '') return <div className="vt-empty vt-tone-grey"><h2>No invite here</h2><p>Open the link from your invite email.</p></div>;

  return (
    <div className="vt-empty vt-tone-purple ws-join">
      {!invite && !message && <p role="status">Checking the invite…</p>}
      {invite && (
        <>
          <h2>Join {invite.workspace}</h2>
          <p>
            You are invited as <strong>{ROLE_LABEL[invite.role]?.toLowerCase()}</strong>. {ROLE_BLURB[invite.role]} The invite is for {invite.email}.
          </p>
          {!loading && !user && (
            <>
              <p>Sign in with that email address to accept.</p>
              <button type="button" className="vt-btn vt-btn-navy" onClick={() => openPaywall('sign_in')}>Sign in</button>
            </>
          )}
          {user && (
            <>
              <p className="vt-note" style={{ color: 'var(--navy)' }}>Signed in as {user.email}.</p>
              <button type="button" className="vt-btn vt-btn-navy" onClick={accept} disabled={busy}>{busy ? 'Joining…' : `Join ${invite.workspace}`}</button>
              {' '}
              {problem?.code === 'email_mismatch' && <button type="button" className="vt-btn vt-btn-quiet" onClick={() => signOut()}>Sign out</button>}
            </>
          )}
        </>
      )}
      {message && <p className="vt-error" role="alert">{message}</p>}
    </div>
  );
}
