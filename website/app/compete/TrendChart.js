'use client';

// A small inline SVG line chart for the trend cards: a few lines on one scale,
// a legend, and the same numbers as a table for anyone who wants them (and for
// screen readers). No chart library; the geometry comes from lib/compete/charts.js.

import { describeSeries, formatValue, multiLine } from '../../lib/compete/charts.js';

const W = 560;
const H = 180;

// Palette-safe line colours with a dash pattern each, so lines stay apart without colour.
export const LINE_STYLES = [
  { color: '#1b1d3a', dash: '' },
  { color: '#8a4fe0', dash: '' },
  { color: '#5f7f00', dash: '' },
  { color: '#5b5f7a', dash: '7 5' },
  { color: '#a66ef0', dash: '2 5' },
];

export default function TrendChart({ id, title, hint, series, weeks, domain = null, unit = '' }) {
  const geometry = multiLine(series.map((s) => ({ id: s.id, values: s.values })), { w: W, h: H, pad: 10, domain });
  const hasData = geometry.lines.some((l) => l.dots.length > 0);
  const labelIdx = [0, Math.floor((weeks.length - 1) / 2), weeks.length - 1].filter((v, i, a) => a.indexOf(v) === i);
  const x = (i) => (weeks.length <= 1 ? W / 2 : 10 + (i * (W - 20)) / (weeks.length - 1));
  const summary = series.map((s) => describeSeries(s.label, s.values, unit)).join(' ');

  return (
    <section className="vt-card cp-chart" aria-labelledby={`${id}-h`}>
      <div className="vt-card-head">
        <h2 id={`${id}-h`}>{title}</h2>
        {hint && <p>{hint}</p>}
      </div>

      {!hasData ? (
        <p className="vt-note">No readings yet. This fills in after the first weekly checks.</p>
      ) : (
        <>
          <svg className="cp-svg" viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-labelledby={`${id}-t ${id}-d`} preserveAspectRatio="xMidYMid meet">
            <title id={`${id}-t`}>{title}</title>
            <desc id={`${id}-d`}>{summary}</desc>
            {geometry.ticks.map((t) => (
              <g key={t.v}>
                <line x1="10" x2={W - 10} y1={t.y} y2={t.y} className="cp-grid" />
                <text x="12" y={t.y - 4} className="cp-tick">{t.v}{unit}</text>
              </g>
            ))}
            {geometry.lines.map((line, i) => {
              const st = series[i].style || LINE_STYLES[i % LINE_STYLES.length];
              return (
                <g key={line.id}>
                  <path d={line.d} fill="none" stroke={st.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={st.dash || undefined} />
                  {line.dots.map((d) => (
                    <circle key={d.i} cx={d.x} cy={d.y} r={d === line.last ? 4.5 : 3} fill={d === line.last ? st.color : '#fff'} stroke={st.color} strokeWidth="2">
                      <title>{`${series[i].label}, week of ${weeks[d.i].label}: ${formatValue(d.v)}${unit}`}</title>
                    </circle>
                  ))}
                </g>
              );
            })}
            {labelIdx.map((i) => (
              <text key={i} x={Math.min(Math.max(x(i), 22), W - 22)} y={H + 16} textAnchor="middle" className="cp-xlabel">{weeks[i].label}</text>
            ))}
          </svg>

          <ul className="cp-legend" aria-label="Legend">
            {series.map((s, i) => {
              const st = s.style || LINE_STYLES[i % LINE_STYLES.length];
              const last = geometry.lines[i].last;
              return (
                <li key={s.id}>
                  <svg width="26" height="10" aria-hidden="true"><line x1="1" x2="25" y1="5" y2="5" stroke={st.color} strokeWidth="3" strokeLinecap="round" strokeDasharray={st.dash || undefined} /></svg>
                  <span className="cp-legend-name">{s.label}</span>
                  <b>{last ? `${formatValue(last.v)}${unit}` : 'no data'}</b>
                </li>
              );
            })}
          </ul>

          <details className="cp-table">
            <summary>View as a table</summary>
            <div className="cp-table-scroll">
              <table>
                <thead>
                  <tr><th scope="col">Week of</th>{series.map((s) => <th scope="col" key={s.id}>{s.label}</th>)}</tr>
                </thead>
                <tbody>
                  {weeks.map((w, wi) => (
                    <tr key={w.end}>
                      <th scope="row">{w.label}</th>
                      {series.map((s) => <td key={s.id}>{s.values[wi] == null ? '–' : `${formatValue(s.values[wi])}${unit}`}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
