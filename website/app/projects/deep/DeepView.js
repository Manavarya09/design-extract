'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';
import { ErrorNote, Gate, Swatch, vaultFetch, useVaultData } from '../vault-ui';
import { DEEP_MAX_PAGES, DEEP_MIN_PAGES, PAGES_PER_CREDIT, clampPages, deepCredits } from '../../../lib/deep/limits.js';
import {
  PHASES, heatLevel, pagePath, phaseIndex, progressPct, queueText, specLine, specimenStyle, stopText,
} from '../../../lib/deep/view.js';
import { formatWhen, hostOf } from '../../../lib/vault/view.js';
import './deep.css';

const KINDS = ['button', 'input', 'card', 'nav', 'badge'];
const SAMPLE = { button: 'Button', input: 'Input', card: 'Card', nav: 'Nav', badge: 'Badge' };

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---- start -------------------------------------------------------------

function StartPanel({ pages, setPages, quote, busy, onStart, host }) {
  const credits = deepCredits(pages);
  const locked = quote && quote.allowed === false;
  const short = quote?.creditsLeft != null && quote.creditsLeft < credits;
  return (
    <section className="dp-start vt-tone-purple" aria-labelledby="dp-start-h">
      <div>
        <h2 id="dp-start-h">Deep Crawl {host}</h2>
        <p>
          Reads up to {pages} pages, finds every button, input, card, nav and badge style on the site, groups the near-duplicates,
          flags what is off the system and merges one site-wide token set.
        </p>
        <div className="dp-range">
          <label htmlFor="dp-pages"><span>Pages</span><span>{pages}</span></label>
          <input
            id="dp-pages" type="range" min={DEEP_MIN_PAGES} max={DEEP_MAX_PAGES} step={10} value={pages}
            onChange={(e) => setPages(clampPages(e.target.value))} disabled={busy || locked}
          />
        </div>
      </div>
      <div className="dp-price">
        <strong>{credits}</strong>
        <span>credits ({PAGES_PER_CREDIT} pages each). You are charged for the pages actually read.</span>
        {quote?.creditsLeft != null && <span>{quote.creditsLeft} credits left this period</span>}
        {locked ? (
          <a className="vt-btn vt-btn-navy" href="/pricing">Deep Crawl is part of Pro</a>
        ) : (
          <button type="button" className="vt-btn vt-btn-navy" onClick={onStart} disabled={busy || short}>
            {busy ? 'Starting…' : short ? 'Not enough credits' : `Start (${credits} credits)`}
          </button>
        )}
      </div>
    </section>
  );
}

// ---- progress ----------------------------------------------------------

function Progress({ job, onCancel, cancelling }) {
  const p = job.progress || {};
  const at = phaseIndex(job);
  const queued = job.status === 'queued';
  return (
    <section className="vt-card" aria-labelledby="dp-prog-h">
      <div className="vt-card-head">
        <h2 id="dp-prog-h">{queued ? 'In the queue' : 'Reading the site'}</h2>
        <p>{job.max_pages} pages at most</p>
      </div>
      <div className="dp-progress" role="status" aria-live="polite">
        <div className="dp-phase">
          {PHASES.map((ph, i) => (
            <span key={ph.id} className={i === at ? 'is-on' : i < at ? 'is-past' : ''}>{ph.label}</span>
          ))}
        </div>
        <div className="dp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressPct(job))}>
          <i style={{ width: `${progressPct(job)}%` }} />
        </div>
        {queued ? (
          <p className="vt-note">{queueText(job.queue_position)} This page updates by itself; you can leave and come back.</p>
        ) : (
          <>
            <div className="vt-stats">
              <div className="vt-stat"><strong>{p.discovered ?? 0}</strong>pages found</div>
              <div className="vt-stat"><strong>{p.templates ?? 0}</strong>templates</div>
              <div className="vt-stat"><strong>{p.done ?? 0}</strong>of {p.sampled ?? '…'} read</div>
              {p.failed ? <div className="vt-stat"><strong>{p.failed}</strong>failed</div> : null}
              {p.skipped ? <div className="vt-stat"><strong>{p.skipped}</strong>skipped by robots.txt</div> : null}
            </div>
            <div className="dp-current">{p.current ? `Reading ${p.current}` : ' '}</div>
          </>
        )}
        <div>
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={onCancel} disabled={cancelling || job.cancel_requested}>
            {job.cancel_requested ? 'Stopping…' : queued ? 'Cancel and get the credits back' : 'Stop'}
          </button>
        </div>
      </div>
    </section>
  );
}

