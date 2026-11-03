'use client';

import { useEffect, useState } from 'react';
import { ErrorNote, Gate, Swatch, vaultFetch, useVaultData } from './vault-ui';
import { formatWhen, hostOf, paletteOf } from '../../lib/vault/view.js';
import { useCurrentWorkspaceId } from '../components/workspace/useWorkspaces';
import { forProjectHref, navItem } from '../../lib/app-nav.js';

const TONES = ['vt-tone-purple', 'vt-tone-lime', 'vt-tone-grey', ''];

export function projectHref(id) {
  return `/projects/view?id=${encodeURIComponent(id)}`;
}

// Enter a site, make a project for it, and read it once so the first
// snapshot is there when the project opens.
function StartForm({ limits, onCreated, compact, workspaceId }) {
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [opened, setOpened] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setOpened(null);
    const root_url = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;

    setBusy('Creating the project');
    const made = await vaultFetch('/api/vault/projects', { method: 'POST', body: JSON.stringify({ root_url, ...(workspaceId && { workspace_id: workspaceId }) }) });
    if (!made.ok) {
      setBusy(null);
      setError(made.body);
      return;
    }
    setBusy('Reading the site. This takes about 20 seconds');
    const run = await vaultFetch(`/api/vault/projects/${made.body.id}/rerun`, { method: 'POST', body: '{}' });
    setBusy(null);
    if (!run.ok) {
      setError(run.body);
      setOpened(made.body.id);
      return;
    }
    onCreated(made.body.id);
  };

  const full = limits && limits.projects >= limits.max_projects;
  return (
    <form className="vt-form" onSubmit={submit} aria-busy={!!busy}>
      <label className="sr-only" htmlFor={compact ? 'vt-url-2' : 'vt-url'} style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Site address</label>
      <input
        id={compact ? 'vt-url-2' : 'vt-url'}
        className="vt-input"
        type="text"
        inputMode="url"
        autoComplete="off"
        placeholder="stripe.com"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        disabled={!!busy}
        required
      />
      <button type="submit" className={`vt-btn ${compact ? '' : 'vt-btn-navy'}`} disabled={!!busy || full}>
        {busy ? 'Working…' : 'Start a project'}
      </button>
      {busy && <p className="vt-limit" role="status" style={{ flexBasis: '100%', margin: 0 }}>{busy}.</p>}
      {full && <p className="vt-limit" style={{ flexBasis: '100%', margin: 0 }}>You are using all {limits.max_projects} projects on your plan. <a href="/pricing">See plans</a>.</p>}
      {error && (
        <div style={{ flexBasis: '100%' }}>
          <ErrorNote error={error.error} code={error.code} />
          {opened && <p className="vt-note"><a className="vt-link" href={projectHref(opened)}>Open the project anyway</a></p>}
        </div>
      )}
    </form>
  );
}

function ProjectCard({ project, tone, tool }) {
  const colors = paletteOf(project.latest?.roles ? { roles: project.latest.roles } : null, 8);
  const host = hostOf(project.root_url);
  return (
    <a href={(tool && forProjectHref(tool, project.id)) || projectHref(project.id)} className={`vt-project ${tone}`} style={tone ? undefined : { background: 'var(--surface)' }}>
      <div className="vt-strip" aria-hidden={colors.length > 0}>
        {colors.length
          ? colors.map((c) => <span key={c.hex} style={{ background: c.hex }} title={c.hex} />)
          : <span className="vt-strip-empty">No snapshot yet</span>}
      </div>
      <div style={{ minWidth: 0 }}>
        <h3 className="vt-clip">{project.name}</h3>
        <p className="vt-meta vt-clip" style={{ margin: 0 }}>{host}</p>
      </div>
      <div className="vt-project-foot">
        <span className="vt-count">{project.snapshot_count} {project.snapshot_count === 1 ? 'snapshot' : 'snapshots'}</span>
        <span className="vt-meta">{project.latest ? formatWhen(project.latest.created_at) : 'Not read yet'}</span>
      </div>
    </a>
  );
}

export default function ProjectsView() {
  const wsId = useCurrentWorkspaceId();
  const { gate, status, data, error, code, refetch } = useVaultData(
    wsId === undefined ? null : `/api/vault/projects${wsId ? `?workspace=${encodeURIComponent(wsId)}` : ''}`,
  );
  const viewer = data?.workspace?.role === 'viewer';
  // Opened from a project tool in the sidebar (?for=kit): each card opens that tool.
  const [tool, setTool] = useState(null);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('for');
    setTool(navItem(t)?.project ? t : null);
  }, []);
  const open = (id) => { window.location.href = projectHref(id); };

  return (
    <>
      <div className="vt-head">
        <div>
          <h1 className="vt-title">Your <strong>projects</strong></h1>
          <p className="vt-sub">Every version of a site&apos;s design system, saved. Pick two and see what moved.</p>
        </div>
        <a className="vt-btn vt-btn-quiet vt-btn-sm" href="/projects/history">Time Machine</a>
        {status === 'ready' && data.projects.length > 0 && (
          <span className="vt-count" style={{ background: 'var(--surface)' }}>
            {data.projects.length}{data.limits ? ` of ${data.limits.max_projects}` : ''} projects
          </span>
        )}
      </div>

      {tool && (
        <p className="vt-banner" role="status" style={{ margin: '0 0 16px', padding: '12px 16px', borderRadius: 14, background: 'var(--purple-tint)', color: 'var(--navy)', fontSize: 14 }}>
          Choose a project to open its {navItem(tool).label}. <a href="/projects" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Just show projects</a>
        </p>
      )}
      <Gate gate={gate} />

      {!gate && status === 'loading' && (
        <div className="vt-grid" aria-hidden><div className="vt-skeleton" /><div className="vt-skeleton" /><div className="vt-skeleton" /></div>
      )}
      {!gate && status === 'error' && (
        <>
          <ErrorNote error={error} code={code} />
          <p><button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={refetch}>Try again</button></p>
        </>
      )}

      {!gate && status === 'ready' && data.projects.length === 0 && (
        <div className="vt-empty vt-tone-purple">
          <h2>Start with a site you care about</h2>
          <p>
            We read its colours, type and spacing and save them as the first snapshot. Come back later, read it
            again, and designlang shows you exactly what changed.
          </p>
          {viewer
            ? <p className="vt-limit">You can read this workspace&apos;s projects. Editors and above start new ones.</p>
            : <><StartForm limits={data.limits} onCreated={open} workspaceId={wsId} /><p className="vt-limit">Reading a site uses one credit.</p></>}
        </div>
      )}

      {!gate && status === 'ready' && data.projects.length > 0 && (
        <>
          <div className="vt-grid">
            {data.projects.map((p, i) => <ProjectCard key={p.id} project={p} tone={TONES[i % TONES.length]} tool={tool} />)}
          </div>
          {!viewer && (
            <section className="vt-card vt-tone-lime" style={{ marginTop: 18 }} aria-labelledby="vt-new">
              <div className="vt-card-head"><h2 id="vt-new" style={{ color: 'var(--navy)' }}>Add another site</h2></div>
              <StartForm limits={data.limits} onCreated={open} compact workspaceId={wsId} />
            </section>
          )}
        </>
      )}
    </>
  );
}
