'use client';

import { useState } from 'react';
import { ErrorNote, Gate, Swatch, vaultFetch, useVaultData } from '../projects/vault-ui';
import { ShareLinksList } from '../components/share/SharePanel';
import OnboardingChecklist from '../components/onboarding/OnboardingChecklist';
import { SkeletonGrid } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import { creditsLine, hostOfUrl, reopenHref, timeAgo, TOOL_LABEL } from '../../lib/dashboard/summary.js';
import { paletteOf } from '../../lib/vault/view.js';
import './dashboard.css';

const projectHref = (id) => `/projects/view?id=${encodeURIComponent(id)}`;

function normalizeUrl(v) {
  const t = v.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

// Read a site once: hands the address to the reader on the home page.
function ReadForm() {
  const [url, setUrl] = useState('');
  const go = (e) => {
    e.preventDefault();
    if (!url.trim()) return;
    window.location.href = `/?url=${encodeURIComponent(normalizeUrl(url))}`;
  };
  return (
    <form className="db-action" onSubmit={go}>
      <label htmlFor="db-read">Read a site</label>
      <div className="vt-form">
        <input id="db-read" className="vt-input" type="text" inputMode="url" autoComplete="off" placeholder="stripe.com" value={url} onChange={(e) => setUrl(e.target.value)} required />
        <button type="submit" className="vt-btn vt-btn-navy">Read it</button>
      </div>
    </form>
  );
}

// Make a project and take its first snapshot (one credit).
function NewProjectForm({ limits, onDone }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const full = limits && limits.projects >= limits.max_projects;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy('Creating the project');
    const made = await vaultFetch('/api/vault/projects', { method: 'POST', body: JSON.stringify({ root_url: normalizeUrl(url) }) });
    if (!made.ok) { setBusy(null); setError(made.body); return; }
    setBusy('Reading the site. This takes about 20 seconds');
    const run = await vaultFetch(`/api/vault/projects/${made.body.id}/rerun`, { method: 'POST', body: '{}' });
    setBusy(null);
    if (!run.ok) { setError(run.body); onDone?.(); return; }
    window.location.href = projectHref(made.body.id);
  };

  return (
    <form className="db-action" onSubmit={submit} aria-busy={!!busy}>
      <label htmlFor="db-new">New project</label>
      <div className="vt-form">
        <input id="db-new" className="vt-input" type="text" inputMode="url" autoComplete="off" placeholder="linear.app" value={url} onChange={(e) => setUrl(e.target.value)} disabled={!!busy} required />
        <button type="submit" className="vt-btn" disabled={!!busy || full}>{busy ? 'Working…' : 'Start'}</button>
      </div>
      {busy && <p className="vt-limit" role="status" style={{ margin: 0 }}>{busy}.</p>}
      {full && <p className="vt-limit" style={{ margin: 0 }}>All {limits.max_projects} projects on your plan are in use. <a href="/pricing">See plans</a>.</p>}
      {error && <ErrorNote error={error.error} code={error.code} />}
    </form>
  );
}