// ---- result ------------------------------------------------------------

function Summary({ report }) {
  const crawl = report.crawl || {};
  const stop = stopText(crawl.stopped);
  return (
    <>
      <div className="dp-summary">
        <div className="dp-tile is-lime"><strong>{report.consistency}</strong><span>consistency, out of 100</span></div>
        <div className="dp-tile is-purple"><strong>{report.pages}</strong><span>pages read</span></div>
        <div className="dp-tile"><strong>{(report.templates || []).length}</strong><span>templates (of {crawl.discovered ?? '?'} pages found)</span></div>
        <div className="dp-tile"><strong>{Math.round((report.tokens.confidence || 0) * 100)}%</strong><span>token confidence</span></div>
      </div>
      {stop && <p className="dp-note-stop" role="status">{stop}</p>}
    </>
  );
}

function Inventory({ report, kind, setKind }) {
  return (
    <section className="vt-card" aria-labelledby="dp-inv-h">
      <div className="vt-card-head"><h2 id="dp-inv-h">Component inventory</h2><p>Every style found across the site</p></div>
      <div className="dp-inv">
        {KINDS.map((k) => {
          const inv = report.inventory[k];
          const corePct = Math.round((inv.coverage || 0) * 100);
          return (
            <button key={k} type="button" className="dp-inv-card" aria-pressed={kind === k} onClick={() => setKind(k)}>
              <h3>{k}s</h3>
              <span className="dp-inv-big">{inv.total}</span>
              <p>{inv.total ? `${inv.uses} uses on ${Math.max(...inv.clusters.map((c) => c.pages), 0)} pages at most` : 'None found'}</p>
              {inv.total > 0 && (
                <div className="dp-split" aria-hidden><i style={{ width: `${corePct}%` }} /><i style={{ width: `${100 - corePct}%` }} /></div>
              )}
              <p>{inv.sentence}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Shot({ jobId, n }) {
  const [src, setSrc] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url;
    let live = true;
    setSrc(null); setFailed(false);
    if (n == null) { setFailed(true); return undefined; }
    apiFetch(`/api/deep/${jobId}/shot/${n}`).then(async (res) => {
      if (!live) return;
      if (!res.ok) { setFailed(true); return; }
      url = URL.createObjectURL(await res.blob());
      setSrc(url);
    }).catch(() => live && setFailed(true));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [jobId, n]);
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img className="dp-shot" src={src} alt="Screenshot of a page where this style appears" />;
  return <div className="dp-shot-empty">{failed ? 'No screenshot kept for this one' : 'Loading…'}</div>;
}

function Clusters({ report, kind, jobId }) {
  const inv = report.inventory[kind];
  return (
    <section className="vt-card" aria-labelledby="dp-cl-h">
      <div className="vt-card-head"><h2 id="dp-cl-h">{SAMPLE[kind]} styles</h2><p>{inv.sentence}</p></div>
      {inv.clusters.length === 0 ? <p className="vt-note">No {kind} styles were found on these pages.</p> : (
        <div className="dp-clusters">
          {inv.clusters.map((c) => (
            <article key={c.id} className={`dp-cluster ${c.role === 'core' ? 'is-core' : ''}`}>
              <div>
                <div className="dp-cluster-top">
                  <span className={`vt-chip ${c.role === 'core' ? 'vt-chip-pin' : 'vt-chip-kind'}`}>{c.role === 'core' ? 'Core style' : 'One-off'}</span>
                  <span className="vt-meta">{c.count} uses &middot; {Math.round(c.share * 100)}% &middot; {c.pages} {c.pages === 1 ? 'page' : 'pages'}</span>
                  {c.members > 1 && <span className="vt-meta">{c.members} near-duplicates merged</span>}
                </div>
                <div className="dp-specimen-box">
                  <span className="dp-specimen" style={specimenStyle(c.style)}>{SAMPLE[kind]}</span>
                </div>
                <p className="dp-spec-line">{specLine(c.style)}</p>
              </div>
              <div>
                <Shot jobId={jobId} n={c.shot} />
                {c.shotUrl && <p className="dp-seen">Seen on {pagePath(c.shotUrl)}</p>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

const COLS = [['colors', 'Colour'], ['spacing', 'Spacing'], ['type', 'Type']];

function Heatmap({ report }) {
  const [all, setAll] = useState(false);
  const rows = [...report.inconsistencies.pages].sort((a, b) => b.score - a.score);
  const shown = all ? rows : rows.slice(0, 30);
  const totals = report.inconsistencies.totals;
  return (
    <section className="vt-card" aria-labelledby="dp-heat-h">
      <div className="vt-card-head"><h2 id="dp-heat-h">Inconsistencies by page</h2><p>Share of each page that is off the merged system</p></div>
      <div className="dp-legend">
        {[0, 1, 2, 3, 4].map((l) => <span key={l} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><i className="dp-cell" data-l={l} style={{ width: 22, height: 12, margin: 0, lineHeight: 'normal' }} />{['none', 'under 5%', '5 to 15%', '15 to 35%', 'over 35%'][l]}</span>)}
      </div>
      <table className="dp-heat">
        <thead>
          <tr><th scope="col">Page (worst first)</th>{COLS.map(([k, label]) => <th key={k} scope="col">{label} ({Math.round((totals[k] || 0) * 100)}%)</th>)}</tr>
        </thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p.url}>
              <td className="dp-page"><a href={p.url} target="_blank" rel="noreferrer" title={p.url}>{pagePath(p.url)}</a></td>
              {COLS.map(([k]) => {
                const ex = p.examples?.[k] || [];
                const title = ex.length ? ex.map((e) => `${e.value} (${e.count}x) -> ${e.nearest}`).join('\n') : 'On the system';
                return (
                  <td key={k}><span className="dp-cell" data-l={heatLevel(p[k])} title={title}>{p[k] > 0 ? `${Math.round(p[k] * 100)}%` : ''}</span></td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > 30 && (
        <p style={{ marginTop: 14 }}>
          <button type="button" className="vt-link" onClick={() => setAll(!all)}>{all ? 'Show the worst 30' : `Show all ${rows.length} pages`}</button>
        </p>
      )}
    </section>
  );
}

function Tokens({ report }) {
  const t = report.tokens;
  const pct = (c) => `${Math.round(c * 100)}%`;
  return (
    <section className="vt-card" aria-labelledby="dp-tok-h">
      <div className="vt-card-head"><h2 id="dp-tok-h">Site-wide tokens</h2><p>With how sure we are of each</p></div>
      <div className="vt-stack">
        <div className="dp-tokens">
          {t.colors.slice(0, 18).map((c) => (
            <div key={c.hex} className="dp-token">
              <Swatch hex={c.hex} size="lg" label={c.hex} />
              <small>{pct(c.confidence)} sure &middot; {c.pages} {c.pages === 1 ? 'page' : 'pages'}</small>
            </div>
          ))}
        </div>
        <div>
          <p className="vt-meta" style={{ margin: '0 0 8px' }}>Type sizes</p>
          <div className="dp-chips">{t.sizes.map((s) => <span key={s.value} className="dp-chip"><b>{s.value}px</b><small>{pct(s.confidence)}</small></span>)}</div>
        </div>
        <div>
          <p className="vt-meta" style={{ margin: '0 0 8px' }}>Spacing, base unit {t.spacing.base}px</p>
          <div className="dp-chips">{t.spacing.scale.map((s) => <span key={s.value} className="dp-chip"><b>{s.value}px</b><small>{pct(s.confidence)}</small></span>)}</div>
        </div>
        <div>
          <p className="vt-meta" style={{ margin: '0 0 8px' }}>Radii</p>
          <div className="dp-chips">{t.radii.map((s) => <span key={s.value} className="dp-chip"><b>{s.value}px</b><small>{pct(s.confidence)}</small></span>)}</div>
        </div>
      </div>
    </section>
  );
}

// ---- page --------------------------------------------------------------

export default function DeepView() {
  const id = useQueryParam('id');
  const jobParam = useQueryParam('job');
  const { gate, status, data, error, code } = useVaultData(id ? `/api/vault/projects/${encodeURIComponent(id)}` : null);
  const ready = !gate && status === 'ready';
  const project = data?.project;

  const [pages, setPages] = useState(50);
  const [quote, setQuote] = useState(null);
  const [jobs, setJobs] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [job, setJob] = useState(null);
  const [report, setReport] = useState(null);
  const [kind, setKind] = useState('button');
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const loadJobs = useCallback(async () => {
    const res = await vaultFetch(`/api/deep?project=${encodeURIComponent(id)}`);
    if (res.ok) {
      setJobs(res.body.jobs);
      setJobId((cur) => cur || jobParam || res.body.jobs[0]?.id || null);
    }
  }, [id, jobParam]);

  useEffect(() => { if (ready) loadJobs(); }, [ready, loadJobs]);
  useEffect(() => {
    if (!ready) return;
    vaultFetch(`/api/deep?pages=${pages}${id ? `&for=${encodeURIComponent(id)}` : ''}`).then((r) => { if (r.ok) setQuote(r.body); });
  }, [ready, pages, id]);

  // Poll while the job waits or runs.
  useEffect(() => {
    if (!ready || !jobId) { setJob(null); return undefined; }
    let live = true;
    let timer;
    const tick = async () => {
      const res = await vaultFetch(`/api/deep/${jobId}`);
      if (!live) return;
      if (res.ok) {
        setJob(res.body.job);
        if (res.body.job.status === 'queued' || res.body.job.status === 'running') timer = setTimeout(tick, 2500);
        else loadJobs();
      } else if (res.status !== 404) {
        timer = setTimeout(tick, 6000);
      }
    };
    tick();
    return () => { live = false; clearTimeout(timer); };
  }, [ready, jobId, loadJobs]);

  useEffect(() => {
    setReport(null);
    if (!job || job.status !== 'done') return;
    vaultFetch(`/api/deep/${job.id}/report`).then((r) => { if (r.ok) setReport(r.body.report); });
  }, [job?.id, job?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setBusy(true); setActionError(null);
    const res = await vaultFetch('/api/deep', { method: 'POST', body: JSON.stringify({ project_id: id, pages }) });
    setBusy(false);
    if (!res.ok) { setActionError(res.body); return; }
    setJob(res.body.job);
    setJobId(res.body.job.id);
    loadJobs();
  };

  const cancel = async () => {
    setCancelling(true); setActionError(null);
    const res = await vaultFetch(`/api/deep/${job.id}`, { method: 'POST', body: JSON.stringify({ action: 'cancel' }) });
    setCancelling(false);
    if (!res.ok) { setActionError(res.body); return; }
    setJob(res.body.job);
  };

  const exportPlan = async () => {
    setExporting(true); setActionError(null);
    try {
      const res = await apiFetch(`/api/deep/${job.id}/report?format=md`);
      if (!res.ok) throw new Error();
      download(await res.blob(), `cleanup-plan-${hostOf(project?.root_url)}.md`);
    } catch {
      setActionError({ error: 'Could not export the cleanup plan. Try again.' });
    }
    setExporting(false);
  };

  if (id === '') {
    return (
      <div className="vt-empty vt-tone-grey">
        <h2>No project chosen</h2>
        <p>Open a project, then start a Deep Crawl from there.</p>
        <a className="vt-btn vt-btn-navy" href="/projects">Go to projects</a>
      </div>
    );
  }

  const active = job && (job.status === 'queued' || job.status === 'running');
  const host = hostOf(project?.root_url);

  return (
    <>
      <a href={id ? `/projects/view?id=${encodeURIComponent(id)}` : '/projects'} className="vt-crumb">&larr; {project ? project.name : 'Project'}</a>
      <Gate gate={gate} what="Deep Crawl" />
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {!gate && (status === 'loading' || status === 'idle') && <div className="vt-skeleton" aria-hidden />}

      {project && (
        <div className="vt-stack">
          <div className="vt-head" style={{ marginBottom: 0 }}>
            <div style={{ minWidth: 0 }}>
              <h1 className="vt-title">Deep <strong>Crawl</strong></h1>
              <p className="vt-sub">Every page of {host}, sampled by template, merged into one system.</p>
            </div>
            {job?.status === 'done' && (
              <button type="button" className="vt-btn" onClick={exportPlan} disabled={exporting}>{exporting ? 'Preparing…' : 'Export cleanup plan'}</button>
            )}
          </div>

          {actionError && (
            <div>
              <ErrorNote error={actionError.error} code={actionError.code} />
              {actionError.code === 'pro_only' && <p className="vt-note"><a href="/pricing" className="vt-link">See Pro</a></p>}
            </div>
          )}

          {!active && <StartPanel pages={pages} setPages={setPages} quote={quote} busy={busy} onStart={start} host={host} />}
          {active && <Progress job={job} onCancel={cancel} cancelling={cancelling} />}

          {jobs && jobs.length > 1 && (
            <div className="dp-jobs" role="group" aria-label="Earlier Deep Crawls">
              {jobs.map((j) => (
                <button key={j.id} type="button" className="dp-job-pill" aria-current={j.id === jobId} onClick={() => setJobId(j.id)}>
                  {formatWhen(j.created_at)} &middot; {j.status}
                </button>
              ))}
            </div>
          )}

          {job && job.status === 'failed' && <ErrorNote error={`The Deep Crawl failed: ${job.error || 'unknown error'}. Your credits were handed back.`} />}
          {job && job.status === 'cancelled' && <p className="vt-note">That Deep Crawl was cancelled.</p>}

          {job?.status === 'done' && !report && <div className="vt-skeleton" aria-hidden />}
          {job?.status === 'done' && report && (
            <>
              <Summary report={report} />
              <Inventory report={report} kind={kind} setKind={setKind} />
              <Clusters report={report} kind={kind} jobId={job.id} />
              <Heatmap report={report} />
              <Tokens report={report} />
              <section className="vt-card vt-tone-lime" aria-labelledby="dp-exp-h">
                <div className="vt-card-head"><h2 id="dp-exp-h" style={{ color: 'var(--navy)' }}>Cleanup plan</h2></div>
                <p style={{ margin: '0 0 14px', color: 'var(--navy)' }}>A markdown checklist: the worst pages, which colours, spacing and sizes to replace, and which component styles to merge.</p>
                <div className="vt-downloads">
                  <button type="button" className="vt-btn vt-btn-navy" onClick={exportPlan} disabled={exporting}>{exporting ? 'Preparing…' : 'Export cleanup plan (.md)'}</button>
                  {job.snapshot_id && <a className="vt-btn vt-btn-quiet" href={`/projects/view?id=${encodeURIComponent(id)}`}>Open the deep snapshot</a>}
                </div>
              </section>
            </>
          )}
        </div>
      )}
    </>
  );
}
