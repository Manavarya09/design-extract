'use client';

// Home on app.designlang.app: what a paying designer checks every morning.
// Projects first, then changes on them, the latest re-theme pull requests
// and this week's competitor brief, plus this month's allowances and
// the four things people start most. A short
// setup guide shows only until the three jobs are set up. Everything comes
// from /api/dashboard (useAppSummary); every empty panel offers one action.

import { useEffect, useRef, useState } from 'react';
import useAccount from '../components/account/useAccount';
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
import './overview.css';

const projectHref = (id) => `/projects/view?id=${encodeURIComponent(id)}`;
const PR_STATE = { open: 'Open', merged: 'Merged', closed: 'Closed', draft: 'Draft', running: 'Opening', failed: 'Failed' };

function normalizeUrl(v) {
  const t = v.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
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


// ---- quick actions ----------------------------------------------------------



// ---- library ------------------------------------------------------------------



// ---- home: read bar, your sites, what changed ---------------------------------

function ReadBar({ limits, onDone }) {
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
    <form className="hm-read" id="read" onSubmit={submit} aria-busy={!!busy}>
      <label htmlFor="ov-read" className="hm-read-label">Read a site</label>
      <div className="hm-read-row">
        <input ref={input} id="ov-read" type="text" inputMode="url" autoComplete="off" placeholder="Paste a URL, like stripe.com" value={url} onChange={(e) => setUrl(e.target.value)} disabled={!!busy || full} required />
        <button type="submit" className="hm-read-go" disabled={!!busy || full}>{busy ? 'Reading…' : 'Read it'}</button>
      </div>
      <p className="hm-read-note" role={busy ? 'status' : undefined}>
        {busy ? `${busy}.` : full
          ? <>{limits.max_projects === 1 ? 'Your plan’s one project is in use.' : `All ${limits.max_projects} projects on your plan are in use.`} <a href="/projects">Open projects</a></>
          : 'Its colours, type and spacing are saved as a project. 1 credit.'}
      </p>
      {error && <ErrorNote error={error.error} code={error.code} />}
    </form>
  );
}

// Before the first site: the story, in order.
function FirstSteps() {
  const steps = [
    ['Read a site', 'Paste your own site, or one whose design you like. designlang reads it in a real browser.'],
    ['Watch it', 'Turn on a monitor and you get one clear alert when its colours, type or layout change.'],
    ['Put it to work', 'Open a pull request that re-themes your repo to it, or hand it to Cursor and Claude Code.'],
  ];
  return (
    <ol className="hm-steps" aria-label="How designlang works">
      {steps.map(([t, b], i) => (
        <li key={t}><span className="hm-step-n">{i + 1}</span><b>{t}</b><span>{b}</span></li>
      ))}
    </ol>
  );
}

function SiteRow({ p, watched, locked }) {
  const colors = paletteOf(p.latest?.roles ? { roles: p.latest.roles } : null, 6);
  const host = hostOfUrl(p.root_url);
  return (
    <li className="hm-site">
      <a href={projectHref(p.id)} className="hm-site-main">
        <span className="hm-site-swatch" aria-hidden="true">
          {colors.length ? colors.map((c) => <span key={c.hex} style={{ background: c.hex }} />) : <span className="hm-site-swatch-none" />}
        </span>
        <span className="hm-site-text">
          <b>{p.name || host}</b>
          <span>{host}{p.latest ? `, read ${timeAgo(p.latest.created_at)}` : ', not read yet'}</span>
        </span>
      </a>
      <span className={`hm-site-watch${watched ? ' is-on' : ''}`}>
        {watched
          ? <><i aria-hidden="true" />Watched</>
          : locked
            ? <button type="button" className="hm-link" onClick={() => openPaywall('pro_only', 'monitors')}>Watch</button>
            : <a className="hm-link" href={`${projectHref(p.id)}#monitors`}>Watch</a>}
      </span>
      {locked
        ? <button type="button" className="hm-link hm-site-act" onClick={() => openPaywall('pro_only', 'retheme')}>Re-theme to this</button>
        : <a className="hm-link hm-site-act" href={`/retheme?project=${encodeURIComponent(p.id)}`}>Re-theme to this</a>}
    </li>
  );
}

