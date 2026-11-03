'use client';

// Pieces shared by the Vault pages: the signed-in gate, the API call that
// understands the Vault's errors, and the small visual parts (swatches,
// severity chips, the change-score ring).

import { useCallback, useEffect, useState } from 'react';
import useAccount from '../components/account/useAccount';
import { SkeletonPage } from '../components/ui/Skeleton';
import { apiFetch, openPaywall } from '../../lib/api.js';
import { paywallFor } from '../../lib/paywall.js';
import { SEVERITY_LABEL, inkOn, isHex } from '../../lib/vault/view.js';
import './projects.css';

// { ok, status, body } and never throws. A 401 opens the sign-in dialog.
export async function vaultFetch(path, init = {}) {
  try {
    const res = await apiFetch(path, {
      ...init,
      headers: { ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers },
    });
    const body = await res.json().catch(() => null);
    if (res.status === 401) openPaywall('sign_in');
    else if (res.status === 402 && (init.method || 'GET') !== 'GET') {
      // The person just asked for this, so say what it needs. The inline error stays too.
      const hit = paywallFor({ status: 402, code: body?.code, path });
      if (hit) openPaywall(hit.reason, hit.feature);
    }
    return { ok: res.ok, status: res.status, body };
  } catch {
    return { ok: false, status: 0, body: { error: 'Could not reach designlang. Check your connection and try again.' } };
  }
}

// Fetch JSON for a page once the user is known; refetch() to reload.
export function useVaultData(path) {
  const { enabled, loading, user } = useAccount();
  const [state, setState] = useState({ status: 'idle', data: null, error: null, code: null });

  const load = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, status: 'loading' }));
    const res = await vaultFetch(path);
    setState(res.ok
      ? { status: 'ready', data: res.body, error: null, code: null }
      : { status: 'error', data: null, error: res.body?.error || 'Something went wrong.', code: res.body?.code || null });
  }, [path]);

  useEffect(() => {
    if (user && path) load();
  }, [user, path, load]);

  const gate = !enabled && !loading ? 'disabled' : loading ? 'loading' : !user ? 'signed-out' : null;
  return { gate, ...state, refetch: load };
}

export function Gate({ gate, what = 'your projects' }) {
  if (gate === 'loading') return <SkeletonPage label="Loading" lines={3} />;
  if (gate === 'disabled') return <p className="vt-note">Projects are coming soon to this build.</p>;
  if (gate !== 'signed-out') return null;
  return (
    <div className="vt-empty vt-tone-purple">
      <h2>Sign in to see {what}</h2>
      <p>Your Vault keeps every version of a site&apos;s design system, so you can see exactly what changed and when.</p>
      <button type="button" className="vt-btn vt-btn-navy" onClick={() => openPaywall('sign_in')}>Sign in</button>
    </div>
  );
}

export function ErrorNote({ error, code }) {
  if (!error) return null;
  return (
    <p className="vt-error" role="alert">
      {error}
      {code === 'project_limit' || code === 'subscribe' || code === 'quota' ? <> <a href="/pricing">See plans</a>.</> : null}
    </p>
  );
}

export function Swatch({ hex, size = 'md', label, role }) {
  const ok = isHex(hex);
  return (
    <span
      className={`vt-swatch vt-swatch-${size}`}
      style={ok ? { background: hex, color: inkOn(hex) } : undefined}
      title={ok ? `${hex}${role ? ` (${role})` : ''}` : 'none'}
    >
      {label ? <span className="vt-swatch-text">{label}</span> : null}
      {!ok ? <span className="vt-swatch-none" aria-hidden>–</span> : null}
    </span>
  );
}

export function SeverityChip({ severity }) {
  return <span className={`vt-chip vt-sev-${severity || 'none'}`}>{SEVERITY_LABEL[severity] || SEVERITY_LABEL.none}</span>;
}

// The 0 to 100 change score as a ring.
export function ScoreRing({ score, severity }) {
  const n = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  return (
    <div className={`vt-ring vt-ring-${severity || 'none'}`} style={{ '--pct': `${n * 3.6}deg` }} role="img" aria-label={`Change score ${n} out of 100`}>
      <div className="vt-ring-inner">
        <strong>{n}</strong>
        <span>of 100</span>
      </div>
    </div>
  );
}
