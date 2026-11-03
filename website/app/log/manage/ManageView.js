'use client';

// Owner controls: publish a project, copy the private link, verify the
// domain, list publicly, hide screenshots, unpublish. Signed-in only.

import { useCallback, useEffect, useState } from 'react';
import useAccount from '../../components/account/useAccount';
import { supabase } from '../../../lib/supabase-browser.js';
import { apiFetch, openPaywall } from '../../../lib/api.js';
import CopyCode from '../CopyCode';
import { SkeletonPage } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import '../log.css';

async function call(path, body) {
  const res = await apiFetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return res.ok ? { data } : { error: data.error || 'Something went wrong.' };
}

function LogCard({ project, log, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const origin = typeof window === 'undefined' ? '' : window.location.origin;

  const act = async (body) => {
    setBusy(true);
    setError(null);
    const { data, error: err } = await call(`/api/log/manage/${log.id}`, body);
    setBusy(false);
    if (err) setError(err);
    else onChange(data.log || null);
  };

  const live = log.enabled;
  const link = `${origin}/log/${log.token}`;

  return (
    <section className="cl-manage-card" aria-label={`${project.name} changelog`}>
      <h2>{project.name} <span className="cl-hex">{log.host}</span></h2>
      <p className="cl-lbl" style={{ margin: '6px 0 0' }}>
        {!live ? 'Unpublished. Nobody can see it.' : log.listed ? 'Listed publicly' : 'Unlisted: only people with the link can see it'}
      </p>

      {live && (
        <>
          <CopyCode label="Private link" text={link} />
          <div className="cl-btns">
            <a className="cl-btn cl-btn-quiet" href={log.listed ? `/log/${log.slug}` : `/log/${log.token}`} target="_blank" rel="noreferrer">Open page</a>
            <button type="button" className="cl-btn cl-btn-quiet" disabled={busy} onClick={() => act({ action: 'update', rotate_token: true })}>New private link</button>
          </div>
          <label className="cl-check">
            <input type="checkbox" checked={log.show_screenshots} disabled={busy} onChange={(e) => act({ action: 'update', show_screenshots: e.target.checked })} />
            Show before and after screenshots
          </label>

          {!log.verified && log.verification && (
            <div className="cl-row" style={{ marginTop: 16 }}>
              <small>Verify to list publicly</small>
              Add either record, then check. DNS can take a few minutes.
              <CopyCode label="DNS TXT record" text={`${log.verification.dns.name}  TXT  ${log.verification.dns.value}`} />
              <CopyCode label="Well-known file" text={`${log.verification.wellKnown.url}\n${log.verification.wellKnown.body}`} />
              <div className="cl-btns"><button type="button" className="cl-btn" disabled={busy} onClick={() => act({ action: 'verify' })}>Check now</button></div>
            </div>
          )}
          {log.verified && (
            <div className="cl-btns">
              <span className="cl-pill cl-pill-verified">&#10003; Domain verified</span>
              {log.listed
                ? <button type="button" className="cl-btn cl-btn-quiet" disabled={busy} onClick={() => act({ action: 'update', listed: false })}>Remove from public list</button>
                : <button type="button" className="cl-btn" disabled={busy} onClick={() => act({ action: 'update', listed: true, slug: log.suggested_slug })}>List publicly</button>}
            </div>
          )}
        </>
      )}

      <div className="cl-btns">
        {live
          ? <button type="button" className="cl-btn cl-btn-quiet" disabled={busy} onClick={() => act({ action: 'unpublish' })}>Unpublish</button>
          : <button type="button" className="cl-btn" disabled={busy} onClick={async () => {
              setBusy(true);
              const { data, error: err } = await call('/api/log/manage', { projectId: project.id });
              setBusy(false);
              if (err) setError(err); else onChange(data.log);
            }}>Publish again</button>}
        <button type="button" className="cl-btn cl-btn-quiet" disabled={busy} onClick={() => { if (window.confirm('Delete this changelog and its history?')) act({ action: 'delete' }); }}>Delete</button>
      </div>
      {error && <p className="cl-error" role="alert">{error}</p>}
    </section>
  );
}

export default function ManageView() {
  const { enabled, loading, user } = useAccount();
  const [projects, setProjects] = useState(null);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    const sb = supabase();
    const [{ data: p }, res] = await Promise.all([
      sb.from('projects').select('id, name, root_url').order('created_at', { ascending: false }),
      apiFetch('/api/log/manage'),
    ]);
    setProjects(p || []);
    if (res.ok) setLogs((await res.json()).logs || []);
  }, []);

  useEffect(() => { if (user) load().catch(() => setProjects([])); }, [user, load]);

  if (!enabled) return <p className="cl-note">Accounts are coming soon.</p>;
  if (loading) return <SkeletonPage label="Loading" lines={3} />;
  if (!user) {
    return (
      <div className="cl-note">
        <h2>Sign in to publish</h2>
        <button type="button" className="cl-btn" onClick={() => openPaywall('sign_in')}>Sign in</button>
      </div>
    );
  }
  if (!projects) return <SkeletonPage label="Loading your projects" lines={4} />;
  if (!projects.length) {
    return <EmptyState tone="purple" title="No projects yet" action={{ label: 'Start a project', href: '/dashboard#db-new' }}>Save a snapshot of a site to a project first, then publish its changelog here.</EmptyState>;
  }

  const byProject = new Map(logs.map((l) => [l.project_id, l]));
  const replace = (projectId, log) =>
    setLogs((all) => {
      const rest = all.filter((l) => l.project_id !== projectId);
      return log ? [...rest, log] : rest;
    });

  return (
    <>
      {projects.map((p) => {
        const log = byProject.get(p.id);
        if (log) return <LogCard key={p.id} project={p} log={log} onChange={(l) => replace(p.id, l)} />;
        return (
          <section className="cl-manage-card" key={p.id}>
            <h2>{p.name} <span className="cl-hex">{p.root_url}</span></h2>
            <div className="cl-btns">
              <button type="button" className="cl-btn" disabled={busy === p.id} onClick={async () => {
                setBusy(p.id); setError(null);
                const { data, error: err } = await call('/api/log/manage', { projectId: p.id });
                setBusy(null);
                if (err) setError(err); else replace(p.id, data.log);
              }}>Publish changelog</button>
            </div>
          </section>
        );
      })}
      {error && <p className="cl-error" role="alert">{error}</p>}
    </>
  );
}
