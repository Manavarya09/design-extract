'use client';

// The saved reports (Pro) for a project, or for the signed-in user's own checks.

import { useEffect, useState } from 'react';
import { vaultFetch } from '../../projects/vault-ui';
import { whenText } from './useFontReport';

export default function SavedReports({ projectId = null, current = null, refreshKey = 0, onOpen, autoOpen = false }) {
  const [state, setState] = useState({ reports: [], locked: false, loaded: false });
  const [opened, setOpened] = useState(false);

  // With autoOpen, the latest saved report opens by itself, so the tab shows a report rather than a list.
  useEffect(() => {
    if (!autoOpen || opened || current || !state.reports.length) return;
    setOpened(true);
    onOpen(state.reports[0].id);
  }, [autoOpen, opened, current, state.reports, onOpen]);

  useEffect(() => {
    let cancelled = false;
    vaultFetch(`/api/fonts${projectId ? `?project=${encodeURIComponent(projectId)}` : ''}`).then((res) => {
      if (cancelled) return;
      setState({ reports: res.body?.reports || [], locked: !!res.body?.locked, loaded: true });
    });
    return () => { cancelled = true; };
  }, [projectId, refreshKey]);

  if (!state.loaded) return null;
  if (state.locked) {
    return <p className="vt-note">Saved reports are part of <a href="/pricing">Pro</a>.</p>;
  }
  if (!state.reports.length) return <p className="vt-note">Reports you run are saved here, the latest 10.</p>;
  return (
    <section className="vt-card vt-tone-grey" aria-labelledby="ft-saved">
      <div className="vt-card-head"><h2 id="ft-saved">Saved reports</h2><p>Latest 10</p></div>
      <ul className="ft-files" style={{ gap: 8 }}>
        {state.reports.map((r) => (
          <li key={r.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" aria-current={current === r.id} onClick={() => onOpen(r.id)}>{whenText(r.created_at)}</button>
            <span>{r.host}: {r.summary?.families ?? 0} families, {r.summary?.needAttention ?? 0} to check</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
