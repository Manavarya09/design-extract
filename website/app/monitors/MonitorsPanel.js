'use client';

// Monitor management: list, add, pause, resume, delete, and the last 20
// checks of each monitor. It stands alone, so it can sit on the /monitors
// page or inside a project page.
//
// FOR STREAM D (Vault): to show a project's monitors on the project page,
//   import MonitorsPanel from '../../monitors/MonitorsPanel';
//   <MonitorsPanel projectId={project.id} compact />
// `projectId` filters the list and preselects the project in the add form;
// `compact` drops the page intro. It talks to /api/monitors through apiFetch,
// so it works on the static site too.

import { useCallback, useEffect, useState } from 'react';
import useAccount from '../components/account/useAccount';
import { apiFetch, openPaywall, startCheckout, LIVE_API } from '../../lib/api.js';
import { useCurrentWorkspaceId } from '../components/workspace/useWorkspaces';
import './monitors.css';

const CADENCES = [
  { hours: 24, label: 'Daily' },
  { hours: 72, label: 'Every 3 days' },
  { hours: 168, label: 'Weekly' },
];
const cadenceLabel = (h) => CADENCES.find((c) => c.hours === h)?.label || `Every ${h} h`;

const STATUS = {
  active: { label: 'Watching', tone: 'ok' },
  failing: { label: "Can't reach", tone: 'bad' },
  paused: { label: 'Paused', tone: 'idle' },
  quota: { label: 'Out of credits', tone: 'warn' },
};
const OUTCOME = {
  unchanged: 'No change',
  pending: 'Change spotted, confirming',
  changed: 'Change confirmed',
  suppressed: 'Change did not hold',
  failed: 'Check failed',
};

// The worker's note lists every change key ("confirmed: colors.palette:#7d7d7d,
// spacing.value:20, ..."). Say how many changed and in which areas instead.
const AREA = {
  colors: 'colours', typography: 'type', fonts: 'type', sizes: 'type', spacing: 'spacing', radii: 'radii',
  shadows: 'shadows', motion: 'motion', components: 'components', tokens: 'tokens', stack: 'stack',
};
export function noteText(note) {
  const m = /^(confirmed|waiting to confirm|seen \d+ times, checking once more|flapping, not alerted): ([^;]+)/.exec(String(note || ''));
  if (!m) return note || '';
  const keys = m[2].split(/, (?=[a-z]+[.:])/i).filter(Boolean);
  const areas = [...new Set(keys.map((k) => AREA[k.split(/[.:]/)[0]] || 'other'))];
  const list = areas.length > 1 ? `${areas.slice(0, -1).join(', ')} and ${areas[areas.length - 1]}` : areas[0];
  const what = `${keys.length} ${keys.length === 1 ? 'change' : 'changes'} in ${list}`;
  return m[1] === 'flapping, not alerted' ? `${what} keep flipping, so no alert` : what;
}

const host = (url) => String(url).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');

function when(iso) {
  if (!iso) return 'not yet';
  const d = new Date(iso);
  const diff = d.getTime() - Date.now();
  const abs = Math.abs(diff);
  const unit = abs < 3600e3 ? [60e3, 'minute'] : abs < 86400e3 ? [3600e3, 'hour'] : [86400e3, 'day'];
  const n = Math.max(1, Math.round(abs / unit[0]));
  const text = `${n} ${unit[1]}${n === 1 ? '' : 's'}`;
  return diff > 0 ? `in ${text}` : `${text} ago`;
}

