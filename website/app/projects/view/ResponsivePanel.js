'use client';

// Breakpoint switcher: the page at 390, 834 and 1440 (one at a time or side by
// side), what changed on the way down to each width, the numbers for that
// width, and the responsive tokens ready to copy.

import { useState } from 'react';
import { deltasFor, metricsFor } from '../../../lib/deep-view.js';
import { useBlobUrl, CopyButton } from './deep-hooks';

const MODES = [
  { id: 'mobile', label: 'Mobile', width: 390 },
  { id: 'tablet', label: 'Tablet', width: 834 },
  { id: 'desktop', label: 'Desktop', width: 1440 },
];

function Shot({ snapshotId, file, mode, expiredNote }) {
  const { src, state } = useBlobUrl(file ? `/api/vault/deep/${snapshotId}?f=${encodeURIComponent(file)}` : null);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="dp-shot" src={src} alt={`The page at ${mode.width} pixels wide`} />;
  }
  return (
    <div className="vt-shot-empty">
      {state === 'loading' ? 'Loading screenshot…' : (expiredNote || 'This screenshot is not available.')}
    </div>
  );
}

function Deltas({ deltas, empty }) {
  if (!deltas.length) return <p className="vt-note">{empty}</p>;
  return (
    <ul className="dp-deltas">
      {deltas.map((d, i) => (
        <li key={`${d.id}-${d.mode}-${i}`}>
          <span className={`vt-chip dp-area dp-area-${d.area}`}>{d.area}</span>
          <span className="dp-delta-text">{d.text}</span>
        </li>
      ))}
    </ul>
  );
}

function TokenCode({ title, code, id }) {
  return (
    <details className="dp-code">
      <summary>{title}</summary>
      <div className="dp-code-bar"><CopyButton text={code} id={id} /></div>
      <pre><code>{code}</code></pre>
    </details>
  );
}

export default function ResponsivePanel({ snapshotId, data }) {
  const [mode, setMode] = useState('mobile');
  const side = mode === 'side';
  const shots = data.screenshots || {};
  const avail = data.available || {};
  const current = MODES.find((m) => m.id === mode);
  const deltas = deltasFor(data.deltas, side ? 'all' : mode);
  const metrics = side ? [] : metricsFor(data.measures?.[mode]);
  const tw = data.tokens?.tailwind;
  const dtcg = data.tokens?.dtcg ? JSON.stringify(data.tokens.dtcg, null, 2) : '';
  const fileFor = (id) => (shots[id] && avail[shots[id]] !== false ? shots[id] : null);

  return (
    <div className="dp-stack">
      <div className="dp-switch" role="tablist" aria-label="Breakpoint">
        {MODES.map((m) => (
          <button key={m.id} type="button" role="tab" aria-selected={mode === m.id} className="dp-seg" onClick={() => setMode(m.id)}>
            {m.label} <span>{m.width}</span>
          </button>
        ))}
        <button type="button" role="tab" aria-selected={side} className="dp-seg" onClick={() => setMode('side')}>Side by side</button>
      </div>

      <p className="dp-summary">{data.summary}</p>

      {side ? (
        <div className="dp-side">
          {MODES.map((m) => (
            <figure key={m.id}>
              <figcaption>{m.label} {m.width}</figcaption>
              <Shot snapshotId={snapshotId} file={fileFor(m.id)} mode={m} expiredNote="Not captured, or expired." />
            </figure>
          ))}
        </div>
      ) : (
        <div className="dp-one">
          <div className="dp-frame" data-mode={mode}>
            <Shot snapshotId={snapshotId} file={fileFor(mode)} mode={current} expiredNote="Not captured, or expired." />
          </div>
          <div className="dp-facts">
            <h3>At {current.width}px</h3>
            {metrics.length ? (
              <div className="vt-stats">
                {metrics.map((m) => <div className="vt-stat" key={m.label}><strong>{m.value}</strong>{m.label}</div>)}
              </div>
            ) : <p className="vt-note">No readings at this width.</p>}
          </div>
        </div>
      )}

      <section aria-label="What changes">
        <h3 className="dp-h3">{side ? 'Everything that changes' : (mode === 'desktop' ? 'Desktop is the base' : `What changes on the way to ${current.width}px`)}</h3>
        {mode === 'desktop' && !side
          ? <p className="vt-note">Desktop values are the default. Switch to tablet or mobile to see what each width changes.</p>
          : <Deltas deltas={deltas} empty="Nothing in type, layout or spacing changes at this width." />}
      </section>

      {(dtcg || tw) && (
        <section aria-label="Responsive tokens">
          <h3 className="dp-h3">Responsive tokens</h3>
          {dtcg && <TokenCode title="DTCG with modes (mobile, tablet, desktop)" code={dtcg} id="dtcg" />}
          {tw?.config && <TokenCode title="Tailwind responsive config" code={tw.config} id="tw-config" />}
          {tw?.css && <TokenCode title="Tailwind v4 CSS" code={tw.css} id="tw-css" />}
        </section>
      )}
      {data.errors?.length ? <p className="vt-note">Some widths could not be read: {data.errors.map((e) => e.device).join(', ')}.</p> : null}
    </div>
  );
}
