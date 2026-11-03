'use client';

// /account/usage: the credits ring, a daily chart (inline SVG), what used the
// credits (by feature and by source), invoices through the Dodo portal, the
// plan's limits with upgrade links, and the optional email switches.

import { useEffect, useState } from 'react';
import { ErrorNote, vaultFetch, useVaultData } from '../../projects/vault-ui';
import { SkeletonGrid } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { openBillingPortal, openPaywall } from '../../../lib/api.js';
import { PLAN, PLANS } from '../../../lib/plan.js';
import { barGeometry, ringDash } from '../../../lib/usage.js';
import useAppSummary from '../../components/app/useAppSummary';
import '../../dashboard/dashboard.css';
import './usage.css';

const fmtDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function Ring({ ring }) {
  const r = 52;
  const [filled, rest] = ringDash(ring.pct, r);
  const tone = ring.level === 'ok' ? 'var(--lime)' : 'var(--purple)';
  const word = ring.monthly ? 'credits' : 'free runs';
  return (
    <div className="us-ring" role="img" aria-label={`${ring.used} of ${ring.limit} ${word} used, ${ring.left} left`}>
      <svg viewBox="0 0 128 128" width="168" height="168" aria-hidden="true">
        <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="12" />
        <circle cx="64" cy="64" r={r} fill="none" stroke={tone} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${filled} ${rest}`} transform="rotate(-90 64 64)" />
      </svg>
      <div className="us-ring-text"><strong>{ring.left}</strong><span>{word} left</span></div>
    </div>
  );
}

function CreditsCard({ ring, plan }) {
  const word = ring.monthly ? 'credits' : 'free runs';
  return (
    <section className="vt-card vt-tone-navy us-credits" aria-labelledby="us-cr">
      <h2 id="us-cr">{ring.monthly ? 'Credits this month' : 'Free runs'}</h2>
      <Ring ring={ring} />
      <p className="us-credits-line">
        {ring.used} of {ring.limit} {word} used
        {ring.resetsAt ? `, resets ${fmtDay(ring.resetsAt.slice(0, 10))}` : ''}.
      </p>
      {ring.level !== 'ok' && (
        <p className="us-notice" role="status">
          {ring.level === 'out'
            ? (ring.monthly ? 'You are out of credits until they reset. The CLI is free to run any time.' : `Your free runs are used. ${PLAN.name} gives ${PLAN.credits} credits a month.`)
            : 'You have used most of this month’s credits.'}
        </p>
      )}
      {plan === 'free' && <a className="vt-btn vt-btn-sm us-cta" href="/pricing">Get {PLAN.credits} credits a month</a>}
    </section>
  );
}

function DailyChart({ usage }) {
  const W = 600;
  const H = 160;
  const g = barGeometry(usage.series, { width: W, height: H });
  const first = usage.series[0]?.date;
  const last = usage.series.at(-1)?.date;
  const mid = usage.series[Math.floor(usage.series.length / 2)]?.date;
  const summary = `Credits used per day over the last ${usage.series.length} days. ${usage.total} in total${usage.busiest.date ? `, most on ${fmtDay(usage.busiest.date)} (${usage.busiest.units})` : ''}.`;
  return (
    <section className="vt-card us-chart" aria-labelledby="us-ch">
      <div className="vt-card-head"><h2 id="us-ch">Daily usage</h2><p>Last {usage.series.length} days (UTC)</p></div>
      {usage.empty ? (
        <EmptyState compact level={3} tone="grey" title="No usage in the last 30 days" action={{ label: 'Read a site', href: '/' }}>
          Each website run, monitor check and deep read shows up here as a bar.
        </EmptyState>
      ) : (
        <>
          <svg className="us-svg" viewBox={`-30 -8 ${W + 38} ${H + 40}`} role="img" aria-label={summary} preserveAspectRatio="xMidYMid meet">
            {g.ticks.map((t) => {
              const y = H - (t / g.max) * H;
              return (
                <g key={t}>
                  <line x1="0" x2={W} y1={y} y2={y} stroke="var(--hairline-2)" strokeDasharray={t === 0 ? undefined : '3 4'} />
                  <text x="-6" y={y + 4} textAnchor="end" className="us-tick">{t}</text>
                </g>
              );
            })}
            {g.bars.map((b) => (
              <rect key={b.date} x={b.x} y={b.y} width={b.w} height={b.h} rx="2.5"
                fill={b.date === usage.busiest.date ? 'var(--navy)' : 'var(--purple-btn)'}>
                <title>{`${fmtDay(b.date)}: ${b.units} ${b.units === 1 ? 'credit' : 'credits'}`}</title>
              </rect>
            ))}
            <text x="0" y={H + 22} className="us-tick">{first && fmtDay(first)}</text>
            <text x={W / 2} y={H + 22} textAnchor="middle" className="us-tick">{mid && fmtDay(mid)}</text>
            <text x={W} y={H + 22} textAnchor="end" className="us-tick">{last && fmtDay(last)}</text>
          </svg>
          <table className="ui-sr">
            <caption>Credits used per day</caption>
            <thead><tr><th>Day</th><th>Credits</th></tr></thead>
            <tbody>{usage.series.filter((d) => d.units).map((d) => <tr key={d.date}><td>{fmtDay(d.date)}</td><td>{d.units}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </section>
  );
}

function Breakdown({ id, title, rows, total }) {
  return (
    <section className="vt-card" aria-labelledby={id}>
      <div className="vt-card-head"><h2 id={id}>{title}</h2><p>Last 30 days</p></div>
      {rows.length === 0 ? (
        <p className="us-muted">Nothing yet.</p>
      ) : (
        <ul className="us-bars">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="us-bars-top"><span>{r.label}</span><b>{r.units} {r.units === 1 ? 'credit' : 'credits'}</b></div>
              <div className="us-bar" aria-hidden="true"><span style={{ width: `${Math.max(3, Math.round((r.units / (total || 1)) * 100))}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BillingCard({ billing, plan }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const paid = plan !== 'free';
  const go = async () => { setBusy(true); setError(await openBillingPortal()); setBusy(false); };
  let line = 'Free plan.';
  if (billing.status === 'on_hold') line = 'Your last payment failed. Update your card to keep Pro.';
  else if (paid && billing.status === 'cancelled' && billing.periodEnd) line = `${PLAN.name}, cancelled. Access ends ${fmtDate(billing.periodEnd)}.`;
  else if (paid) line = `${PLAN.name}, ${billing.interval === 'year' ? `${PLAN.yearlyPrice} a year` : `${PLAN.price} a month`}${billing.periodEnd ? `. Renews ${fmtDate(billing.periodEnd)}` : ''}.`;
  return (
    <section className="vt-card vt-tone-purple" aria-labelledby="us-bi">
      <h2 id="us-bi" style={{ color: 'var(--navy)' }}>Plan and invoices</h2>
      <p className="us-bill-line">{line}</p>
      {billing.hasPortal ? (
        <>
          <p className="us-bill-sub">Invoices, your card and cancelling are in the billing portal.</p>
          <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={go} disabled={busy}>{busy ? 'Opening…' : 'Open invoices and billing'}</button>
        </>
      ) : (
        <p className="us-bill-sub">Invoices appear here after your first payment.</p>
      )}
      {error && <p className="vt-error" role="alert">{error}</p>}
    </section>
  );
}

function LimitsCard({ limits, plan }) {
  const pro = PLANS.pro;
  const proHas = { credits: `${pro.credits} a month`, projects: pro.projects, monitors: pro.monitors };
  return (
    <section className="vt-card" aria-labelledby="us-li">
      <div className="vt-card-head"><h2 id="us-li">Plan limits</h2><p>{PLANS[plan]?.name || plan} plan</p></div>
      <ul className="us-limits">
        {limits.map((l) => {
          const pct = l.used !== null && l.limit ? Math.min(100, Math.round((l.used / l.limit) * 100)) : 0;
          const upgrade = plan === 'free' && proHas[l.key] !== undefined && (l.locked || l.full || l.key === 'credits');
          return (
            <li key={l.key}>
              <div className="us-limit-top">
                <span>{l.label}</span>
                <b>{l.used === null ? `${l.limit}${l.unit ? ` ${l.unit}` : ''}` : l.locked ? 'Not on this plan' : `${l.used} of ${l.limit}`}</b>
              </div>
              {l.used !== null && !l.locked && (
                <div className="us-bar us-bar-thin" role="progressbar" aria-valuemin={0} aria-valuemax={l.limit} aria-valuenow={l.used} aria-label={`${l.label}: ${l.used} of ${l.limit}`}>
                  <span style={{ width: `${Math.max(pct, 2)}%` }} className={l.full ? 'is-full' : ''} />
                </div>
              )}
              {upgrade && <a className="vt-link" href="/pricing">Pro has {proHas[l.key]}. Upgrade</a>}
              {!upgrade && l.full && plan !== 'free' && <a className="vt-link" href="/pricing">Need more? See Team and Agency</a>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Re-themes, PR checks and competitors: monthly allowances, not credits.
function JobAllowances() {
  const { data } = useAppSummary();
  const jobs = (data?.allowances || []).filter((m) => m.key !== 'credits');
  if (!jobs.length) return null;
  return (
    <section className="vt-card" aria-labelledby="us-jobs">
      <div className="vt-card-head"><h2 id="us-jobs">The three jobs this month</h2><p>Allowances, not paid in credits</p></div>
      <ul className="us-bars">
        {jobs.map((m) => (
          <li key={m.key}>
            <div className="us-bars-top">
              <span><a href={m.href}>{m.label}</a></span>
              <b>{m.included ? `${m.used.toLocaleString('en-US')} of ${m.limit.toLocaleString('en-US')}` : 'Not on your plan'}</b>
            </div>
            <div className="us-bar" aria-hidden="true"><span style={{ width: `${m.pct}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EmailCard() {
  const [prefs, setPrefs] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    vaultFetch('/api/account/email-prefs').then((r) => { if (r.ok) setPrefs(r.body); });
  }, []);
  const toggle = async (key, value) => {
    setError(null);
    setPrefs((p) => ({ ...p, prefs: { ...p.prefs, [key]: value } }));
    const r = await vaultFetch('/api/account/email-prefs', { method: 'POST', body: JSON.stringify({ [key]: value }) });
    if (r.ok) setPrefs(r.body); else { setError(r.body?.error || 'Could not save that.'); setPrefs((p) => ({ ...p, prefs: { ...p.prefs, [key]: !value } })); }
  };
  if (!prefs) return null;
  return (
    <section className="vt-card vt-tone-grey" aria-labelledby="us-em">
      <h2 id="us-em">Usage emails</h2>
      <p className="us-muted">Billing and account emails always arrive. These two are optional.</p>
      <ul className="us-toggles">
        {Object.entries(prefs.labels).map(([key, label]) => (
          <li key={key}>
            <label>
              <input type="checkbox" checked={prefs.prefs[key] !== false} onChange={(e) => toggle(key, e.target.checked)} />
              <span>{label}</span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p className="vt-error" role="alert">{error}</p>}
    </section>
  );
}

export default function UsageView() {
  const { gate, status, data, error, code, refetch } = useVaultData('/api/account/usage/detail');
  return (
    <>
      <div className="vt-head">
        <div>
          <h1 className="vt-title"><strong>Usage</strong></h1>
          <p className="vt-sub">Credits, what used them, invoices and what your plan includes.</p>
        </div>
      </div>

      {gate === 'loading' && <SkeletonGrid count={3} lines={4} label="Loading your usage" />}
      {gate === 'disabled' && <EmptyState title="Usage is coming soon" tone="grey">Accounts are not switched on for this build.</EmptyState>}
      {gate === 'signed-out' && (
        <EmptyState title="Sign in to see your usage" tone="purple" action={{ label: 'Sign in', onClick: () => openPaywall('sign_in') }}>
          Your credits, daily usage and invoices are tied to your account.
        </EmptyState>
      )}
      {!gate && (status === 'loading' || status === 'idle') && <SkeletonGrid count={3} lines={4} label="Loading your usage" />}
      {!gate && status === 'error' && (
        <>
          <ErrorNote error={error} code={code} />
          <p><button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={refetch}>Try again</button></p>
        </>
      )}
      {!gate && status === 'ready' && (
        <div className="db-bento">
          <div className="db-span-4"><CreditsCard ring={data.usage.ring} plan={data.plan} /></div>
          <div className="db-span-8"><DailyChart usage={data.usage} /></div>
          <div className="db-span-12"><JobAllowances /></div>
          <div className="db-span-6"><Breakdown id="us-ft" title="By feature" rows={data.usage.byTool} total={data.usage.total} /></div>
          <div className="db-span-6"><Breakdown id="us-sr" title="By source" rows={data.usage.bySource} total={data.usage.total} /></div>
          <div className="db-span-5"><BillingCard billing={data.billing} plan={data.plan} /></div>
          <div className="db-span-7"><LimitsCard limits={data.limits} plan={data.plan} /></div>
          <div className="db-span-12"><EmailCard /></div>
        </div>
      )}
    </>
  );
}
