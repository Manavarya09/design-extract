'use client';

// One change in the timeline: date and severity, headline, before/after
// swatches, type and spacing rows, and a details drawer.

import { useState } from 'react';
import { apiUrl, fullDate } from '../../lib/changelog/client.js';
import './log.css';

function Chip({ hex }) {
  return hex
    ? <span className="cl-chip" style={{ background: hex }} aria-hidden="true" />
    : <span className="cl-chip cl-chip-empty" aria-hidden="true" />;
}

function Swatch({ row }) {
  const added = row.kind === 'added';
  const removed = row.kind === 'removed';
  const desc = added ? `${row.label} added ${row.to}` : removed ? `${row.label} removed ${row.from}` : `${row.label} from ${row.from} to ${row.to}`;
  return (
    <span className="cl-sw" role="img" aria-label={desc}>
      {!added && <Chip hex={row.from} />}
      {!added && !removed && <span className="cl-arrow" aria-hidden="true">&rarr;</span>}
      {!removed && <Chip hex={row.to} />}
      <span className="cl-hex">{removed ? row.from : row.to}</span>
      <span className="cl-lbl">{row.label}{typeof row.deltaE === 'number' ? ` · ΔE ${row.deltaE}` : ''}</span>
    </span>
  );
}

function Rows({ title, rows }) {
  return rows.map((r, i) => (
    <div className="cl-row" key={`${title}-${i}`}>
      <small>{title}</small>
      {r.kind === 'changed' && r.from && r.to
        ? <><b>{r.label}</b>: {r.from} <span className="cl-arrow">&rarr;</span> {r.to}</>
        : r.text}
    </div>
  ));
}

function Shot({ src, caption }) {
  const [gone, setGone] = useState(false);
  return (
    <figure className="cl-shot">
      {gone
        ? <div className="cl-expired">Screenshot expired</div>
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={src} alt={caption} loading="lazy" onError={() => setGone(true)} />}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default function Entry({ entry, log, refId }) {
  const p = entry.payload || {};
  const colors = (p.color || []).filter((c) => c.from || c.to).slice(0, 6);
  const type = (p.type || []).slice(0, 4);
  const spacing = (p.spacing || []).slice(0, 4);
  const hasShots = log.show_screenshots && p.shots?.from && p.shots?.to;

  return (
    <li className="cl-item" id={`e-${entry.id}`} data-sev={entry.severity}>
      <span className="cl-dot" aria-hidden="true" />
      <article className="cl-card">
        <div className="cl-meta">
          <time className="cl-date" dateTime={entry.occurred_at}>{fullDate(entry.occurred_at)}</time>
          <span className={`cl-sev cl-sev-${entry.severity}`}>{entry.severity}</span>
          {entry.score != null && <span className="cl-score">drift {Number(entry.score)} / 100</span>}
        </div>
        <h2 className="cl-headline">{entry.headline}</h2>

        {colors.length > 0 && <div className="cl-swatches">{colors.map((c, i) => <Swatch row={c} key={i} />)}</div>}
        {(type.length > 0 || spacing.length > 0) && (
          <div className="cl-rows">
            <Rows title="Type" rows={type} />
            <Rows title="Spacing" rows={spacing} />
          </div>
        )}

        {(p.sentences?.length > 1 || hasShots) && (
          <details className="cl-details">
            <summary className="cl-sum">Details</summary>
            {p.sentences?.length > 0 && (
              <ul className="cl-list">{p.sentences.map((s, i) => <li key={i}>{s}</li>)}</ul>
            )}
            {hasShots && (
              <div className="cl-shots">
                <Shot src={apiUrl(`/api/log/${refId}/shot/${entry.id}/before`)} caption="Before" />
                <Shot src={apiUrl(`/api/log/${refId}/shot/${entry.id}/after`)} caption="After" />
              </div>
            )}
          </details>
        )}
      </article>
    </li>
  );
}
