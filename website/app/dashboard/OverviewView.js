'use client';

// Home on app.designlang.app: what a paying designer checks every morning.
// This month's allowances, the latest re-theme pull requests, the Brand Guard
// score and checks, this week's competitor brief, recent projects with their
// colours, monitor alerts and the four things people start most. A short
// setup guide shows only until the three jobs are set up. Everything comes
// from /api/dashboard (useAppSummary); every empty panel offers one action.

import { useEffect, useRef, useState } from 'react';
import useAccount from '../components/account/useAccount';
import useOnboarding, { changeOnboarding } from '../components/onboarding/useOnboarding';
import useWorkspaces from '../components/workspace/useWorkspaces';
import useAppSummary, { forgetSummary } from '../components/app/useAppSummary';
import { usePlanState } from '../components/app/AppShell';
import Icon from '../components/app/Icon';
import { SkeletonGrid } from '../components/ui/Skeleton';
import { ErrorNote, vaultFetch } from '../projects/vault-ui';
import { openPaywall } from '../../lib/api.js';
import { hostOfUrl, timeAgo } from '../../lib/dashboard/summary.js';
import { welcomeContent, welcomeKey } from '../../lib/dashboard/welcome.js';
import { paletteOf } from '../../lib/vault/view.js';
import { siteHref } from '../../lib/app-routes.js';
import './overview.css';

const projectHref = (id) => `/projects/view?id=${encodeURIComponent(id)}`;
const PR_STATE = { open: 'Open', merged: 'Merged', closed: 'Closed', draft: 'Draft', running: 'Opening', failed: 'Failed' };

