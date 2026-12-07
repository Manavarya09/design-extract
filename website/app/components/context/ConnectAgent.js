'use client';

// "Connect your agent": create and revoke tokens for a project's Brand Context
// Server, and show the setup command for Claude Code, Cursor and the CLI.
// A new token is shown once, in this component's state only.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiFetch, API_BASE, paywallFrom } from '../../../lib/api.js';
import { supabase } from '../../../lib/supabase-browser.js';
import { setupSnippets } from '../../../lib/context/setup.js';
import CodeBlock from './CodeBlock';
import './context.css';

const ago = (iso) => {
  if (!iso) return 'never used';
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return 'used just now';
  if (s < 5400) return `used ${Math.round(s / 60)} min ago`;
  if (s < 129600) return `used ${Math.round(s / 3600)} h ago`;
  return `used ${Math.round(s / 86400)} d ago`;
};

const age = (iso) => {
  if (!iso) return null;
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? '1 day old' : `${d} days old`;
};

export default function ConnectAgent({ projectId }) {
  const [state, setState] = useState({ loading: true, error: null, keys: [], usage: null, latest: null });
  const [snapshots, setSnapshots] = useState([]);
  const [label, setLabel] = useState('My agent');
  const [snapshot, setSnapshot] = useState('latest');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fresh, setFresh] = useState(null); // { token, label } shown once
  const [tab, setTab] = useState('Claude Code');
  const [base, setBase] = useState(API_BASE);

  useEffect(() => { if (!API_BASE) setBase(window.location.origin); }, []);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/context/keys?project=${encodeURIComponent(projectId)}`);
      if (await paywallFrom(res)) { setState((s) => ({ ...s, loading: false })); return; }
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not load tokens.');
      setState({ loading: false, error: null, keys: body.keys, usage: body.usage, latest: body.latest });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    sb.from('snapshots').select('id, label, created_at').eq('project_id', projectId)
      .order('created_at', { ascending: false }).limit(30)
      .then(({ data }) => setSnapshots(data || []));
  }, [projectId]);

  const usage = state.usage;
  const canFollow = usage?.follow_latest;
  useEffect(() => { if (usage && !canFollow && snapshot === 'latest' && snapshots[0]) setSnapshot(snapshots[0].id); }, [usage, canFollow, snapshot, snapshots]);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch('/api/context/keys', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ project: projectId, label, snapshot: snapshot === 'latest' ? null : snapshot }),
      });
      if (await paywallFrom(res)) return;
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not create the token.');
      setFresh({ token: body.token, label: body.label });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (id) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch('/api/context/keys/revoke', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Could not revoke the token.');
      setFresh(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const snippets = useMemo(() => setupSnippets(base, fresh?.token), [base, fresh]);
  const active = state.keys.filter((k) => !k.revoked_at);
  const atLimit = usage && active.length >= usage.max_keys;

  return (
    <div className="ctx-grid">
      <section className="ctx-card ctx-lime ctx-wide" aria-labelledby="ctx-connect">
        <span className="ctx-eyebrow">Brand Context Server</span>
        <h2 id="ctx-connect">Connect your agent</h2>
        <p>Claude Code and Cursor read this project&apos;s tokens, DESIGN.md and rules, and can check their own code against them. Reads cost no credits.</p>

        {fresh && (
          <div className="ctx-secret" role="status">
            <span><strong>Copy your token now.</strong> It is shown once and stored only as a hash.</span>
          </div>
        )}

        <div className="ctx-tabs" role="tablist" aria-label="Client">
          {Object.keys(snippets).map((name) => (
            <button key={name} type="button" role="tab" className="ctx-tab" aria-selected={tab === name} onClick={() => setTab(name)}>{name}</button>
          ))}
        </div>
        <p>{snippets[tab].hint}</p>
        <CodeBlock text={snippets[tab].text} />
        {!fresh && <p>Create a token below to fill in the command.</p>}
      </section>

      <section className="ctx-card ctx-tint ctx-side" aria-labelledby="ctx-serving">
        <span className="ctx-eyebrow">Serving</span>
        <h2 id="ctx-serving">{state.latest ? (state.latest.label || 'Latest snapshot') : 'No snapshot yet'}</h2>
        {state.latest && <span className="ctx-pill">{age(state.latest.created_at)}</span>}
        {usage && (
          <>
            <p className="ctx-stat">{usage.used.toLocaleString()}<span className="ctx-key-meta"> / {usage.limit.toLocaleString()}</span></p>
            <p>calls this month. Resets on the 1st (UTC).</p>
          </>
        )}
        {!state.loading && !state.latest && <p>Save a snapshot to this project first. Tokens serve snapshots.</p>}
      </section>

      <section className="ctx-card ctx-full" aria-labelledby="ctx-tokens">
        <h2 id="ctx-tokens">Tokens</h2>
        <form className="ctx-form" onSubmit={create}>
          <input className="ctx-input ctx-grow" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} aria-label="Token name" placeholder="Token name" required />
          <select className="ctx-select" value={snapshot} onChange={(e) => setSnapshot(e.target.value)} aria-label="Snapshot to serve">
            {canFollow && <option value="latest">Follow the latest snapshot</option>}
            {snapshots.map((s) => (
              <option key={s.id} value={s.id}>Pinned: {s.label || new Date(s.created_at).toLocaleDateString()}</option>
            ))}
          </select>
          <button type="submit" className="paywall-btn" disabled={busy || atLimit || (!canFollow && snapshot === 'latest')}>
            {busy ? 'Working…' : 'Create token'}
          </button>
        </form>
        {!canFollow && usage && <p className="ctx-key-meta">Free plans serve one pinned snapshot. Pro can follow the latest.</p>}
        {atLimit && <p className="ctx-key-meta">This project is at its limit of {usage.max_keys} token{usage.max_keys === 1 ? '' : 's'}. Revoke one to create another.</p>}
        {(error || state.error) && <p className="ctx-error" role="alert">{error || state.error}</p>}

        {state.loading ? <p>Loading…</p> : state.keys.length === 0 ? <p>No tokens yet.</p> : (
          <ul className="ctx-keys">
            {state.keys.map((k) => (
              <li key={k.id} className={k.revoked_at ? 'ctx-revoked' : undefined}>
                <div>
                  <div className="ctx-key-name">{k.label} <span className="ctx-key-meta">{k.key_prefix}…</span></div>
                  <div className="ctx-key-meta">{k.revoked_at ? 'revoked' : ago(k.last_used_at)} · {k.follow_latest ? 'follows latest' : 'pinned'}</div>
                </div>
                <span className={`ctx-pill ${k.revoked_at ? 'ctx-pill-quiet' : 'ctx-pill-purple'}`}>{k.revoked_at ? 'Revoked' : 'Active'}</span>
                {k.revoked_at ? <span /> : (
                  <button type="button" className="ctx-revoke" disabled={busy} onClick={() => revoke(k.id)}>Revoke</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