export default function MonitorsPanel({ projectId = null, compact = false, workspaceId = undefined }) {
  const { enabled, loading, user } = useAccount();
  // A project page names its own workspace; the monitors page uses the one picked in the nav.
  const currentWs = useCurrentWorkspaceId();
  const ws = workspaceId ?? currentWs;
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const [open, setOpen] = useState(null);
  const [checks, setChecks] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [form, setForm] = useState({ url: '', interval: 168, project: projectId || '', newName: '' });

  const load = useCallback(async () => {
    if (ws === undefined) return;
    const res = await apiFetch(`/api/monitors${ws ? `?workspace=${encodeURIComponent(ws)}` : ''}`);
    const body = await res.json().catch(() => null);
    if (!res.ok) { setLoadError(body?.error || 'Could not load your monitors.'); return; }
    setLoadError(null);
    setData(body);
    setForm((f) => (f.project || !body.projects?.length ? f : { ...f, project: projectId || body.projects[0].id }));
  }, [projectId, ws]);

  useEffect(() => { if (user) load(); }, [user, load]);

  const call = async (key, path, init) => {
    setBusy(key);
    setError(null);
    const res = await apiFetch(path, init);
    const body = await res.json().catch(() => null);
    setBusy(null);
    if (!res.ok) {
      if (body?.code === 'sign_in') openPaywall('sign_in');
      setError(body?.error || 'Something went wrong.');
      return null;
    }
    return body;
  };

  const post = (id, payload) => call(id, `/api/monitors/${id}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload),
  });

  const add = async (e) => {
    e.preventDefault();
    const newProject = form.project === '__new' || !data.projects.length;
    const body = await call('add', '/api/monitors', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        url: form.url, interval_hours: form.interval, min_severity: 'minor', ...(ws && { workspace_id: ws }),
        ...(newProject ? { project_name: form.newName || host(form.url).split('/')[0] } : { project_id: form.project }),
      }),
    });
    if (body) { setForm((f) => ({ ...f, url: '', newName: '' })); await load(); }
  };

  const toggle = async (m) => {
    const body = await post(m.id, { action: m.status === 'active' || m.status === 'failing' ? 'pause' : 'resume' });
    if (body) load();
  };

  const remove = async (m) => {
    setConfirmDelete(null);
    const body = await post(m.id, { action: 'delete' });
    if (body) load();
  };

  const showChecks = async (m) => {
    if (open === m.id) { setOpen(null); return; }
    setOpen(m.id);
    const res = await apiFetch(`/api/monitors/${m.id}`);
    const body = await res.json().catch(() => null);
    setChecks((c) => ({ ...c, [m.id]: res.ok ? body.checks : null }));
  };

  const intro = compact ? null : (
    <p className="acct-lede">
      Watch a page and get an email when its design really changes. Every change is checked a second time
      ten minutes later before you hear about it, so one-off banners and A/B tests stay quiet.
    </p>
  );

  if (!LIVE_API) return <p className="acct-lede">Monitoring runs on designlang.app.</p>;
  if (!enabled && !loading) return <p className="acct-lede">Accounts are coming soon.</p>;
  if (loading) return <p className="acct-lede">Loading…</p>;
  if (!user) {
    return (
      <>
        {intro}
        <button type="button" className="paywall-btn" onClick={() => openPaywall('sign_in')}>Sign in</button>
      </>
    );
  }
  if (loadError) return <p className="paywall-error" role="alert">{loadError}</p>;
  if (!data) return <p className="acct-lede">Loading…</p>;

  const { limits } = data;
  const monitors = projectId ? data.monitors.filter((m) => m.project_id === projectId) : data.monitors;
  const projectName = (id) => data.projects.find((p) => p.id === id)?.name || '';
  const allowed = CADENCES.filter((c) => c.hours >= (limits.min_interval_hours || 0));

  if (limits.max_monitors <= 0) {
    return (
      <>
        {intro}
        <section className="acct-card mon-upsell">
          <div>
            <p className="acct-label">Monitoring is part of Pro</p>
            <p>Watch up to 10 pages, daily or weekly, with email alerts you can trust.</p>
          </div>
          <button type="button" className="paywall-btn" disabled={busy === 'buy'} onClick={async () => {
            setBusy('buy'); const msg = await startCheckout(); setBusy(null); if (msg) setError(msg);
          }}>See Pro</button>
          {error && <p className="paywall-error" role="alert">{error}</p>}
        </section>
      </>
    );
  }

  const full = limits.monitors >= limits.max_monitors;

  return (
    <>
      {intro}
      <p className="acct-note mon-count">{limits.monitors} of {limits.max_monitors} monitors used. Each scheduled check costs 1 credit.</p>

      <form className="acct-card mon-form" onSubmit={add}>
        <label className="mon-field mon-field-url">
          <span className="acct-label">Page to watch</span>
          <input type="text" inputMode="url" required placeholder="stripe.com" value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })} disabled={full} />
        </label>
        <label className="mon-field">
          <span className="acct-label">Check</span>
          <select value={form.interval} onChange={(e) => setForm({ ...form, interval: Number(e.target.value) })} disabled={full}>
            {allowed.map((c) => <option key={c.hours} value={c.hours}>{c.label}</option>)}
          </select>
        </label>
        {!projectId && (
          <label className="mon-field">
            <span className="acct-label">Project</span>
            <select value={data.projects.length ? form.project : '__new'} onChange={(e) => setForm({ ...form, project: e.target.value })} disabled={full}>
              {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value="__new">New project…</option>
            </select>
          </label>
        )}
        {!projectId && (form.project === '__new' || !data.projects.length) && (
          <label className="mon-field">
            <span className="acct-label">New project name</span>
            <input type="text" maxLength={80} placeholder="defaults to the site name" value={form.newName}
              onChange={(e) => setForm({ ...form, newName: e.target.value })} disabled={full} />
          </label>
        )}
        <button type="submit" className="paywall-btn" disabled={busy === 'add' || full}>
          {busy === 'add' ? 'Adding…' : 'Add monitor'}
        </button>
        {full && <p className="acct-note mon-full">You are at your plan's limit. Delete or pause a monitor to add another.</p>}
      </form>
      {error && <p className="paywall-error" role="alert">{error}</p>}

      {monitors.length === 0 ? (
        <p className="acct-note">No monitors yet. Add a page above and the first check runs within a minute.</p>
      ) : (
        <ul className="mon-list">
          {monitors.map((m) => {
            const st = STATUS[m.status] || STATUS.paused;
            const last = m.last_check;
            return (
              <li key={m.id} className="mon-item">
                <div className="mon-row">
                  <div className="mon-main">
                    <a className="mon-host" href={m.url} target="_blank" rel="noopener noreferrer">{host(m.url)}</a>
                    <p className="mon-meta">
                      {cadenceLabel(m.interval_hours)}{!projectId && projectName(m.project_id) ? ` · ${projectName(m.project_id)}` : ''}
                      {' · '}last checked {when(m.last_checked_at)}
                      {m.status === 'active' || m.status === 'failing' ? ` · next ${when(m.next_run_at)}` : ''}
                    </p>
                    {last && <p className="mon-last">{OUTCOME[last.outcome] || last.outcome}{last.note ? `: ${noteText(last.note)}` : ''}</p>}
                    {m.status === 'failing' && m.last_error && <p className="mon-last mon-last-bad">{m.last_error}</p>}
                    {m.status === 'quota' && <p className="mon-last">Credits are used up. Checks restart when they reset on the 1st (UTC).</p>}
                  </div>
                  <span className={`mon-chip mon-chip-${st.tone}`}>{st.label}</span>
                  <div className="mon-actions">
                    <button type="button" className="paywall-btn paywall-btn-quiet" disabled={busy === m.id} onClick={() => toggle(m)}>
                      {m.status === 'active' || m.status === 'failing' ? 'Pause' : 'Resume'}
                    </button>
                    <button type="button" className="paywall-btn paywall-btn-quiet" onClick={() => showChecks(m)} aria-expanded={open === m.id}>
                      Checks
                    </button>
                    {confirmDelete === m.id ? (
                      <button type="button" className="paywall-btn paywall-btn-navy" disabled={busy === m.id} onClick={() => remove(m)}>Delete for good</button>
                    ) : (
                      <button type="button" className="paywall-btn paywall-btn-quiet" onClick={() => setConfirmDelete(m.id)}>Delete</button>
                    )}
                  </div>
                </div>
                {open === m.id && (
                  <div className="mon-checks">
                    {checks[m.id] === undefined && <p className="acct-note">Loading…</p>}
                    {checks[m.id] === null && <p className="paywall-error">Could not load the checks.</p>}
                    {checks[m.id] && checks[m.id].length === 0 && <p className="acct-note">No checks yet.</p>}
                    {checks[m.id] && checks[m.id].length > 0 && (
                      <ul>
                        {checks[m.id].map((c) => (
                          <li key={c.id}>
                            <span className={`mon-dot mon-dot-${c.outcome}`} aria-hidden="true" />
                            <span className="mon-check-what">{OUTCOME[c.outcome] || c.outcome}{c.note ? ` — ${noteText(c.note)}` : ''}</span>
                            <span className="mon-check-when">{when(c.checked_at)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