function Sites({ data, locked }) {
  const watched = new Set(data.monitors?.watched || []);
  return (
    <section className="hm-sites" aria-labelledby="hm-sites-h">
      <header className="hm-sec-head">
        <h2 id="hm-sites-h">Your sites</h2>
        <span>{data.project_total}{data.limits ? ` of ${data.limits.max_projects}` : ''}</span>
        {data.project_total > data.projects.length && <a className="hm-link" href="/projects">All projects</a>}
      </header>
      <ul className="hm-site-list">
        {data.projects.map((p) => <SiteRow key={p.id} p={p} watched={watched.has(p.id)} locked={locked} />)}
      </ul>
    </section>
  );
}

function Changes({ d, locked }) {
  const alerts = d.monitors?.alerts || [];
  const prs = d.rethemes || [];
  const brief = d.jobs?.intel;
  return (
    <aside className="hm-side" aria-label="What changed">
      <section>
        <h2 className="hm-side-h">What changed</h2>
        {alerts.length ? (
          <ul className="hm-feed">
            {alerts.map((a) => (
              <li key={a.id}>
                <a href={a.project_id ? projectHref(a.project_id) : '/monitors'}>
                  <span className={`hm-sev hm-sev-${a.severity === 'major' ? 'major' : 'minor'}`}>{a.severity === 'major' ? 'Major' : 'Minor'}</span>
                  <b>{a.project_name || hostOfUrl(a.url)}</b>
                  <span>{a.headline}</span>
                  <time>{timeAgo(a.created_at)}</time>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hm-quiet">{d.monitors?.total ? `Nothing you watch has changed. ${d.monitors.active} ${d.monitors.active === 1 ? 'site' : 'sites'} watched.` : 'No sites watched yet. Watch one and changes show up here.'}</p>
        )}
      </section>

      <section>
        <h2 className="hm-side-h">Pull requests</h2>
        {prs.length ? (
          <ul className="hm-feed">
            {prs.map((pr, i) => (
              <li key={`${pr.url || pr.title}-${i}`}>
                <a href={pr.url || '/retheme'} {...(pr.url ? { target: '_blank', rel: 'noreferrer' } : {})}>
                  <span className={`hm-sev hm-pr-${pr.status}`}>{PR_STATE[pr.status] || 'Open'}</span>
                  <b>{pr.title}</b>
                  <span>{[pr.repo && `${pr.repo}${pr.number ? ` #${pr.number}` : ''}`, pr.score != null && `brand match ${pr.score}`].filter(Boolean).join(', ')}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hm-quiet">None yet. {locked ? <button type="button" className="hm-link" onClick={() => openPaywall('pro_only', 'retheme')}>Re-theme a repo</button> : <a className="hm-link" href="/retheme">Re-theme a repo</a>} to one of your sites.</p>
        )}
      </section>

      <section>
        <h2 className="hm-side-h">Competitors</h2>
        {brief?.state === 'brief' ? (
          <p className="hm-quiet"><a className="hm-link" href={brief.brief.url || '/intel'}>{brief.brief.title}</a>: {brief.brief.changes} {brief.brief.changes === 1 ? 'change' : 'changes'}{brief.brief.createdAt ? `, ${timeAgo(brief.brief.createdAt)}` : ''}.</p>
        ) : brief?.state === 'watching' ? (
          <p className="hm-quiet">Watching {brief.watching}. Your first brief arrives on Monday. <a className="hm-link" href="/intel">Competitors</a></p>
        ) : (
          <p className="hm-quiet">Not set up. {locked ? <button type="button" className="hm-link" onClick={() => openPaywall('pro_only', 'intel')}>Add competitors</button> : <a className="hm-link" href="/intel">Add competitors</a>} and get a brief every Monday.</p>
        )}
      </section>
    </aside>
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
          <p>{today}{today && state.paid ? `. ${state.name} plan.` : today ? '.' : ''}</p>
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
      {summary.status === 'loading' && <SkeletonGrid count={3} lines={2} label="Loading your sites" />}
      {summary.status === 'error' && (
        <>
          <ErrorNote error={summary.error} code={summary.code} />
          <p><button type="button" className="ov-btn ov-btn-quiet" onClick={summary.refetch}>Try again</button></p>
        </>
      )}

      {summary.status === 'ready' && d && (
        <>
          <WelcomePanel />
          <ReadBar limits={d.limits} onDone={summary.refetch} />
          {d.projects.length === 0 ? (
            <FirstSteps />
          ) : (
            <div className="hm-grid">
              <Sites data={d} locked={locked} />
              <Changes d={d} locked={locked} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
