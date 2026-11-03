'use client';

// Small pieces of the Brand Guard page: copy buttons, code blocks, score
// tiles, the drift chart and the step header.

import { useState } from 'react';

export function CopyButton({ text, label = 'Copy', className = 'vt-btn vt-btn-quiet vt-btn-sm' }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch { /* clipboard blocked: the text is still selectable */ }
  }
  return <button type="button" className={className} onClick={copy} aria-live="polite">{done ? 'Copied' : label}</button>;
}

export function CodeBlock({ text, file, copyLabel = 'Copy' }) {
  return (
    <div className="gd-code">
      <div className="gd-code-head">
        <span>{file || 'Run in your terminal'}</span>
        <CopyButton text={text} label={copyLabel} className="gd-copy" />
      </div>
      <pre tabIndex={0}><code>{text}</code></pre>
    </div>
  );
}

export function ScoreTile({ label, value, sub, tone = 'purple', suffix = '/100' }) {
  return (
    <div className={`gd-tile vt-tone-${tone}`}>
      <span className="gd-tile-label">{label}</span>
      <span className="gd-tile-num">{value ?? '–'}{value != null && suffix ? <small>{suffix}</small> : null}</span>
      {sub ? <p>{sub}</p> : null}
    </div>
  );
}

export function Meter({ used = 0, limit = 0 }) {
  const pct = limit ? Math.min(100, Math.round((100 * used) / limit)) : 0;
  return <div className="gd-meter" role="img" aria-label={`${used} of ${limit} used`}><i style={{ width: `${pct}%` }} /></div>;
}

// Two lines over 30 days: repos (PR checks) and the live site. Days without a reading are joined over.
export function DriftChart({ series = [] }) {
  const W = 640;
  const H = 200;
  const pad = { l: 34, r: 12, t: 12, b: 26 };
  const n = Math.max(series.length, 2);
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (n - 1);
  const lo = 50;
  const y = (v) => pad.t + ((100 - v) * (H - pad.t - pad.b)) / (100 - lo);
  const path = (key) => {
    let d = '';
    let pen = false;
    series.forEach((p, i) => {
      const v = p[key];
      if (v == null) return; // days without a reading are skipped, the line joins the readings
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(Math.max(lo, v)).toFixed(1)} `;
      pen = true;
    });
    return d.trim();
  };
  // Points too, so a single reading between gaps is still visible.
  const dots = (key) => series.map((p, i) => (p[key] == null ? null : <circle key={`${key}${i}`} cx={x(i)} cy={y(Math.max(lo, p[key]))} r="3" className={`gd-dot-${key}`} />));
  const has = series.some((p) => p.repos != null || p.site != null);
  return (
    <figure className="gd-chart">
      <div className="gd-legend" aria-hidden>
        <span><i className="gd-key-repos" /> Pull requests</span>
        <span><i className="gd-key-site" /> Live site</span>
      </div>
      {has ? (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Brand score over the last 30 days">
          {[100, 90, 80, 70, 60, 50].map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="gd-grid" />
              <text x={pad.l - 8} y={y(v) + 4} className="gd-axis" textAnchor="end">{v}</text>
            </g>
          ))}
          {series.length > 1 && [0, Math.floor((series.length - 1) / 2), series.length - 1].map((i) => (
            <text key={i} x={x(i)} y={H - 6} className="gd-axis" textAnchor={i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'}>{series[i].day.slice(5)}</text>
          ))}
          <path d={path('repos')} className="gd-line-repos" />
          <path d={path('site')} className="gd-line-site" />
          {dots('repos')}
          {dots('site')}
        </svg>
      ) : (
        <p className="gd-empty-chart">No scores yet. They appear after the first pull request check or monitor run.</p>
      )}
    </figure>
  );
}

export function Step({ n, done, title, children, id }) {
  return (
    <section className={`gd-step${done ? ' gd-step-done' : ''}`} aria-labelledby={`gd-step-${id}`}>
      <header className="gd-step-head">
        <span className="gd-step-n" aria-hidden>{done ? '✓' : n}</span>
        <h3 id={`gd-step-${id}`}>{title}<span className="gd-sr">{done ? ' (done)' : ''}</span></h3>
      </header>
      {children}
    </section>
  );
}

export function Swatch({ hex, label }) {
  return <span className="gd-swatch" style={{ background: hex }} title={label ? `${label} ${hex}` : hex} />;
}

export const when = (iso) => {
  if (!iso) return '';
  const d = Math.round((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};
