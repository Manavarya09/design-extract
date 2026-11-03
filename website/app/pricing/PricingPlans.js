'use client';

// The pricing cards: four plans and an Enterprise strip, with one monthly/yearly switch. Free and Enterprise
// need no account; Pro is bought for yourself; Team and Agency are bought for
// a team workspace you own (you pick which, or make one first).

import { useState } from 'react';
import useAccount from '../components/account/useAccount';
import useWorkspaces from '../components/workspace/useWorkspaces';
import IntervalToggle from '../components/account/IntervalToggle';
import { openPaywall, startCheckout } from '../../lib/api.js';
import { ENTERPRISE, FREE_RUNS, PLANS, enterpriseMailto, jobLines } from '../../lib/plan.js';
import { JOBS } from '../../lib/marketing/jobs.js';
import { appHref } from '../../lib/app-routes.js';
import { pricingAction } from '../../lib/app-nav.js';
import { JobGlyph } from '../components/onboarding/JobGlyph';
import '../components/onboarding/onboarding.css';
import './pricing.css';

function Amount({ plan, interval }) {
  const yearly = interval === 'year';
  return (
    <p className="price-amount">
      {yearly ? plan.yearlyPrice : plan.price}
      <span>{plan.key === 'free' ? 'forever' : `per ${yearly ? 'year' : 'month'}`}</span>
    </p>
  );
}

function Perks({ items, label }) {
  return <ul aria-label={label}>{items.map((p) => <li key={p}>{p}</li>)}</ul>;
}

// The lead of a paid card: the three jobs and this plan's allowance of each.
function Jobs({ planKey }) {
  return (
    <ul className="price-jobs" aria-label="The three jobs on this plan">
      {jobLines(planKey).map((l) => (
        <li key={l.job}>
          <JobGlyph job={l.job} />
          <span><a href={JOBS[l.job].href}>{JOBS[l.job].title}</a>{l.label}</span>
        </li>
      ))}
    </ul>
  );
}

function ProAction({ interval }) {
  const { enabled, loading, user, paid, credits } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  if (!enabled) return <p className="acct-note">Accounts are coming soon.</p>;
  if (loading) return null;
  // Any paid plan already covers what Pro does.
  if (paid || pricingAction({ user, plan: credits?.plan, card: 'pro' }) === 'open_app' || (user && credits?.plan && credits.plan !== 'free')) {
    return <a className="paywall-btn" href={appHref('/dashboard')}>Open the app</a>;
  }
  const go = async () => {
    if (!user) { openPaywall('sign_in'); return; }
    setBusy(true);
    setError(await startCheckout(interval));
    setBusy(false);
  };
  return (
    <>
      <button type="button" className="paywall-btn" onClick={go} disabled={busy}>
        {busy ? 'Opening checkout…' : user ? 'Subscribe to Pro' : 'Sign in to subscribe'}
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
  if (!enabled) return <p className="acct-note">Accounts are coming soon.</p>;
  if (loading) return null;
  if (!user) {
    return <button type="button" className="paywall-btn" onClick={() => openPaywall('sign_in')}>Sign in to start {plan.name}</button>;
  }
  if (status === 'loading' || status === 'idle') return null;

  const owned = workspaces.filter((w) => w.kind === 'team' && w.role === 'owner');
  // Already on this plan in a workspace you belong to: go and use it.
  const onIt = workspaces.find((w) => pricingAction({ user, plan: w.plan, card: planKey }) === 'open_app');
  if (onIt && !owned.some((w) => w.plan === 'free')) {
    return <a className="paywall-btn" href={appHref('/dashboard')}>Open the app</a>;
  }
  if (!owned.length) {
    return <a className="paywall-btn" href="/workspace?new=1">Create a team workspace</a>;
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
      <a className="price-alt" href="/workspace?new=1">Or create another workspace</a>
      {error && <p className="paywall-error" role="alert">{error}</p>}
    </>
  );
}

export default function PricingPlans() {
  const [interval, setInterval] = useState('month');
  return (
    <>
      <div className="price-toggle"><IntervalToggle value={interval} onChange={setInterval} /></div>
      <div className="price-grid price-grid-5">
        <section className="price-card" aria-labelledby="plan-free">
          <div className="price-card-head"><h2 id="plan-free">Free</h2><span className="price-tag">The CLI</span></div>
          <Amount plan={PLANS.free} interval={interval} />
          <p className="price-blurb">Read any site on your own machine. The three jobs need a paid plan.</p>
          <Perks items={PLANS.free.perks} label="What Free includes" />
          <code className="price-cmd">npx designlang stripe.com</code>
        </section>

        <section className="price-card price-card-pro" aria-labelledby="plan-pro">
          <div className="price-card-head"><h2 id="plan-pro">Pro</h2><span className="price-tag">Just you</span></div>
          <Amount plan={PLANS.pro} interval={interval} />
          <p className="price-blurb">All three jobs for one person and one product.</p>
          <Jobs planKey="pro" />
          <Perks items={PLANS.pro.perks} label="Also on Pro" />
          <ProAction interval={interval} />
        </section>

        <section className="price-card price-card-team" aria-labelledby="plan-team">
          <div className="price-card-head"><h2 id="plan-team">Team</h2><span className="price-tag">5 seats</span></div>
          <Amount plan={PLANS.team} interval={interval} />
          <p className="price-blurb">All three jobs for a product team on one brand.</p>
          <Jobs planKey="team" />
          <Perks items={PLANS.team.perks} label="Also on Team" />
          <TeamAction planKey="team" interval={interval} />
        </section>

        <section className="price-card price-card-agency" aria-labelledby="plan-agency">
          <div className="price-card-head"><h2 id="plan-agency">Agency</h2><span className="price-tag">15 seats</span></div>
          <Amount plan={PLANS.agency} interval={interval} />
          <p className="price-blurb">All three jobs for studios running many clients.</p>
          <Jobs planKey="agency" />
          <Perks items={PLANS.agency.perks} label="Also on Agency" />
          <TeamAction planKey="agency" interval={interval} />
        </section>

        <section className="price-card price-card-ent" aria-labelledby="plan-ent">
          <div className="price-card-head"><h2 id="plan-ent">{ENTERPRISE.name}</h2><span className="price-tag">Custom</span></div>
          <p className="price-amount price-amount-text">Talk to us</p>
          <p className="price-blurb">When Agency is not enough.</p>
          <Perks items={ENTERPRISE.perks} label="What Enterprise includes" />
          <a className="paywall-btn paywall-btn-quiet" href={enterpriseMailto()}>Email us</a>
        </section>
      </div>
    </>
  );
}
