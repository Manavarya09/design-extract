'use client';

// Shared bits for the agency pages: the plan gate, a small form kit and a
// polling hook. Built on the Vault's helpers so errors and sign-in behave the same.

import { useEffect, useRef } from 'react';
import { Gate, ErrorNote, vaultFetch, useVaultData } from '../projects/vault-ui';
import '../projects/projects.css';
import './agency.css';

export { Gate, ErrorNote, vaultFetch, useVaultData };

// Shown instead of a page when the plan does not include it.
export function PlanWall({ error, code }) {
  if (code !== 'plan_required') return <ErrorNote error={error} code={code} />;
  return (
    <div className="vt-empty vt-tone-purple">
      <h2>Not on your plan yet</h2>
      <p>{error}</p>
      <a className="vt-btn vt-btn-navy" href="/pricing">See plans</a>
    </div>
  );
}

export function Field({ id, label, hint, children }) {
  return (
    <div className="ag-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? <p className="ag-hint">{hint}</p> : null}
    </div>
  );
}

export function PageHead({ title, strong, sub }) {
  return (
    <div className="vt-head">
      <div>
        <h1 className="vt-title">{title} <strong>{strong}</strong></h1>
        {sub ? <p className="vt-sub">{sub}</p> : null}
      </div>
    </div>
  );
}

// Calls `fn` every `ms` while `active`, never overlapping itself.
export function usePolling(fn, active, ms = 3000) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!active) return undefined;
    let stop = false, busy = false;
    const t = setInterval(async () => {
      if (busy || stop) return;
      busy = true;
      try { await ref.current(); } finally { busy = false; }
    }, ms);
    return () => { stop = true; clearInterval(t); };
  }, [active, ms]);
}

export const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');
