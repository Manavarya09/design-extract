'use client';

// The Robustness tab: the page re-rendered under RTL, 200% text, 320px reflow,
// forced colours, reduced motion, more contrast, dark mode and 40% longer text.
// A score, a grid of thumbnails with pass / fail chips, a click-in viewer that
// sets any condition against the baseline, the WCAG 2.2 checks, the colour-vision
// previews and the history of runs. Pro only: a free account sees what it would
// get, and the free command line for the parts that are free.

import { useCallback, useEffect, useRef, useState } from 'react';
import { vaultFetch, ErrorNote } from '../vault-ui';
import { useBlobUrl } from './deep-hooks';
import { formatWhen } from '../../../lib/vault/view.js';
import { ROBUSTNESS_COST, robustnessLabel } from '../../../lib/robustness.js';
import {
  CVD_NAMES, ISSUES_SHOWN, STATUS_LABEL, conditionName, countsText, cvdItems, fileUrl, gridItems, issueCrop, issueGroups, issueSentence,
  scoreTone, signalNote, wcagRows, wcagSentences,
} from '../../../lib/robustness-view.js';
import './robustness.css';

function Shot({ projectId, runId, file, alt, className = 'rb-img' }) {
  const { src, state } = useBlobUrl(file && runId ? fileUrl(projectId, runId, file) : null);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={src} alt={alt} />;
  }
  return <div className="rb-img-empty">{state === 'loading' ? 'Loading…' : 'No picture. It may have expired.'}</div>;
}

function Chip({ status }) {
  if (!status) return <span className="rb-chip rb-chip-base">Reference</span>;
  return <span className={`rb-chip rb-chip-${status}`}>{STATUS_LABEL[status] || status}</span>;
}

// The part of the condition's screenshot where one issue is, with the issue
// outlined. Pictures are stored 1:1, so the issue's box maps straight onto it.
function IssueCrop({ src, box }) {
  const [size, setSize] = useState(null);
  if (!src || !box) return null;
  const crop = size ? issueCrop(box, size) : null;
  if (size && !crop) return null;
  const pct = (v, of) => `${(v / of) * 100}%`;
  return (
    <span className="rb-crop" style={crop ? { aspectRatio: `${crop.w} / ${crop.h}`, maxWidth: `${crop.w}px` } : { visibility: 'hidden', height: 0 }} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src} alt=""
        onLoad={(e) => setSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
        style={crop ? { width: pct(size.width, crop.w), left: `-${pct(crop.x, crop.w)}`, top: `-${pct(crop.y, crop.h)}` } : undefined}
      />
      {crop && <i className="rb-crop-mark" style={{ left: pct(crop.mark.x, crop.w), top: pct(crop.mark.y, crop.h), width: pct(crop.mark.w, crop.w), height: pct(crop.mark.h, crop.h) }} />}
    </span>
  );
}

function IssueGroup({ group, conditionId, shotSrc }) {
  const [all, setAll] = useState(false);
  const shown = all ? group.items : group.items.slice(0, ISSUES_SHOWN);
  return (
    <details open={group.severity === 'error'}>
      <summary>
        <span className={`rb-dot rb-dot-${group.severity}`} aria-hidden />
        <b>{group.label}</b> <span className="vt-meta">{group.items.length}</span>
      </summary>
      <ul>
        {shown.map((i, n) => (
          <li key={`${i.key || i.selector}-${n}`}>
            <span className="rb-issue-text">{issueSentence(i, conditionId)}</span>
            <code>{i.selector}</code>
            <IssueCrop src={shotSrc} box={i.box} />
          </li>
        ))}
      </ul>
      {group.items.length > shown.length && (
        <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm rb-more" onClick={() => setAll(true)}>Show all {group.items.length}</button>
      )}
    </details>
  );
}

