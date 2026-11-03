'use client';

// Read-only share links: CreateShare makes one for a snapshot, a diff or a
// project; ShareLinksList shows the user's links with copy and revoke.

import { useCallback, useEffect, useState } from 'react';
import { vaultFetch } from '../../projects/vault-ui';
import { EXPIRIES, shareUrl } from '../../../lib/dashboard/share.js';
import { timeAgo } from '../../../lib/dashboard/summary.js';
import useCopy from './useCopy';

const origin = () => (typeof window === 'undefined' ? '' : window.location.origin);

export function CreateShare({ kind, a, b, project, onCreated, tone }) {
  const [expires, setExpires] = useState('7d');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [made, setMade] = useState(null);
  const [copied, copy] = useCopy();

  const create = async () => {
    setBusy(true); setError(null);
    const res = await vaultFetch('/api/vault/shares', { method: 'POST', body: JSON.stringify({ kind, a, b, project, expires }) });
    setBusy(false);
    if (!res.ok) { setError(res.body?.error || 'Could not make a link.'); return; }
    setMade(res.body.share);
    onCreated?.(res.body.share);
  };

  const url = made ? shareUrl(origin(), made.token) : '';
  const id = `share-exp-${kind}`;
  return (
    <div className="db-share-box">
      {!made ? (
        <div className="vt-picker" style={{ alignItems: 'end' }}>
          <label className="vt-field" htmlFor={id}>Link expires
            <select id={id} className="vt-select" value={expires} onChange={(e) => setExpires(e.target.value)}>
              {EXPIRIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </label>
          <button type="button" className={`vt-btn ${tone === 'quiet' ? 'vt-btn-quiet' : 'vt-btn-navy'}`} onClick={create} disabled={busy}>
            {busy ? 'Making the link…' : 'Create read-only link'}
          </button>
        </div>
      ) : (
        <>
          <div className="db-share-url">
            <input readOnly value={url} aria-label="Share link" onFocus={(e) => e.target.select()} />
            <button type="button" className="vt-btn vt-btn-navy" onClick={() => copy(url)}>{copied ? 'Copied' : 'Copy link'}</button>
          </div>
          <p className="vt-note" style={{ margin: 0, color: 'inherit', opacity: .8 }} role="status">
            Anyone with this link can see the design, nothing else. {made.expires_at ? `It stops working ${new Date(made.expires_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}.` : 'It never expires.'} Revoke it from your dashboard at any time.
          </p>
        </>
      )}
      {error && <p className="vt-error" role="alert">{error}</p>}
    </div>
  );
}

const KIND_LABEL = { snapshot: 'Snapshot', compare: 'Comparison', project: 'Project' };

function stateChip(s) {
  if (s.state === 'live') return <span className="db-chip db-chip-live">{s.expires_at ? `Until ${new Date(s.expires_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Live'}</span>;
  return <span className="db-chip db-chip-dead">{s.state === 'revoked' ? 'Revoked' : 'Expired'}</span>;
}

export function ShareLinksList({ limit = 20, refreshKey = 0 }) {
  const [state, setState] = useState({ status: 'loading', shares: [], error: null });
  const [copied, copy] = useCopy();
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    const res = await vaultFetch('/api/vault/shares');
    setState(res.ok
      ? { status: 'ready', shares: res.body.shares || [], error: null }
      : { status: 'error', shares: [], error: res.body?.error || 'Could not load your links.' });
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

  const revoke = async (token) => {
    setBusy(token);
    const res = await vaultFetch(`/api/vault/shares/${encodeURIComponent(token)}`, { method: 'DELETE' });
    setBusy(null);
    if (res.ok) load(); else setState((s) => ({ ...s, error: res.body?.error || 'Could not revoke that link.' }));
  };

  if (state.status === 'loading') return <p className="vt-note" role="status">Loading…</p>;
  const shown = state.shares.slice(0, limit);
  return (
    <>
      {state.error && <p className="vt-error" role="alert">{state.error}</p>}
      {!shown.length ? (
        <p className="db-empty">No share links yet. Open a snapshot in the Token Explorer or a comparison and create one.</p>
      ) : (
        <ul className="db-list">
          {shown.map((s) => (
            <li key={s.token}>
              <div className="db-row">
                <div className="db-row-main">
                  <b>{s.title || KIND_LABEL[s.kind]}</b>
                  <span>{KIND_LABEL[s.kind]} &middot; made {timeAgo(s.created_at)}</span>
                </div>
                <div className="db-row-acts">
                  {stateChip(s)}
                  {s.state === 'live' && (
                    <>
                      <button type="button" className="vt-link db-link-btn" onClick={() => copy(shareUrl(origin(), s.token), s.token)}>
                        {copied === s.token ? 'Copied' : 'Copy'}
                      </button>
                      <button type="button" className="vt-link db-link-btn" disabled={busy === s.token} onClick={() => revoke(s.token)}>
                        {busy === s.token ? 'Revoking…' : 'Revoke'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
