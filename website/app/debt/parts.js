'use client';

// Shared pieces of the Design Debt pages: the score dial, the breakdown bento,
// the coverage bars, the before/after consolidation preview, the hotspots and
// the trend chart. Everything is plain HTML and SVG with text alternatives.

import { useId } from 'react';
import { Swatch } from '../projects/vault-ui';
import { isHex } from '../../lib/vault/view.js';
import {
  CATEGORY_LABELS, PART_HELP, PART_LABELS, barPct, deltaText, describeScore, dial, gradeTone, trend,
} from '../../lib/debt/view.js';
import { formatWhen } from '../../lib/vault/view.js';
import './debt.css';

const hexOf = (v) => String(v || '').split('/')[0];
const n = (v) => (typeof v === 'number' ? v.toLocaleString('en-US') : v);
const sentence = (t) => { const s = String(t || '').trim(); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[.!?]$/.test(s) ? '' : '.'}` : ''; };

export function ScoreDial({ score, grade, size = 'lg', label }) {
  const d = dial(score);
  const id = useId();
  return (
    <div className={`db-dial db-dial-${size} db-tone-${gradeTone(grade)}`}>
      <svg viewBox="0 0 200 200" role="img" aria-labelledby={id}>
        <title id={id}>{label || describeScore(score, grade)}</title>
        <circle className="db-dial-track" cx="100" cy="100" r="80" strokeDasharray={d.track} transform={`rotate(${d.rotate} 100 100)`} />
        <circle className="db-dial-fill" cx="100" cy="100" r="80" strokeDasharray={d.fill} transform={`rotate(${d.rotate} 100 100)`} />
      </svg>
      <div className="db-dial-text" aria-hidden>
        <strong>{score ?? '–'}</strong>
        <span>{score == null ? 'no score' : 'out of 100'}</span>
      </div>
    </div>
  );
}

export function GradeChip({ grade }) {
  return <span className={`db-grade db-tone-${gradeTone(grade)}`} aria-label={`Grade ${grade}`}>{grade}</span>;
}

const PART_TONE = { coverage: 'vt-tone-lime', duplication: '', specificity: 'vt-tone-grey', variables: 'vt-tone-purple' };

export function Breakdown({ parts, variablesScored = true }) {
  return (
    <div className="dd-parts" role="list" aria-label="Score breakdown">
      {Object.entries(PART_LABELS).map(([k, label]) => {
        const v = parts?.[k];
        return (
          <div key={k} role="listitem" className={`db-tile vt-card ${PART_TONE[k]}`}>
            <span className="db-tile-label">{label}</span>
            <strong className="db-tile-num">{v == null ? 'n/a' : v}</strong>
            <div className="dd-gauge" aria-hidden><i style={{ width: `${v == null ? 0 : v}%` }} /></div>
            <p>{v == null && k === 'variables'
              ? (variablesScored ? 'This CSS defines no variables.' : 'Not scored for a single page: a page uses only part of a design system.')
              : PART_HELP[k]}</p>
          </div>
        );
      })}
    </div>
  );
}

export function Coverage({ categories }) {
  return (
    <section className="vt-card" aria-labelledby="db-cov-h">
      <div className="vt-card-head"><h2 id="db-cov-h">Token coverage</h2><p>Tokenised means a var() or a Sass or Less variable.</p></div>
      <ul className="db-bars">
        {Object.entries(CATEGORY_LABELS).map(([k, label]) => {
          const c = categories?.[k];
          if (!c) return null;
          const total = c.tokenised + c.hardcoded;
          return (
            <li key={k}>
              <div className="db-bar-top">
                <span>{label}</span>
                <span>{c.coverage == null ? 'none used' : `${c.coverage}%`}</span>
              </div>
              <div className="dd-gauge dd-gauge-lg" role="progressbar" aria-label={`${label} token coverage`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(c.coverage ?? 0)}>
                <i style={{ width: `${barPct(c.coverage)}%` }} />
              </div>
              <p className="vt-meta">{n(c.tokenised)} of {n(total)} tokenised &middot; {n(c.distinct)} distinct hardcoded values, {n(c.afterMerge)} after merging</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Value({ v }) {
  const hex = hexOf(v);
  return isHex(hex) ? (
    <span className="db-val"><Swatch hex={hex} size="sm" /><code>{v}</code></span>
  ) : <span className="db-val"><code>{v}</code></span>;
}

export function PlanItem({ item }) {
  return (
    <details className="db-plan-item">
      <summary>
        <span className="db-rank" aria-hidden>{item.rank}</span>
        <span className="db-plan-title">{item.title}</span>
        {item.gain > 0 && <span className="db-gain">+{item.gain} points</span>}
        {!item.auto && <span className="vt-chip vt-chip-kind">by hand</span>}
      </summary>
      <div className="db-ba">
        <div>
          <h3>Before</h3>
          <ul>
            {item.from.slice(0, 12).map((f, i) => (
              <li key={`${f.value}-${i}`}><Value v={f.value} />{f.uses ? <span className="vt-meta">{n(f.uses)} use{f.uses === 1 ? '' : 's'}</span> : null}</li>
            ))}
            {item.from.length > 12 && <li className="vt-meta">and {item.from.length - 12} more</li>}
          </ul>
        </div>
        <div aria-hidden className="db-arrow">&rarr;</div>
        <div>
          <h3>After</h3>
          {item.to.length ? (
            <ul>
              {item.to.slice(0, 8).map((t, i) => (
                <li key={`${t.value}-${i}`}>
                  <Value v={t.value} />
                  <span className="vt-meta">{t.token ? <code>{t.token}</code> : 'a new token'}{t.isNew ? ' (new)' : ' (exists)'} &middot; {n(t.uses)} uses{t.replaces > 1 ? `, ${t.replaces} values` : ''}</span>
                </li>
              ))}
            </ul>
          ) : <p className="vt-meta">{item.category === 'variables' ? 'Deleted.' : 'Fewer, flatter rules.'}</p>}
        </div>
      </div>
    </details>
  );
}

export function Plan({ plan, projected, score }) {
  if (!plan?.length) {
    return (
      <section className="vt-card vt-tone-lime" aria-labelledby="db-plan-h">
        <div className="vt-card-head"><h2 id="db-plan-h" style={{ color: 'var(--navy)' }}>Consolidation plan</h2></div>
        <p style={{ margin: 0, color: 'var(--navy)' }}>Nothing to consolidate. This stylesheet is in good shape.</p>
      </section>
    );
  }
  return (
    <section className="vt-card" aria-labelledby="db-plan-h">
      <div className="vt-card-head">
        <h2 id="db-plan-h">Consolidation plan</h2>
        {projected?.score != null && projected.score > score && <p>Doing the automatic items projects {projected.score} ({projected.grade})</p>}
      </div>
      <div className="db-plan">
        {plan.map((p) => <PlanItem key={p.id} item={p} />)}
      </div>
    </section>
  );
}

export function Hotspots({ report }) {
  const imp = report.hotspots?.important || [];
  const spec = report.hotspots?.specificity || [];
  const unused = report.variables?.unused || [];
  return (
    <section className="vt-card" aria-labelledby="db-hot-h">
      <div className="vt-card-head">
        <h2 id="db-hot-h">Hotspots</h2>
        <p>
          {n(report.specificity.important)} !important{report.specificity.utilityImportant ? ` (+${n(report.specificity.utilityImportant)} in utility classes, not counted)` : ''}
          {' '}&middot; {n(report.specificity.high)} heavy selectors
          {report.variables.defined > 0 ? <> &middot; {n(report.variables.unusedCount)} of {n(report.variables.defined)} variables {report.variables.scored === false ? 'not referenced by this page' : 'unused'}</> : <> &middot; no CSS variables</>}
        </p>
      </div>
      <div className="db-hot">
        <div>
          <h3>!important</h3>
          {imp.length ? <ul>{imp.slice(0, 6).map((h) => <li key={h.selector}><code>{h.selector}</code><span className="vt-meta">x{h.count}</span></li>)}</ul> : <p className="vt-meta">None.</p>}
        </div>
        <div>
          <h3>Specificity</h3>
          {spec.length ? <ul>{spec.slice(0, 6).map((h) => <li key={h.selector}><code>{h.selector}</code><span className="vt-meta">{h.specificity}</span></li>)}</ul> : <p className="vt-meta">No heavy selectors.</p>}
        </div>
        <div>
          <h3>{report.variables.scored === false ? 'Not used on this page' : 'Unused variables'}</h3>
          {unused.length ? <ul>{unused.slice(0, 6).map((u) => <li key={u.name}><code>{u.name}</code></li>)}</ul> : <p className="vt-meta">None.</p>}
          {report.variables.unusedCount > 6 && <p className="vt-meta">and {n(report.variables.unusedCount - 6)} more</p>}
        </div>
      </div>
      {report.vendor?.rules > 0 && <p className="vt-meta db-vendor">{n(report.vendor.rules)} rules from cookie banners, chat widgets and the WordPress admin bar were left out of the score.</p>}
    </section>
  );
}

export function TrendChart({ reports, title = 'Trend', onPick }) {
  const t = trend(reports);
  const id = useId();
  return (
    <section className="vt-card" aria-labelledby={`${id}-h`}>
      <div className="vt-card-head"><h2 id={`${id}-h`}>{title}</h2><p>{deltaText(t.delta)}</p></div>
      {t.points.length === 0 ? <p className="vt-note">No scored runs yet.</p> : (
        <>
          <svg className="db-trend" viewBox="0 0 560 180" role="img" aria-label={`Score over ${t.points.length} runs, from ${t.points[0].score} to ${t.last}`}>
            {[0, 50, 100].map((g) => {
              const y = 16 + ((100 - g) * 148) / 100;
              return <g key={g}><line x1="16" x2="544" y1={y} y2={y} className="db-grid" /><text x="0" y={y + 4} className="db-axis">{g}</text></g>;
            })}
            {t.points.length > 1 && <path d={t.path} className="db-line" />}
            {t.points.map((p) => (
              <circle key={p.id} cx={p.x} cy={p.y} r="6" className="db-dot" onClick={onPick ? () => onPick(p.id) : undefined}>
                <title>{`${p.score} (${p.grade}) on ${formatWhen(p.at)}`}</title>
              </circle>
            ))}
          </svg>
          <details className="db-data">
            <summary>Show the numbers</summary>
            <table>
              <thead><tr><th scope="col">Date</th><th scope="col">Score</th><th scope="col">Grade</th></tr></thead>
              <tbody>{[...t.points].reverse().map((p) => <tr key={p.id}><td>{formatWhen(p.at)}</td><td>{p.score}</td><td>{p.grade}</td></tr>)}</tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}

export function ReportBody({ report, target, when }) {
  return (
    <div className="db-report">
      <section className="db-hero vt-card vt-tone-purple" aria-labelledby="db-score-h">
        <ScoreDial score={report.score} grade={report.grade} />
        <div className="db-hero-text">
          <h2 id="db-score-h">Design debt</h2>
          <p className="db-target">{target}{when ? <> &middot; {formatWhen(when)}</> : null}</p>
          <p className="db-grade-line"><GradeChip grade={report.grade} /> <span>{gradeLine(report.grade)}</span></p>
          {report.headline && <p className="db-headline">{sentence(report.headline)}</p>}
          {(report.insights || []).length > 2 && (
            <ul className="db-insights">
              {report.insights.slice(2, 5).map((i) => <li key={i.id}>{sentence(i.text)}</li>)}
            </ul>
          )}
          {report.projected?.score != null && report.projected.score > report.score && (
            <p className="dd-projected">The automatic part of the plan would take it to <strong>{report.projected.score}</strong> ({report.projected.grade}).</p>
          )}
        </div>
      </section>
      <Breakdown parts={report.parts} variablesScored={report.variables?.scored !== false} />
      <Coverage categories={report.categories} />
      <Plan plan={report.plan} projected={report.projected} score={report.score} />
      <Hotspots report={report} />
    </div>
  );
}

function gradeLine(g) {
  return ({ A: 'Tidy and well tokenised.', B: 'Mostly tokenised, a little to merge.', C: 'Workable, with real duplication.', D: 'A lot of hardcoded values.', F: 'Mostly hardcoded values.' })[g] || '';
}