function Credits({ credits }) {
  if (!credits) {
    return (
      <section className="vt-card vt-tone-navy db-tone-navy" aria-labelledby="db-cr">
        <h2 id="db-cr" className="db-card-title">Credits</h2>
        <p className="db-sub">Credit details are not available yet.</p>
      </section>
    );
  }
  const low = credits.limit > 0 && credits.left / credits.limit <= 0.1;
  return (
    <section className="vt-card vt-tone-navy db-tone-navy" aria-labelledby="db-cr">
      <h2 id="db-cr" className="db-card-title">{credits.monthly ? 'Credits this month' : 'Free runs'}</h2>
      <p className="db-credit-num">{credits.left}<small>of {credits.limit} left</small></p>
      <div className={`db-meter ${low ? 'db-meter-low' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={credits.limit} aria-valuenow={credits.used} aria-label={`${credits.used} of ${credits.limit} credits used`}>
        <span style={{ width: `${credits.pct}%` }} />
      </div>
      <p className="db-sub">
        {credits.used} used{credits.resetsAt ? `, resets ${new Date(credits.resetsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}.
        {' '}{creditsLine(credits)}.
      </p>
      <div className="db-foot">
        {credits.monthly ? <a href="/account">Billing</a> : <a href="/pricing">Get more with Pro</a>}
      </div>
    </section>
  );
}

function ProjectsCard({ data }) {
  return (
    <section className="vt-card" aria-labelledby="db-pr">
      <div className="vt-card-head">
        <h2 id="db-pr">Projects</h2>
        <p>{data.project_total}{data.limits ? ` of ${data.limits.max_projects}` : ''} used</p>
      </div>
      {data.projects.length === 0 ? (
        <EmptyState compact level={3} title="No projects yet" action={{ label: 'Start a project', href: '#db-new' }}>
          Paste a site address above and its first snapshot appears here, with every later version kept beside it.
        </EmptyState>
      ) : (
        <div className="db-projects">
          {data.projects.map((p) => {
            const colors = paletteOf(p.latest?.roles ? { roles: p.latest.roles } : null, 6);
            return (
              <a key={p.id} href={projectHref(p.id)} className="db-proj">
                <div className="vt-strip" aria-hidden>
                  {colors.length ? colors.map((c) => <span key={c.hex} style={{ background: c.hex }} />) : <span className="vt-strip-empty" />}
                </div>
                <div style={{ minWidth: 0 }}>
                  <b className="vt-clip" style={{ display: 'block' }}>{p.name}</b>
                  <span className="vt-meta">{p.snapshot_count} {p.snapshot_count === 1 ? 'snapshot' : 'snapshots'}{p.latest ? `, ${timeAgo(p.latest.created_at)}` : ''}</span>
                </div>
              </a>
            );
          })}
        </div>
      )}
      <div className="db-foot"><a className="vt-link" href="/projects">All projects</a><a className="vt-link" href="/search">Search tokens across projects</a></div>
    </section>
  );
}

function MonitorsCard({ monitors }) {
  return (
    <section className="vt-card vt-tone-purple" aria-labelledby="db-mo">
      <div className="vt-card-head"><h2 id="db-mo" style={{ color: 'var(--navy)' }}>Monitors</h2><p style={{ color: 'var(--fg-2)' }}>Latest alerts</p></div>
      <div className="db-stats">
        <div className="db-stat"><strong>{monitors.active}</strong>active</div>
        {monitors.failing > 0 && <div className="db-stat db-stat-warn"><strong>{monitors.failing}</strong>failing</div>}
        {monitors.paused > 0 && <div className="db-stat"><strong>{monitors.paused}</strong>paused</div>}
      </div>
      {monitors.alerts.length === 0 ? (
        monitors.total ? (
          <p className="db-empty">No alerts. Nothing you watch has changed.</p>
        ) : (
          <EmptyState compact level={3} tone="grey" title="No monitors yet" action={{ label: 'Watch a site', href: '/monitors' }}>
            Get an email when a site you care about changes its design.
          </EmptyState>
        )
      ) : (
        <ul className="db-list">
          {monitors.alerts.map((a) => (
            <li key={a.id}>
              <div className="db-row">
                <div className="db-row-main">
                  <b>{a.project_name || hostOfUrl(a.url)}</b>
                  <span>{a.headline}</span>
                </div>
                <div className="db-row-acts">
                  <span className={`vt-chip vt-sev-${a.severity === 'major' ? 'major' : 'minor'}`}>{a.severity === 'major' ? 'Major' : 'Minor'}</span>
                  <span className="vt-meta">{timeAgo(a.created_at)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="db-foot"><a className="vt-link" href="/monitors">Manage monitors</a></div>
    </section>
  );
}

function RunsCard({ runs }) {
  return (
    <section className="vt-card" aria-labelledby="db-ru">
      <div className="vt-card-head"><h2 id="db-ru">Recent reads</h2><p>Latest {runs.length || ''}</p></div>
      {runs.length === 0 ? (
        <EmptyState compact level={3} title="Nothing read yet" action={{ label: 'Read a site', href: '#db-read' }}>
          Your reads appear here, with a way to open or repeat each one.
        </EmptyState>
      ) : (
        <ul className="db-list">
          {runs.map((r) => {
            const href = reopenHref(r);
            return (
              <li key={r.id}>
                <div className="db-row">
                  <div className="db-row-main">
                    <b>{hostOfUrl(r.url)}</b>
                    <span>{TOOL_LABEL[r.tool] || r.tool} &middot; {timeAgo(r.created_at)}</span>
                  </div>
                  <div className="db-row-acts">
                    {href ? <a className="vt-link" href={href}>Open</a> : <span className="vt-meta">Not saved</span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="db-foot"><a className="vt-link" href="/history">Full history</a></div>
    </section>
  );
}

export default function DashboardView() {
  const { gate, status, data, error, code, refetch } = useVaultData('/api/dashboard');

  return (
    <>
      <div className="vt-head">
        <div>
          <h1 className="vt-title"><strong>Dashboard</strong></h1>
          <p className="vt-sub">Your projects, reads, credits and alerts at a glance.</p>
        </div>
        {status === 'ready' && data.credits && <span className="vt-count" style={{ background: 'var(--surface)' }}>{creditsLine(data.credits)}</span>}
      </div>

      <Gate gate={gate} what="your dashboard" />
      {!gate && (status === 'loading' || status === 'idle') && (
        <SkeletonGrid count={3} lines={3} label="Loading your dashboard" />
      )}
      {!gate && status === 'error' && (
        <>
          <ErrorNote error={error} code={code} />
          <p><button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={refetch}>Try again</button></p>
        </>
      )}

      {!gate && status === 'ready' && (
        <div className="db-bento">
          <div className="db-span-12"><OnboardingChecklist /></div>
          <section className="vt-card vt-tone-lime db-span-8" aria-labelledby="db-qa">
            <h2 id="db-qa" className="db-card-title" style={{ color: 'var(--navy)' }}>Quick actions</h2>
            <p className="db-sub" style={{ color: 'var(--navy)', marginBottom: 16 }}>Reading a site uses one credit.</p>
            <div className="db-actions">
              <ReadForm />
              <NewProjectForm limits={data.limits} onDone={refetch} />
              <div className="db-link-row">
                <a className="vt-btn vt-btn-quiet vt-btn-sm" href="/search">Search tokens</a>
                <a className="vt-btn vt-btn-quiet vt-btn-sm" href="/history">History</a>
                <a className="vt-btn vt-btn-quiet vt-btn-sm" href="/monitors">Monitors</a>
              </div>
            </div>
          </section>

          <div className="db-span-4"><Credits credits={data.credits} /></div>
          <div className="db-span-8"><ProjectsCard data={data} /></div>
          <div className="db-span-4"><MonitorsCard monitors={data.monitors} /></div>
          <div className="db-span-6"><RunsCard runs={data.runs} /></div>

          <section className="vt-card vt-tone-grey db-span-6" aria-labelledby="db-sh">
            <div className="vt-card-head"><h2 id="db-sh">Share links</h2><p>Read-only, revocable</p></div>
            <ShareLinksList limit={5} />
          </section>
        </div>
      )}
    </>
  );
}