function Issues({ issues, conditionId, shotSrc }) {
  const groups = issueGroups(issues);
  if (!groups.length) return <p className="vt-note">Nothing wrong was found here.</p>;
  return (
    <div className="rb-issues">
      {groups.map((g) => <IssueGroup key={g.type} group={g} conditionId={conditionId} shotSrc={shotSrc} />)}
    </div>
  );
}

// Baseline against one condition (or one colour-vision preview), side by side or
// with a draggable wipe. Arrow buttons step through the grid; Escape closes.
function Viewer({ projectId, runId, items, index, onIndex, onClose, baselineFile }) {
  const [mode, setMode] = useState('swipe');
  const [pos, setPos] = useState(50);
  const head = useRef(null);
  const item = items[index];
  const shot = useBlobUrl(item?.shot && runId && item.kind !== 'cvd' ? fileUrl(projectId, runId, item.shot) : null);
  useEffect(() => { head.current?.focus(); }, [item?.id]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!item) return null;
  const isBase = item.id === 'baseline';
  return (
    <section className="rb-viewer vt-card vt-tone-purple" aria-labelledby="rb-viewer-title">
      <div className="rb-viewer-top">
        <div>
          <h2 id="rb-viewer-title" tabIndex={-1} ref={head}>{item.label}</h2>
          <p className="rb-blurb">{item.blurb}</p>
        </div>
        <div className="rb-viewer-actions">
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => onIndex(index - 1)} disabled={index <= 0} aria-label="Previous condition">&larr; Previous</button>
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => onIndex(index + 1)} disabled={index >= items.length - 1} aria-label="Next condition">Next &rarr;</button>
          <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={onClose}>Close</button>
        </div>
      </div>

      {!isBase && (
        <div className="rb-seg" role="group" aria-label="How to compare">
          <button type="button" aria-pressed={mode === 'swipe'} onClick={() => setMode('swipe')}>Wipe</button>
          <button type="button" aria-pressed={mode === 'side'} onClick={() => setMode('side')}>Side by side</button>
        </div>
      )}

      {isBase || mode === 'side' ? (
        <div className={isBase ? 'rb-one' : 'rb-two'}>
          {!isBase && (
            <figure><figcaption>Baseline</figcaption><Shot projectId={projectId} runId={runId} file={baselineFile} alt="The page as it normally renders" /></figure>
          )}
          <figure><figcaption>{item.label}</figcaption><Shot projectId={projectId} runId={runId} file={item.shot} alt={`The page with ${item.label} applied`} /></figure>
        </div>
      ) : (
        <div className="rb-wipe">
          <div className="rb-wipe-stage" style={{ '--rb-pos': `${pos}%` }}>
            <Shot projectId={projectId} runId={runId} file={baselineFile} alt="The page as it normally renders" className="rb-img rb-wipe-under" />
            <div className="rb-wipe-over">
              <Shot projectId={projectId} runId={runId} file={item.shot} alt={`The page with ${item.label} applied`} className="rb-img" />
            </div>
            <span className="rb-wipe-line" aria-hidden />
          </div>
          <label className="rb-range">
            <span>Baseline</span>
            <input type="range" min="0" max="100" value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Wipe between the baseline and this condition" />
            <span>{item.label}</span>
          </label>
        </div>
      )}

      {!isBase && item.kind !== 'cvd' && (
        <div className="rb-viewer-issues">
          <div className="rb-viewer-status"><Chip status={item.status} /><span>{countsText(item.counts)}</span>{item.wcag && <span className="vt-chip vt-chip-kind">WCAG {item.wcag}</span>}</div>
          {item.headline && <p className="rb-headline">{item.headline}</p>}
          {item.note && !item.headline && <p className="vt-note">{item.note}</p>}
          {item.info?.scrollsSideways != null && (
            <p className="vt-note">{item.info.scrollsSideways ? `The page is ${item.info.documentWidth}px wide in a ${item.info.viewport}px window, so it scrolls sideways.` : 'No sideways scrolling.'}</p>
          )}
          <Issues issues={item.issues} conditionId={item.id} shotSrc={shot.src} />
        </div>
      )}
      {item.kind === 'cvd' && <p className="vt-note" style={{ color: 'var(--navy)' }}>The baseline screenshot run through the standard {item.label.toLowerCase()} matrix. Look for anything that needs colour to be understood.</p>}
    </section>
  );
}

