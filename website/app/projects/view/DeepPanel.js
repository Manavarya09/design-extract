'use client';

// The deep-capture card on the project page. It shows only when the snapshot
// has a responsive interaction, edge-state or provenance capture saved with it.

import { useEffect, useState } from 'react';
import { vaultFetch } from '../vault-ui';
import ResponsivePanel from './ResponsivePanel';
import InteractionsPanel from './InteractionsPanel';
import EdgeStatesPanel from './EdgeStatesPanel';
import ProvenancePanel from './ProvenancePanel';
import './deep.css';

export default function DeepPanel({ snapshot }) {
  const id = snapshot?.id;
  const [state, setState] = useState({ status: 'loading', data: null });
  const [tab, setTab] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading', data: null });
    setTab(null);
    if (!id) return undefined;
    vaultFetch(`/api/vault/deep/${id}`).then((res) => {
      if (cancelled) return;
      if (res.ok) setState({ status: 'ready', data: res.body });
      else setState({ status: res.status === 404 ? 'none' : 'error', data: null });
    });
    return () => { cancelled = true; };
  }, [id]);

  if (state.status === 'none' || state.status === 'error' || !id) return null;
  if (state.status === 'loading') return <div className="vt-skeleton" aria-hidden />;

  const { data } = state;
  const tabs = [
    data.responsive && { id: 'responsive', label: 'Responsive' },
    data.interactions && { id: 'interactions', label: 'Interactions' },
    data.edgeStates && { id: 'edge', label: 'Edge states' },
    data.provenance && { id: 'provenance', label: 'Where it comes from' },
  ].filter(Boolean);
  if (!tabs.length) return null;
  const active = tab || tabs[0].id;

  return (
    <section className="vt-card vt-tone-purple dp-card" aria-labelledby="dp-title">
      <div className="vt-card-head">
        <h2 id="dp-title" style={{ color: 'var(--navy)' }}>Deep capture</h2>
        <p style={{ color: 'var(--navy)', opacity: 0.7 }}>Saved with this snapshot</p>
      </div>
      {tabs.length > 1 && (
        <div className="dp-switch dp-switch-top" role="tablist" aria-label="Deep capture">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={active === t.id} className="dp-seg" onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>
      )}
      <div className="dp-body">
        {active === 'responsive' && data.responsive && <ResponsivePanel snapshotId={id} data={{ ...data.responsive, available: data.available }} />}
        {active === 'interactions' && data.interactions && <InteractionsPanel snapshotId={id} data={{ ...data.interactions, available: data.available }} />}
        {active === 'edge' && data.edgeStates && <EdgeStatesPanel snapshotId={id} data={{ ...data.edgeStates, available: data.available }} />}
        {active === 'provenance' && data.provenance && <ProvenancePanel data={data.provenance} />}
      </div>
    </section>
  );
}
