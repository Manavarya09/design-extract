'use client';

import { useEffect, useState } from 'react';
import { Gate, ErrorNote, useVaultData } from '../projects/vault-ui';
import { hostOf } from '../../lib/vault/view.js';
import AssistantPanel from '../components/assistant/AssistantPanel';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The project id is read in the browser (?project=) so the page stays a static
// export. Without one, the user's projects are listed to pick from.
export default function AssistantView() {
  const [projectId, setProjectId] = useState(undefined);
  const { gate, status, data, error, code } = useVaultData('/api/vault/projects');

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('project') || '';
    setProjectId(UUID.test(id) ? id : null);
  }, []);

  const project = data?.projects?.find((p) => p.id === projectId);

  return (
    <>
      <div className="vt-head">
        <div>
          <h1 className="vt-title">Design <strong>assistant</strong></h1>
          <p className="vt-sub">
            {project ? `Asking about ${project.name} (${hostOf(project.root_url)}).` : 'Ask questions about a saved design system, or generate a component that uses its tokens.'}
          </p>
        </div>
      </div>

      <Gate gate={gate} what="the assistant" />
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {!gate && (status === 'loading' || status === 'idle' || projectId === undefined) && <div className="vt-skeleton" aria-hidden />}

      {!gate && status === 'ready' && projectId && project && <AssistantPanel projectId={projectId} />}

      {!gate && status === 'ready' && projectId !== undefined && !project && (
        data.projects.length === 0 ? (
          <div className="vt-empty vt-tone-purple">
            <h2>Save a project first</h2>
            <p>The assistant answers from a saved snapshot. <a className="vt-link" href="/projects">Start a project</a>, then come back.</p>
          </div>
        ) : (
          <>
            {projectId && <p className="vt-note">That project was not found. Pick one of yours:</p>}
            <div className="vt-grid">
              {data.projects.map((p) => (
                <a key={p.id} href={`/assistant?project=${encodeURIComponent(p.id)}`} className="vt-project" style={{ background: 'var(--surface)' }}>
                  <div style={{ minWidth: 0 }}>
                    <h3 className="vt-clip">{p.name}</h3>
                    <p className="vt-meta vt-clip" style={{ margin: 0 }}>{hostOf(p.root_url)}</p>
                  </div>
                  <span className="vt-count">{p.snapshot_count} {p.snapshot_count === 1 ? 'snapshot' : 'snapshots'}</span>
                </a>
              ))}
            </div>
          </>
        )
      )}
    </>
  );
}
