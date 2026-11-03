'use client';

// Make, list and remove the keys the Chrome extension signs in with. A key is
// shown once, right after it is made; only its hash is stored.

import { useCallback, useEffect, useState } from 'react';
import useAccount from '../components/account/useAccount';
import CodeBlock from '../components/context/CodeBlock';
import { LIVE_API, openPaywall } from '../../lib/api.js';
import { vaultFetch } from '../projects/vault-ui';
import { SkeletonPage, SkeletonRows } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import '../components/context/context.css';
import './extension.css';

function when(iso) {
  if (!iso) return 'never used';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400e3);
  if (days <= 0) return 'used today';
  return `used ${days} day${days === 1 ? '' : 's'} ago`;
}

export default function ExtensionKeys() {
  const { enabled, loading, user } = useAccount();
  const [keys, setKeys] = useState(null);
  const [fresh, setFresh] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    const res = await vaultFetch('/api/extension/keys');
    if (res.ok) { setKeys(res.body.keys); setError(null); } else setError(res.body?.error || 'Could not load your keys.');
  }, []);

  useEffect(() => { if (user) load(); }, [user, load]);

  const make = async () => {
    setBusy(true); setError(null);
    const res = await vaultFetch('/api/extension/keys', { method: 'POST', body: JSON.stringify({ label: 'Chrome' }) });
    setBusy(false);
    if (!res.ok) { setError(res.body?.error || 'Could not make a key.'); return; }
    setFresh(res.body);
    load();
  };

  const remove = async (id) => {
    setError(null);
    const res = await vaultFetch('/api/extension/keys/revoke', { method: 'POST', body: JSON.stringify({ id }) });
    if (!res.ok) { setError(res.body?.error || 'Could not remove that key.'); return; }
    if (fresh?.id === id) setFresh(null);
    load();
  };

  if (!LIVE_API) return <p className="vt-note">Keys are made on designlang.app.</p>;
  if (loading) return <SkeletonPage label="Loading" lines={2} />;
  if (!enabled) return <p className="vt-note">Accounts are coming soon.</p>;
  if (!user) {
    return (
      <div className="ext-keybox">
        <p className="vt-note">Sign in to make a key for the extension.</p>
        <button type="button" className="vt-btn vt-btn-navy" onClick={() => openPaywall('sign_in')}>Sign in</button>
      </div>
    );
  }

  return (
    <div className="ext-keybox">
      {fresh && (
        <div className="ext-fresh" role="status">
          <p><strong>Copy this key now.</strong> It is only shown once. Paste it into the extension popup.</p>
          <CodeBlock text={fresh.token} label="Copy key" />
        </div>
      )}
      <div className="ext-keyrow">
        <button type="button" className="vt-btn" onClick={make} disabled={busy}>{busy ? 'Making…' : 'Make a key'}</button>
        <span className="vt-meta">Up to 5 keys. They only save sites to your projects.</span>
      </div>
      {error && <p className="vt-error" role="alert">{error}</p>}
      {keys === null && !error && <SkeletonRows rows={2} />}
      {keys && keys.length === 0 && (
        <EmptyState compact level={3} tone="grey" title="No keys yet">Make a key, paste it into the extension popup, and sites you save from Chrome land in your projects.</EmptyState>
      )}
      {keys && keys.length > 0 && (
        <ul className="ext-keys" aria-label="Your extension keys">
          {keys.map((k) => (
            <li key={k.id}>
              <div>
                <b>{k.label}</b> <code>{k.key_prefix}…</code>
                <span className="vt-meta"> · {when(k.last_used_at)}</span>
              </div>
              <button type="button" className="vt-link" onClick={() => remove(k.id)} aria-label={`Remove key ${k.key_prefix}`}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