function Grid({ projectId, runId, items, onOpen, active }) {
  return (
    <ul className="rb-grid">
      {items.map((it, i) => (
        <li key={it.id}>
          <button type="button" className={`rb-cell ${active === i ? 'is-active' : ''}`} onClick={() => onOpen(i)} aria-label={`Open ${it.label}${it.status ? `, ${STATUS_LABEL[it.status]}` : ''}`}>
            <span className="rb-thumb"><Shot projectId={projectId} runId={runId} file={it.shot} alt="" /></span>
            <span className="rb-cell-body">
              <b>{it.label}</b>
              <span className="rb-cell-meta"><Chip status={it.status} />{it.status && it.status !== 'skipped' && it.status !== 'error' && <span>{countsText(it.counts)}</span>}</span>
              {it.headline && it.status !== 'pass' ? <span className="rb-cell-line">{it.headline}</span> : null}
              {!it.headline && (it.status === 'skipped' || it.status === 'error') ? <span className="vt-meta">{it.note}</span> : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function RobustnessPanel({ projectId, project, canEdit }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [run, setRun] = useState(null);          // { id, result, available } for the run on show
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [note, setNote] = useState(null);
  const [open, setOpen] = useState(null);        // index into the viewer's items, or null
  const [source, setSource] = useState('grid');   // 'grid' | 'cvd'
  const viewerRef = useRef(null);

  const base = `/api/vault/projects/${encodeURIComponent(projectId)}/robustness`;
  const load = useCallback(async () => {
    const res = await vaultFetch(base);
    if (!res.ok) { setState({ status: 'error', data: null, error: res.body }); return; }
    setState({ status: 'ready', data: res.body, error: null });
    setRun(res.body.latest ? { id: res.body.latest.id, result: res.body.latest.result, available: res.body.latest.available } : null);
  }, [base]);
  useEffect(() => { load(); }, [load]);

  const choose = async (id) => {
    setOpen(null);
    const res = await vaultFetch(`${base}?run=${encodeURIComponent(id)}`);
    if (!res.ok) { setErr(res.body); return; }
    setRun({ id: res.body.id, result: res.body.result, available: res.body.available });
  };

  const start = async () => {
    setBusy(true); setErr(null); setNote(null);
    const res = await vaultFetch(base, { method: 'POST', body: '{}' });
    setBusy(false);
    if (!res.ok) { setErr(res.body); return; }
    const { run: summary, result, stored } = res.body;
    setNote(`Scored ${summary.score}/100 across ${summary.ran} conditions.${stored ? '' : ' This server does not keep pictures, so the grid has no thumbnails.'}`);
    if (stored) { await load(); } else {
      setRun({ id: summary.id, result, available: {} });
      setState((s) => ({ ...s, data: { ...s.data, runs: [summary, ...(s.data?.runs || [])], signal: res.body.signal } }));
    }
  };

  useEffect(() => { if (open != null) viewerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [open, source]);

  if (state.status === 'loading') return <div className="vt-skeleton" aria-hidden />;
  if (state.status === 'error') return <ErrorNote error={state.error?.error} code={state.error?.code} />;
  const { pro, runs = [], signal } = state.data;
  const result = run?.result;
  const available = run?.available || {};
  const items = gridItems(result, available);
  const cvd = cvdItems(result, available);
  const baseFile = items[0]?.shot || null;
  const cvdViewer = cvd.map((c) => ({ id: c.type, kind: 'cvd', label: c.label, blurb: 'Colour-vision simulation', shot: c.available ? c.file : null }));
  const viewItems = source === 'cvd' ? cvdViewer : items;
  const note2 = signalNote(signal);
  const tone = scoreTone(result?.score?.score);
  const rows = wcagRows(result);
  const wcagLines = wcagSentences(result?.wcag22, 8);
  const faint = result?.wcag22?.contrast?.faint || [];

  const openAt = (src, i) => { setSource(src); setOpen(i); };

  return (
    <div className="rb">
      <div className="rb-bento">
        <section className={`vt-card vt-tone-${tone} rb-score`} aria-labelledby="rb-score-t">
          <h2 id="rb-score-t">Robustness</h2>
          {result?.score ? (
            <>
              <p className="rb-big">{result.score.score}<small>/100</small><span className="rb-grade">{result.score.grade}</span></p>
              <p className="rb-blurb">{result.score.ran} of 8 conditions measured{result.score.skipped ? `, ${result.score.skipped} skipped` : ''}. {formatWhen(result.capturedAt)}</p>
            </>
          ) : (
            <p className="rb-blurb">{pro ? 'No runs yet. One run re-renders the page eight ways and scores how it holds.' : 'Re-render this page under RTL, 200% text, 320px reflow, forced colours, reduced motion, dark mode and 40% longer text, and see how it holds.'}</p>
          )}
          {pro ? (
            canEdit
              ? <button type="button" className="vt-btn vt-btn-navy" onClick={start} disabled={busy}>{busy ? 'Running the matrix…' : robustnessLabel()}</button>
              : <p className="vt-meta">An editor can run the matrix.</p>
          ) : (
            <div className="rb-locked">
              <span className="vt-chip vt-chip-pin">Pro</span>
              <a className="vt-btn vt-btn-navy" href="/pricing">See plans</a>
            </div>
          )}
          {busy && <p className="vt-note" role="status" style={{ color: 'inherit' }}>Nine renders of the page. This takes up to a minute and a half.</p>}
        </section>

        <section className="vt-card vt-tone-grey rb-wcag" aria-labelledby="rb-wcag-t">
          <h2 id="rb-wcag-t">WCAG 2.2</h2>
          {rows.length ? (
            <ul className="rb-rows">
              {rows.map((r) => (
                <li key={r.id}>
                  <span className={`rb-chip ${r.pass ? 'rb-chip-pass' : 'rb-chip-fail'}`}>{r.pass ? 'Pass' : 'Fail'}</span>
                  <span><b>{r.label}</b> <span className="vt-meta">{r.rule}</span><br /><span className="vt-meta">{r.text}</span></span>
                </li>
              ))}
            </ul>
          ) : <p className="vt-note">Target size, focus and contrast, measured on the rendered page.</p>}
          {wcagLines.length > 0 && (
            <details className="rb-wcag-more">
              <summary>What failed</summary>
              <ul>{wcagLines.map((l, i) => <li key={i}>{l}</li>)}</ul>
            </details>
          )}
          {faint.length > 0 && (
            <p className="vt-meta rb-faint">{faint.length} {faint.length === 1 ? 'text is' : 'texts are'} under 1.5:1 ({faint.slice(0, 3).map((f) => `"${f.text}"`).join(', ')}). Text that faint is almost always decoration or a backdrop the check cannot see, so it is not counted. Check them by eye.</p>
          )}
        </section>
      </div>

      {!pro && (
        <section className="vt-card vt-tone-lime rb-free" aria-labelledby="rb-free-t">
          <h2 id="rb-free-t" style={{ color: 'var(--navy)' }}>Free on the command line</h2>
          <p style={{ color: 'var(--navy)', margin: '0 0 12px' }}>The colour-vision simulation, the WCAG 2.2 checks and the 320px reflow check run locally at no cost.</p>
          <pre className="rb-cmd"><code>npx designlang robustness {project?.root_url || 'https://your-site.com'}</code></pre>
          <p className="vt-meta" style={{ color: 'var(--navy)', margin: '10px 0 0' }}>The full matrix, its history and a signal when a later run is worse are part of Pro, at {ROBUSTNESS_COST} credits a run.</p>
        </section>
      )}

      {note && <p className="vt-banner rb-note" role="status">{note}</p>}
      {err && <ErrorNote error={err.error} code={err.code} />}
      {note2 && (
        <p className={`rb-signal rb-signal-${note2.tone}`} role="status"><b>{note2.title}.</b> {note2.text}</p>
      )}

      {result && (
        <>
          <section className="vt-card" aria-labelledby="rb-grid-t">
            <div className="vt-card-head"><h2 id="rb-grid-t">Conditions</h2><p>Select one to compare it with the baseline</p></div>
            <Grid projectId={projectId} runId={run.id} items={items} active={source === 'grid' ? open : null} onOpen={(i) => openAt('grid', i)} />
          </section>

          {open != null && viewItems[open] && (
            <div ref={viewerRef}>
              <Viewer
                projectId={projectId} runId={run.id} items={viewItems} index={open}
                baselineFile={baseFile} onIndex={(i) => setOpen(Math.max(0, Math.min(viewItems.length - 1, i)))} onClose={() => setOpen(null)}
              />
            </div>
          )}

          {cvd.length > 0 && (
            <section className="vt-card vt-tone-purple" aria-labelledby="rb-cvd-t">
              <div className="vt-card-head"><h2 id="rb-cvd-t" style={{ color: 'var(--navy)' }}>Colour vision</h2><p style={{ color: 'var(--navy)' }}>{result.cvd.findings.length ? `${result.cvd.findings.length} places where colour may be the only cue` : 'No colour-only cues found'}</p></div>
              <ul className="rb-cvd">
                {cvd.map((c, i) => (
                  <li key={c.type}>
                    <button type="button" className="rb-cell rb-cell-quiet" onClick={() => openAt('cvd', i)} aria-label={`Compare ${c.label} with the baseline`}>
                      <span className="rb-thumb"><Shot projectId={projectId} runId={run.id} file={c.available ? c.file : null} alt="" /></span>
                      <span className="rb-cell-body"><b>{CVD_NAMES[c.type]}</b></span>
                    </button>
                  </li>
                ))}
              </ul>
              {result.cvd.findings.length > 0 && (
                <ul className="rb-findings">
                  {result.cvd.findings.slice(0, 8).map((f, i) => (
                    <li key={i}>
                      {f.kind === 'link'
                        ? <span>Link <b>{f.text}</b> differs from its text by colour alone ({f.ratio}:1). Lost for {f.lostFor.map((t) => CVD_NAMES[t]).join(', ') || 'low-vision readers'}.</span>
                        : <span><b>{f.label || f.selector}</b> and <b>{f.otherLabel || f.other}</b> look alike for {f.lostFor.map((t) => CVD_NAMES[t]).join(', ')}.</span>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}

      {runs.length > 0 && (
        <section className="vt-card vt-tone-grey" aria-labelledby="rb-hist-t">
          <div className="vt-card-head"><h2 id="rb-hist-t">History</h2><p>Last {runs.length} {runs.length === 1 ? 'run' : 'runs'}</p></div>
          <ol className="rb-history">
            {runs.map((r) => (
              <li key={r.id}>
                <button type="button" className={`rb-run ${run?.id === r.id ? 'is-on' : ''}`} onClick={() => choose(r.id)} aria-current={run?.id === r.id}>
                  <span className="rb-run-score">{r.score ?? '–'}</span>
                  <span className="rb-run-when">{formatWhen(r.capturedAt)}</span>
                  <span className="rb-run-chips" aria-label="Conditions">
                    {r.conditions.map((c) => <i key={c.id} className={`rb-pip rb-pip-${c.status}`} title={`${conditionName(c.id)}: ${STATUS_LABEL[c.status] || c.status}`} />)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

