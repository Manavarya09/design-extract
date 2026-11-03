'use client';

// The Fonts tab of a project: read the project's site for its fonts, see the
// report, and open earlier saved ones.

import { useState } from 'react';
import { ErrorNote } from '../vault-ui';
import FontReport from '../../components/fonts/FontReport';
import SavedReports from '../../components/fonts/SavedReports';
import useFontReport from '../../components/fonts/useFontReport';

export default function FontsPanel({ projectId, canEdit }) {
  const { status, report, error, code, saved, run, open } = useFontReport();
  const [tick, setTick] = useState(0);

  const check = async () => {
    const out = await run({ project_id: projectId });
    if (out?.saved) setTick((t) => t + 1);
  };

  return (
    <div className="vt-stack" id="fonts-panel" role="tabpanel" aria-label="Fonts">
      <section className="vt-card vt-tone-purple" aria-labelledby="ft-intro">
        <div className="vt-card-head">
          <h2 id="ft-intro" style={{ color: 'var(--navy)' }}>Fonts on this site</h2>
        </div>
        <p style={{ margin: '0 0 16px', color: 'var(--navy)', maxWidth: '60ch' }}>
          Who serves each font, what its file says it is, its licence, and the closest free alternatives with CSS that swaps them in without layout shift.
        </p>
        {canEdit
          ? (
            <button type="button" className="vt-btn vt-btn-navy" onClick={check} disabled={status === 'running'}>
              {status === 'running' ? 'Reading the site…' : 'Check fonts (1 credit)'}
            </button>
          )
          : <p className="vt-note" style={{ color: 'var(--navy)' }}>An editor can run the check. You can open saved reports below.</p>}
        {status === 'running' && <p className="vt-note" role="status" style={{ color: 'var(--navy)' }}>Reading the page and its font files. This takes about 20 seconds.</p>}
      </section>
      {status === 'error' && <ErrorNote error={error} code={code} />}
      {status === 'ready' && report && <FontReport report={report} />}
      <SavedReports projectId={projectId} current={saved} refreshKey={tick} onOpen={open} autoOpen={status === 'idle'} />
    </div>
  );
}
