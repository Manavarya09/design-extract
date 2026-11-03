'use client';

import { useState } from 'react';
import { Gate, ErrorNote, PlanWall, Field, PageHead, vaultFetch, useVaultData, when } from '../../agency/agency-ui';

export default function ApiKeysView() {
  const { gate, status, data, error, code, refetch } = useVaultData('/api/agency/keys');
  const [label, setLabel] = useState('');
  const [state, setState] = useState({ busy: false, error: null, key: null });

  const make = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, key: null });
    const res = await vaultFetch('/api/agency/keys', { method: 'POST', body: JSON.stringify({ label }) });
    setState({ busy: false, error: res.ok ? null : res.body, key: res.ok ? res.body.key : null });
    if (res.ok) { setLabel(''); refetch(); }
  };
  const revoke = async (id) => {
    if (!window.confirm('Revoke this key? Anything using it stops working.')) return;
    await vaultFetch(`/api/agency/keys/${id}`, { method: 'DELETE' });
    refetch();
  };

  return (
    <>
      <PageHead title="API" strong="keys" sub="Read pages and fetch your snapshots from your own tools." />
      <Gate gate={gate} what="your API keys" />
      {!gate && status === 'error' && <PlanWall error={error} code={code} />}
      {!gate && status === 'ready' && (
        <div className="ag-stack">
          <form className="ag-card" onSubmit={make} aria-busy={state.busy}>
            <h2>New key</h2>
            <p className="vt-note">Your plan allows {data.rate_per_min} requests a minute per key. <a className="vt-link" href="/docs/api">Read the docs</a>.</p>
            <Field id="k-label" label="Name" hint="So you can tell keys apart, like “CI” or “Reporting script”.">
              <input id="k-label" className="vt-input" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} required />
            </Field>
            <div className="ag-actions"><button type="submit" className="vt-btn vt-btn-navy" disabled={state.busy}>Make a key</button></div>
            {state.key && (
              <>
                <p className="vt-note">Copy it now. This is the only time it is shown.</p>
                <div className="ag-secret">{state.key}</div>
              </>
            )}
            {state.error && <ErrorNote error={state.error.error} code={state.error.code} />}
          </form>
          <div className="ag-card">
            <h2>Your keys</h2>
            {data.keys.length === 0 && <p className="vt-note">No keys yet.</p>}
            {data.keys.map((k) => (
              <div className="ag-row" key={k.id}>
                <div>
                  <strong>{k.label} <code>{k.key_prefix}…</code>{k.revoked_at ? ' (revoked)' : ''}</strong>
                  <span className="vt-meta">Made {when(k.created_at)}{k.last_used_at ? ` · last used ${when(k.last_used_at)}` : ' · never used'}</span>
                </div>
                {!k.revoked_at && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => revoke(k.id)}>Revoke</button>}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
