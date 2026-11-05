'use client';

// The pricing cards: Free, Pro (with the founding offer), Team, Agency and
// Labs, with one monthly/yearly switch. Free and Labs need no account; Pro is
// bought for yourself; Team and Agency are bought for a team workspace you own
// (you pick which, or make one first).

import { useState } from 'react';
import useAccount from '../components/account/useAccount';
import useWorkspaces from '../components/workspace/useWorkspaces';
import IntervalToggle from '../components/account/IntervalToggle';
import { openPaywall, startCheckout } from '../../lib/api.js';
import { FOUNDING, LABS, PLANS } from '../../lib/plan.js';
import { appHref } from '../../lib/app-routes.js';
import { pricingAction } from '../../lib/app-nav.js';
import '../components/onboarding/onboarding.css';
import './pricing.css';

function Amount({ plan, interval }) {
  const yearly = interval === 'year';
  return (
    <p className="price-amount">
      {plan.from ? <small>from </small> : null}{yearly ? plan.yearlyPrice : plan.price}
      <span>{plan.key === 'free' ? 'forever' : `per ${yearly ? 'year' : 'month'}, plus tax`}</span>
    </p>
  );
}

function Perks({ items, label }) {
  return <ul aria-label={label}>{items.map((p) => <li key={p}>{p}</li>)}</ul>;
}

function ProAction({ interval, founding = false }) {
  const { enabled, loading, user, paid, credits } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (loading) return null;
  if (!enabled) return <p className="acct-note">Accounts are coming soon.</p>;
  // Any paid plan already covers what Pro does.
  if (paid || pricingAction({ user, plan: credits?.plan, card: 'pro' }) === 'open_app' || (user && credits?.plan && credits.plan !== 'free')) {
    return <a className="paywall-btn" href={appHref('/dashboard')}>Open the app</a>;
  }
  const go = async () => {
    if (!user) { openPaywall(founding ? 'claim' : 'subscribe', { plan: 'Pro' }); return; }
    setBusy(true);
    setError(await startCheckout(founding ? 'year' : interval, founding ? { founding: true } : {}));
    setBusy(false);
  };
  return (
    <>
      <button type="button" className={`paywall-btn${founding ? ' paywall-btn-navy' : ''}`} onClick={go} disabled={busy}>
        {busy ? 'Opening checkout…' : founding ? (user ? `Claim Pro at ${FOUNDING.price} a year` : 'Sign in to claim it') : user ? 'Subscribe to Pro' : 'Sign in to subscribe'}
      </button>
      {error && <p className="paywall-error" role="alert">{error}</p>}
    </>
  );
}

