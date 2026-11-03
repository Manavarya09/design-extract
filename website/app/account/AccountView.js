'use client';

import { useEffect, useState } from 'react';
import useAccount from '../components/account/useAccount';
import { supabase, signOut } from '../../lib/supabase-browser.js';
import { openBillingPortal, openPaywall, startCheckout } from '../../lib/api.js';
import { PLAN, INTERVALS, FREE_RUNS, creditLine } from '../../lib/plan.js';
import IntervalToggle from '../components/account/IntervalToggle';
import { SkeletonPage, SkeletonRows } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';

// Where to run a site again: /watch takes ?u=, the others ?url=.
const RERUN = { extract: (h) => `/watch?u=${h}`, motion: (h) => `/motion?url=${h}`, studio: (h) => `/studio?url=${h}` };

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function planLine(profile, paid) {
  const price = profile?.billing_interval === 'year' ? `${PLAN.yearlyPrice} a year` : `${PLAN.price} a ${PLAN.period}`;
  if (paid && profile.subscription_status === 'cancelled') {
    return `${PLAN.name}, cancelled. Access ends ${formatDate(profile.current_period_end)}.`;
  }
  if (paid) {
    return profile.current_period_end
      ? `${PLAN.name}, ${price}. Renews ${formatDate(profile.current_period_end)}.`
      : `${PLAN.name}, ${price}.`;
  }
  if (profile?.subscription_status === 'on_hold') return 'Your payment failed. Update your card to keep Pro.';
  return `Free. ${FREE_RUNS} free runs on the website, then ${PLAN.name}.`;
}

export default function AccountView() {
  const { enabled, loading, user, profile, credits, paid, refresh } = useAccount();
  const [interval, setInterval] = useState('month');
  const [runs, setRuns] = useState(null);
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
  if (loading) return <SkeletonPage label="Loading your account" lines={5} />;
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
            <>
              <IntervalToggle value={interval} onChange={setInterval} />
              <button type="button" className="paywall-btn" disabled={busy} onClick={() => act(() => startCheckout(interval))}>
                Subscribe for {INTERVALS[interval].price}/{INTERVALS[interval].period}
              </button>
            </>
          )}
        </div>
        {credits && (
          <div className="acct-row">
            <div>
              <p className="acct-label">{credits.monthly ? 'Credits' : 'Free runs'}</p>
              <p>{creditLine(credits)}</p>
            </div>
            <a className="paywall-btn paywall-btn-quiet" href="/account/usage">See usage and invoices</a>
          </div>
        )}
        {error && <p className="paywall-error" role="alert">{error}</p>}
      </section>

      <h2 className="acct-subtitle">Your runs</h2>
      {runs === null ? (
        <SkeletonRows rows={3} />
      ) : runs.length === 0 ? (
        <EmptyState tone="purple" title="No runs yet" action={{ label: 'Read a site', href: '/' }} secondary={{ label: 'Try a motion read', href: '/motion' }}>
          Every site you run on designlang.app is listed here, with a link to run it again.
        </EmptyState>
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
