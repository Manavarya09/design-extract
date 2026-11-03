'use client';

import { useEffect, useState } from 'react';
import useAccount from '../components/account/useAccount';
import { supabase, signOut } from '../../lib/supabase-browser.js';
import { openBillingPortal, openPaywall, startCheckout } from '../../lib/api.js';
import { PLAN } from '../../lib/plan.js';

// Where to run a site again: /watch takes ?u=, the others ?url=.
const RERUN = { extract: (h) => `/watch?u=${h}`, motion: (h) => `/motion?url=${h}`, studio: (h) => `/studio?url=${h}` };

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function planLine(profile, paid) {
  if (paid && profile.subscription_status === 'cancelled') {
    return `${PLAN.name}, cancelled. Access ends ${formatDate(profile.current_period_end)}.`;
  }
  if (paid) {
    return profile.current_period_end
      ? `${PLAN.name}, ${PLAN.price} a ${PLAN.period}. Renews ${formatDate(profile.current_period_end)}.`
      : `${PLAN.name}, ${PLAN.price} a ${PLAN.period}.`;
  }
  if (profile?.subscription_status === 'on_hold') return 'Your payment failed. Update your card to keep Pro.';
  return profile?.free_runs_used ? 'Free. You have used your free run.' : 'Free. Your first live run is free.';
}

export default function AccountView() {
  const { enabled, loading, user, profile, paid, refresh } = useAccount();
  const [runs, setRuns] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [justPaid, setJustPaid] = useState(false);

  useEffect(() => {
    setJustPaid(new URLSearchParams(window.location.search).get('checkout') === 'done');
  }, []);

  // The webhook may land a few seconds after Dodo sends people back here.
  useEffect(() => {
    if (!justPaid || paid || !user) return undefined;
    const t = setInterval(refresh, 3000);
    const stop = setTimeout(() => clearInterval(t), 60000);
    return () => { clearInterval(t); clearTimeout(stop); };
  }, [justPaid, paid, user, refresh]);

  useEffect(() => {
    if (!user) return;
    supabase()
      .from('runs')
      .select('id, tool, url, billed_as, created_at')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => setRuns(data || []));
  }, [user, profile]);

  if (!enabled) return <p className="acct-lede">Accounts are coming soon.</p>;
  if (loading) return <p className="acct-lede">Loading…</p>;
  if (!user) {
    return (
      <>
        <p className="acct-lede">Sign in to see your plan and the sites you've run.</p>
        <button type="button" className="paywall-btn" onClick={() => openPaywall('sign_in')}>Sign in</button>
      </>
    );
  }

  const act = async (fn) => {
    setBusy(true);
    setError(await fn());
    setBusy(false);
  };

  return (
    <>
      {justPaid && !paid && <p className="acct-banner">Payment received. Your plan updates in a few seconds.</p>}
      {justPaid && paid && <p className="acct-banner">You're on {PLAN.name}. Thanks for supporting designlang.</p>}

      <section className="acct-card">
        <div className="acct-row">
          <div>
            <p className="acct-label">Signed in as</p>
            <p>{user.email}</p>
          </div>
          <button type="button" className="paywall-btn paywall-btn-quiet" onClick={() => signOut()}>Sign out</button>
        </div>
        <div className="acct-row">
          <div>
            <p className="acct-label">Plan</p>
            <p>{planLine(profile, paid)}</p>
          </div>
          {profile?.dodo_customer_id ? (
            <button type="button" className="paywall-btn paywall-btn-quiet" disabled={busy} onClick={() => act(openBillingPortal)}>
              Manage billing
            </button>
          ) : null}
          {!paid && (
            <button type="button" className="paywall-btn" disabled={busy} onClick={() => act(startCheckout)}>
              Subscribe for {PLAN.price}/{PLAN.period}
            </button>
          )}
        </div>
        {error && <p className="paywall-error" role="alert">{error}</p>}
      </section>

      <h2 className="acct-subtitle">Your runs</h2>
      {runs.length === 0 ? (
        <p className="acct-note">Nothing yet. Try <a href="/watch">an extraction</a> or <a href="/motion">a motion read</a>.</p>
      ) : (
        <ul className="acct-runs">
          {runs.map((r) => {
            const host = r.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
            return (
              <li key={r.id}>
                <a href={RERUN[r.tool](encodeURIComponent(host))}>{host}</a>
                <span className="acct-run-tool">{r.tool}</span>
                <span className="acct-run-date">{formatDate(r.created_at)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