function TeamAction({ planKey, interval }) {
  const { enabled, loading, user } = useAccount();
  const { workspaces, status } = useWorkspaces();
  const [choice, setChoice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const plan = PLANS[planKey];
  if (loading) return null;
  if (!enabled) return <p className="acct-note">Accounts are coming soon.</p>;
  if (!user) {
    return <button type="button" className="paywall-btn" onClick={() => openPaywall('subscribe', { plan: plan.name })}>Sign in to start {plan.name}</button>;
  }
  if (status === 'loading' || status === 'idle') return null;

  const owned = workspaces.filter((w) => w.kind === 'team' && w.role === 'owner');
  // Already on this plan in a workspace you belong to: go and use it.
  const onIt = workspaces.find((w) => pricingAction({ user, plan: w.plan, card: planKey }) === 'open_app');
  if (onIt && !owned.some((w) => w.plan === 'free')) {
    return <a className="paywall-btn" href={appHref('/dashboard')}>Open the app</a>;
  }
  if (!owned.length) {
    return <a className="paywall-btn" href={appHref('/workspace?new=1')}>Create a team workspace</a>;
  }
  const open = owned.filter((w) => w.plan === 'free');
  const selected = choice || open[0]?.id || '';
  const go = async () => {
    setBusy(true);
    setError(await startCheckout(interval, { plan: planKey, workspaceId: selected }));
    setBusy(false);
  };
  const selectId = `price-ws-${planKey}`;
  return (
    <>
      <label className="price-field" htmlFor={selectId}>For workspace</label>
      <select id={selectId} className="vt-select" value={selected} onChange={(e) => setChoice(e.target.value)}>
        {owned.map((w) => (
          <option key={w.id} value={w.id} disabled={w.plan !== 'free'}>{w.name}{w.plan !== 'free' ? ` (already on ${PLANS[w.plan]?.name || w.plan})` : ''}</option>
        ))}
      </select>
      <button type="button" className="paywall-btn" onClick={go} disabled={busy || !selected}>
        {busy ? 'Opening checkout…' : `Choose ${plan.name}`}
      </button>
      <a className="price-alt" href={appHref('/workspace?new=1')}>Or create another workspace</a>
      {error && <p className="paywall-error" role="alert">{error}</p>}
    </>
  );
}

export default function PricingPlans() {
  const [interval, setInterval] = useState('month');
  return (
    <>
      <section className="price-founding" aria-labelledby="founding-h">
        <div>
          <h2 id="founding-h">Founding offer: Pro for {FOUNDING.price} a year</h2>
          <p>For the first {FOUNDING.limit} people who back designlang at launch. The price stays as long as your subscription does.</p>
        </div>
        <div className="price-founding-act"><ProAction interval="year" founding /></div>
      </section>
      <div className="price-toggle"><IntervalToggle value={interval} onChange={setInterval} /></div>
      <div className="price-grid price-grid-5">
        <section className="price-card" aria-labelledby="plan-free">
          <div className="price-card-head"><h2 id="plan-free">Free</h2><span className="price-tag">Open source</span></div>
          <Amount plan={PLANS.free} interval={interval} />
          <p className="price-blurb">Measure any site and check your own UI on your machine, as much as you like.</p>
          <Perks items={PLANS.free.perks} label="What Free includes" />
          <code className="price-cmd">npx designlang slop yoursite.com</code>
        </section>

        <section className="price-card price-card-pro" aria-labelledby="plan-pro">
          <div className="price-card-head"><h2 id="plan-pro">Pro</h2><span className="price-tag">Just you</span></div>
          <Amount plan={PLANS.pro} interval={interval} />
          <p className="price-blurb">Your editor checks every screen against your brand and fixes what drifts.</p>
          <Perks items={PLANS.pro.perks} label="What Pro includes" />
          <ProAction interval={interval} />
        </section>

        <section className="price-card price-card-team" aria-labelledby="plan-team">
          <div className="price-card-head"><h2 id="plan-team">Team</h2><span className="price-tag">5 seats</span></div>
          <Amount plan={PLANS.team} interval={interval} />
          <p className="price-blurb">One confirmed brand for the whole product team, on every repo.</p>
          <Perks items={PLANS.team.perks} label="What Team includes" />
          <TeamAction planKey="team" interval={interval} />
        </section>

        <section className="price-card price-card-agency" aria-labelledby="plan-agency">
          <div className="price-card-head"><h2 id="plan-agency">Agency</h2><span className="price-tag">Per client</span></div>
          <Amount plan={PLANS.agency} interval={interval} />
          <p className="price-blurb">Prove to every client that the work stayed on their brand.</p>
          <Perks items={PLANS.agency.perks} label="What Agency includes" />
          <TeamAction planKey="agency" interval={interval} />
        </section>

        <section className="price-card price-card-ent" aria-labelledby="plan-labs">
          <div className="price-card-head"><h2 id="plan-labs">{LABS.name}</h2><span className="price-tag">AI labs and app builders</span></div>
          <p className="price-amount price-amount-text">Talk to us</p>
          <p className="price-blurb">Private design evaluations on the leaderboard engine.</p>
          <Perks items={LABS.perks} label="What Labs includes" />
          <a className="paywall-btn paywall-btn-quiet" href={`mailto:${LABS.email}?subject=${encodeURIComponent('designlang Labs')}`}>Email us</a>
        </section>
      </div>
    </>
  );
}