function normalizeUrl(v) {
  const t = v.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

function Panel({ id, title, meta, action, className = '', children }) {
  return (
    <section className={`ov-panel ${className}`} aria-labelledby={id}>
      <header className="ov-panel-head">
        <h2 id={id}>{title}</h2>
        {meta && <span className="ov-panel-meta">{meta}</span>}
        {action && <a className="ov-panel-link" href={action.href}>{action.label}</a>}
      </header>
      {children}
    </section>
  );
}

function Empty({ children, action }) {
  return (
    <div className="ov-empty">
      <p>{children}</p>
      {action.onClick
        ? <button type="button" className="ov-btn" onClick={action.onClick}>{action.label}</button>
        : <a className="ov-btn" href={action.href}>{action.label}</a>}
    </div>
  );
}

// ---- welcome after checkout ------------------------------------------------

function WelcomePanel() {
  const [w, setW] = useState(null);
  const { setCurrent } = useWorkspaces();
  useEffect(() => {
    const url = new URL(window.location.href);
    const plan = url.searchParams.get('welcome');
    const ws = url.searchParams.get('workspace');
    if (!plan) return;
    const content = welcomeContent(plan);
    let seen = false;
    try { seen = localStorage.getItem(welcomeKey(plan)) === '1'; localStorage.setItem(welcomeKey(plan), '1'); } catch { /* show it */ }
    if (content && !seen) setW(content);
    if (ws) setCurrent(ws);
    // The plan just changed: read the overview fresh, and drop the one-time params.
    forgetSummary();
    url.searchParams.delete('welcome');
    url.searchParams.delete('workspace');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [setCurrent]);
  if (!w) return null;
  return (
    <section className="ov-welcome" aria-labelledby="ov-welcome-h">
      <button type="button" className="ov-x" aria-label="Close the welcome" onClick={() => setW(null)}><Icon name="close" size={16} /></button>
      <div className="ov-welcome-copy">
        <h2 id="ov-welcome-h">{w.title}</h2>
        <p>{w.body}</p>
        <ul className="ov-welcome-list" aria-label={`What ${w.title.replace('Welcome to ', '')} includes`}>
          {w.includes.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </div>
      <ol className="ov-welcome-start" aria-label="Start here">
        {w.actions.map((a) => (
          <li key={a.job}>
            <a href={a.href}>
              <Icon name={a.job} />
              <span><b>{a.label}</b><span>{a.blurb}</span></span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---- setup guide, only while something is not set up -----------------------

function SetupGuide() {
  const { view } = useOnboarding();
  if (!view || view.status === 'dismissed' || view.done >= view.total) return null;
  return (
    <section className="ov-setup" aria-labelledby="ov-setup-h">
      <div className="ov-setup-head">
        <h2 id="ov-setup-h">Set up the three jobs</h2>
        <span className="ov-panel-meta">{view.done} of {view.total} done</span>
        <button type="button" className="ov-text-btn" onClick={() => changeOnboarding({ dismiss: true })}>Hide</button>
      </div>
      <ol className="ov-setup-steps">
        {view.steps.map((s) => (
          <li key={s.id} className={s.done ? 'is-done' : ''}>
            <a href={s.href} aria-label={`${s.title}${s.done ? ', done' : ''}`}>
              <span className="ov-check" aria-hidden="true">{s.done ? '✓' : ''}</span>
              <span><b>{s.title}</b><span>{s.blurb}</span></span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---- allowances -------------------------------------------------------------

function AllowanceBand({ list, plan }) {
  return (
    <section className="ov-band" aria-labelledby="ov-band-h">
      <h2 id="ov-band-h" className="ov-band-title">This month</h2>
      <ul className="ov-meters">
        {list.map((m) => (
          <li key={m.key}>
            <a href={m.href} className="ov-meter">
              <span className="ov-meter-label">{m.label}</span>
              {m.included ? (
                <>
                  <span className="ov-meter-num">{m.left.toLocaleString('en-US')}<small>of {m.limit.toLocaleString('en-US')} left</small></span>
                  <span className="ov-meter-bar" role="progressbar" aria-label={`${m.label}: ${m.used} of ${m.limit} used`} aria-valuemin={0} aria-valuemax={m.limit} aria-valuenow={m.used}>
                    <span style={{ width: `${m.pct}%` }} className={m.limit && m.left / m.limit <= 0.1 ? 'is-low' : ''} />
                  </span>
                </>
              ) : (
                <span className="ov-meter-off">Part of Pro</span>
              )}
            </a>
          </li>
        ))}
      </ul>
      {plan === 'free' && <a className="ov-band-cta" href={siteHref('/pricing')}>Compare plans</a>}
    </section>
  );
}

// ---- quick actions ----------------------------------------------------------

function ReadSite({ limits, onDone }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const input = useRef(null);
  const full = limits && limits.projects >= limits.max_projects;
  useEffect(() => {
    const focus = () => { if (window.location.hash === '#read') input.current?.focus(); };
    focus();
    window.addEventListener('hashchange', focus);
    return () => window.removeEventListener('hashchange', focus);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    setError(null);
    setBusy('Saving the project');
    const made = await vaultFetch('/api/vault/projects', { method: 'POST', body: JSON.stringify({ root_url: normalizeUrl(url) }) });
    if (!made.ok) { setBusy(null); setError(made.body); return; }
    setBusy('Reading the site, about 20 seconds');
    const run = await vaultFetch(`/api/vault/projects/${made.body.id}/rerun`, { method: 'POST', body: '{}' });
    setBusy(null);
    if (!run.ok) { setError(run.body); onDone?.(); return; }
    window.location.href = projectHref(made.body.id);
  };

  return (
    <form className="ov-action ov-action-read" id="read" onSubmit={submit} aria-busy={!!busy}>
      <label htmlFor="ov-read"><Icon name="projects" /><span><b>Read a site</b><span>Saved as a project, 1 credit</span></span></label>
      <div className="ov-read-row">
        <input ref={input} id="ov-read" type="text" inputMode="url" autoComplete="off" placeholder="linear.app" value={url} onChange={(e) => setUrl(e.target.value)} disabled={!!busy || full} required />
        <button type="submit" className="ov-btn" disabled={!!busy || full}>{busy ? 'Reading…' : 'Read'}</button>
      </div>
      {busy && <p className="ov-note" role="status">{busy}.</p>}
      {full && <p className="ov-note">{limits.max_projects === 1 ? 'Your plan’s one project is in use.' : `All ${limits.max_projects} projects on your plan are in use.`} <a href="/projects">Open projects</a></p>}
      {error && <ErrorNote error={error.error} code={error.code} />}
    </form>
  );
}

function QuickActions({ limits, onDone }) {
  const tiles = [
    { href: '/retheme', icon: 'retheme', label: 'Re-theme a repo', sub: 'A draft pull request in a site’s design' },
    { href: '/intel', icon: 'intel', label: 'Add a competitor', sub: 'Alerts, then the Monday brief' },
    { href: '/connect', icon: 'connect', label: 'Connect an editor', sub: 'Brand rules in Cursor or Claude Code' },
  ];
  return (
    <section className="ov-actions" aria-label="Quick actions">
      <ReadSite limits={limits} onDone={onDone} />
      {tiles.map((t) => (
        <a key={t.href} href={t.href} className="ov-action">
          <Icon name={t.icon} />
          <span><b>{t.label}</b><span>{t.sub}</span></span>
        </a>
      ))}
    </section>
  );
}

// ---- the three jobs ---------------------------------------------------------

function Rethemes({ list, locked }) {
  return (
    <Panel id="ov-rt" title="Re-theme pull requests" action={list.length ? { href: '/retheme', label: 'New re-theme' } : null}>
      {list.length === 0 ? (
        <Empty action={locked ? { label: 'See what Re-theme does', onClick: () => openPaywall('pro_only', 'retheme') } : { href: '/retheme', label: 'Re-theme a repo' }}>
          Paste a site you like and connect a repo. Your pull requests land here with a brand match score.
        </Empty>
      ) : (
        <ul className="ov-rows">
          {list.map((pr, i) => (
            <li key={`${pr.url || pr.title}-${i}`}>
              <a className="ov-row" href={pr.url || '/retheme'} {...(pr.url ? { target: '_blank', rel: 'noreferrer' } : {})}>
                <span className={`ov-pill ov-pill-${pr.status}`}>{PR_STATE[pr.status] || 'Open'}</span>
                <span className="ov-row-main"><b>{pr.title}</b><span>{[pr.repo && `${pr.repo}${pr.number ? ` #${pr.number}` : ''}`, pr.createdAt && timeAgo(pr.createdAt)].filter(Boolean).join(', ')}</span></span>
                {pr.score != null && <span className="ov-score" title="Brand match">{pr.score}</span>}
              </a>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Guard({ job, checks, locked }) {
  const ready = job?.state === 'ready';
  return (
    <Panel id="ov-gd" title="Brand Guard" action={ready ? { href: '/guard', label: 'Open' } : null}>
      {!ready ? (
        <Empty action={locked ? { label: 'See what Brand Guard does', onClick: () => openPaywall('pro_only', 'guard') } : { href: '/guard', label: 'Guard a repo' }}>
          Connect your editor and a repo. Your brand score and every flagged pull request show up here.
        </Empty>
      ) : (
        <>
          <div className="ov-big">
            <span className="ov-big-num">{job.score ?? '–'}</span>
            <span className="ov-big-sub">
              {job.source === 'guard' ? 'Brand score, latest check' : 'Design Debt score'}
              <span>{job.target || ''}{job.checkedAt ? `, ${timeAgo(job.checkedAt)}` : ''}</span>
            </span>
          </div>
          {checks.length > 0 ? (
            <ul className="ov-rows ov-rows-tight">
              {checks.map((c, i) => (
                <li key={`${c.repo}-${c.number}-${i}`}>
                  <div className="ov-row">
                    <span className={`ov-dot ov-dot-${c.tone}`} aria-hidden="true" />
                    <span className="ov-row-main"><b>{c.repo}{c.number ? ` #${c.number}` : ''}</b><span>{c.verdict}{c.flagged ? `, ${c.flagged} off-brand` : ''}{c.createdAt ? `, ${timeAgo(c.createdAt)}` : ''}</span></span>
                    {c.score != null && <span className="ov-score">{c.score}</span>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ov-note">No pull request checks yet. <a href="/guard">Guard a repo</a> to score every PR.</p>
          )}
        </>
      )}
    </Panel>
  );
}

function Brief({ job, locked }) {
  if (!job || job.state === 'empty') {
    return (
      <Panel id="ov-in" title="This week’s competitor brief">
        <Empty action={locked ? { label: 'See what Competitor intel does', onClick: () => openPaywall('pro_only', 'intel') } : { href: '/intel', label: 'Add a competitor' }}>
          Add a few competitors’ key pages. Changes arrive as alerts, and the brief arrives every Monday.
        </Empty>
      </Panel>
    );
  }
  if (job.state === 'watching') {
    return (
      <Panel id="ov-in" title="This week’s competitor brief" action={{ href: '/intel', label: 'Competitor intel' }}>
        <div className="ov-big">
          <span className="ov-big-num">{job.watching}</span>
          <span className="ov-big-sub">{job.watching === 1 ? 'group watched' : 'groups watched'}<span>{job.lastDigestAt ? `Last digest ${timeAgo(job.lastDigestAt)}` : 'Your first brief arrives next Monday'}</span></span>
        </div>
        <p className="ov-note"><a href="/intel">Add another competitor</a></p>
      </Panel>
    );
  }
  const b = job.brief;
  return (
    <Panel id="ov-in" title={b.current ? 'This week’s competitor brief' : 'Latest competitor brief'} action={{ href: '/intel', label: 'All briefs' }}>
      <div className="ov-big">
        <span className="ov-big-num">{b.changes}</span>
        <span className="ov-big-sub">{b.changes === 1 ? 'change' : 'changes'}<span>{b.title}{b.createdAt ? `, ${timeAgo(b.createdAt)}` : ''}</span></span>
      </div>
      <a className="ov-btn ov-btn-quiet" href={b.url || '/intel'}>Read the brief</a>
    </Panel>
  );
}

// ---- library ------------------------------------------------------------------

function Projects({ data, onRead }) {
  return (
    <Panel id="ov-pr" title="Recent projects" meta={`${data.project_total}${data.limits ? ` of ${data.limits.max_projects}` : ''}`} action={data.projects.length ? { href: '/projects', label: 'All projects' } : null} className="ov-span-8">
      {data.projects.length === 0 ? (
        <Empty action={{ label: 'Read your first site', onClick: onRead }}>
          Read a site and its colours, type and spacing are saved as a project, with every later version kept beside it.
        </Empty>
      ) : (
        <ul className="ov-projects">
          {data.projects.map((p) => {
            const colors = paletteOf(p.latest?.roles ? { roles: p.latest.roles } : null, 6);
            return (
              <li key={p.id}>
                <a href={projectHref(p.id)} className="ov-proj">
                  <span className="ov-swatches" aria-hidden="true">
                    {colors.length ? colors.map((c) => <span key={c.hex} style={{ background: c.hex }} />) : <span className="ov-swatch-none" />}
                  </span>
                  <span className="ov-proj-text">
                    <b>{p.name}</b>
                    <span>{hostOfUrl(p.root_url)}, {p.snapshot_count} {p.snapshot_count === 1 ? 'snapshot' : 'snapshots'}{p.latest ? `, ${timeAgo(p.latest.created_at)}` : ''}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function Alerts({ monitors, locked }) {
  const has = monitors.alerts.length > 0;
  return (
    <Panel id="ov-al" title="Monitor alerts" meta={monitors.total ? `${monitors.active} active${monitors.failing ? `, ${monitors.failing} failing` : ''}` : null} action={monitors.total ? { href: '/monitors', label: 'Monitors' } : null} className="ov-span-4">
      {!monitors.total ? (
        <Empty action={locked ? { label: 'See what monitors do', onClick: () => openPaywall('pro_only', 'monitors') } : { href: '/monitors', label: 'Watch a site' }}>
          Get an alert when a site you care about changes its design.
        </Empty>
      ) : !has ? (
        <p className="ov-note">Nothing you watch has changed.</p>
      ) : (
        <ul className="ov-rows ov-rows-tight">
          {monitors.alerts.map((a) => (
            <li key={a.id}>
              <a className="ov-row" href={a.project_id ? projectHref(a.project_id) : '/monitors'}>
                <span className={`ov-dot ov-dot-${a.severity === 'major' ? 'bad' : 'warn'}`} aria-label={a.severity === 'major' ? 'Major' : 'Minor'} />
                <span className="ov-row-main"><b>{a.project_name || hostOfUrl(a.url)}</b><span>{a.headline}</span></span>
                <span className="ov-time">{timeAgo(a.created_at)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function greeting(user) {
  const name = (user?.user_metadata?.full_name || user?.user_metadata?.name || '').trim().split(/\s+/)[0];
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}` : part;
}

export default function OverviewView() {
  const { user } = useAccount();
  const summary = useAppSummary({ fresh: true });
  const state = usePlanState(summary.data);
  const [hello, setHello] = useState('Overview');
  const [today, setToday] = useState('');
  useEffect(() => {
    setHello(user ? greeting(user) : 'Overview');
    setToday(new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
  }, [user]);
  const focusRead = () => { document.getElementById('ov-read')?.focus(); };
  const d = summary.data;
  const locked = state.plan === 'free';

  return (
    <div className="ov">
      <header className="ov-head">
        <div>
          <h1>{hello}</h1>
          <p>{today}{today && state.paid ? `. You’re on ${state.name}.` : today ? '.' : ''}</p>
        </div>
      </header>

      {summary.status === 'signed-out' && (
        <section className="ov-gate">
          <h2>Sign in to open your workspace</h2>
          <p>Your re-themes, brand score, competitor briefs and projects are kept with your account.</p>
          <button type="button" className="ov-btn" onClick={() => openPaywall('sign_in')}>Sign in</button>
        </section>
      )}
      {summary.status === 'off' && (
        <section className="ov-gate">
          <h2>Accounts are not switched on for this build</h2>
          <p>Run designlang on your machine instead: <code>npx designlang stripe.com</code></p>
        </section>
      )}
      {summary.status === 'loading' && <SkeletonGrid count={6} lines={3} label="Loading your overview" />}
      {summary.status === 'error' && (
        <>
          <ErrorNote error={summary.error} code={summary.code} />
          <p><button type="button" className="ov-btn ov-btn-quiet" onClick={summary.refetch}>Try again</button></p>
        </>
      )}

      {summary.status === 'ready' && d && (
        <>
          <WelcomePanel />
          <SetupGuide />
          <AllowanceBand list={d.allowances || []} plan={state.plan} />
          <QuickActions limits={d.limits} onDone={summary.refetch} />
          <div className="ov-grid">
            <div className="ov-span-4"><Rethemes list={d.rethemes || []} locked={locked} /></div>
            <div className="ov-span-4"><Guard job={d.jobs?.guard} checks={d.guard_checks || []} locked={locked} /></div>
            <div className="ov-span-4"><Brief job={d.jobs?.intel} locked={locked} /></div>
            <Projects data={d} onRead={focusRead} />
            <Alerts monitors={d.monitors} locked={locked} />
          </div>
        </>
      )}
    </div>
  );
}
