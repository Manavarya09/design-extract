'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, paywallFrom } from '../../../lib/api.js';
import { readJsonEvents } from '../../../lib/assistant/sse.js';
import { ErrorNote, Gate, vaultFetch, useVaultData } from '../vault-ui';
import { KINDS } from '../../../lib/kit/defs.js';
import { buildGalleryDoc, PREVIEW_SANDBOX } from '../../../lib/kit/preview.js';
import { buildRepoFiles } from '../../../lib/kit/repo.js';
import { blockedReason, buildLabel, codeFiles, fidelityTier, orderedComponents, stageText, usd } from '../../../lib/kit/view.js';
import { formatWhen, hostOf } from '../../../lib/vault/view.js';
import './kit.css';

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

// ---- small parts -------------------------------------------------------

export function FidelityBadge({ score, verified = true, size = 'md' }) {
  const t = fidelityTier(score, verified);
  return (
    <span className={`kt-badge kt-badge-${t.tier} kt-badge-${size}`} title={verified ? `Measured fidelity ${score} out of 100` : 'Nothing on the page to compare against'}>
      <b>{verified && score != null ? score : '–'}</b>
      <span>{t.label}</span>
    </span>
  );
}

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch { /* clipboard blocked: the text is selectable below */ }
  };
  return <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={copy}>{done ? 'Copied' : 'Copy'}</button>;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---- start -------------------------------------------------------------

export function StartCard({ info, host, busy, onStart, blocked, events, error }) {
  const cost = info.cost;
  return (
    <section className="vt-card vt-tone-purple kt-start" aria-labelledby="kt-start-h">
      <div>
        <h2 id="kt-start-h">Build a verified kit for {host}</h2>
        <p>
          A Tailwind and React kit in the shadcn style: {cost.components.join(', ')}. Each one is rendered in a browser with no network, compared with the real element on the site, and repaired up to {cost.rounds} times.
          You get the measured score, not a promise.
        </p>
        <ul className="kt-facts">
          <li>Takes a few minutes. Needs the site to be reachable.</li>
          <li>Credits are returned if no kit comes out.</li>
          <li>Includes a Vite starter, a Storybook and a ZIP to download.</li>
        </ul>
      </div>
      <div className="kt-price">
        <strong>{cost.credits}</strong>
        <span>credits per kit</span>
        {info.credits && <span>{Math.max(0, info.credits.limit - info.credits.used)} left this period</span>}
        <button type="button" className="vt-btn vt-btn-navy" onClick={onStart} disabled={busy || !!blocked}>
          {busy ? 'Building…' : buildLabel(cost.credits)}
        </button>
        {blocked && <span className="kt-blocked">{blocked}</span>}
      </div>
      {(busy || events.length > 0) && (
        <ol className="kt-steps" aria-live="polite">
          {events.map((e, i) => <li key={i} className={i === events.length - 1 && busy ? 'is-now' : ''}>{e}</li>)}
        </ol>
      )}
      <ErrorNote error={error?.error} code={error?.code} />
    </section>
  );
}

// ---- summary -----------------------------------------------------------

export function Summary({ kit, onDownload, downloading }) {
  const r = kit.result;
  return (
    <div className="kt-summary">
      <div className="vt-card vt-tone-lime kt-tile">
        <span className="kt-tile-label">Measured fidelity</span>
        <strong className="kt-big">{r.overall == null ? '–' : r.overall}<small>{r.overall == null ? '' : ' / 100'}</small></strong>
        <span>Mean over the components found on the page. Each is a measurement of one render, not a claim about the site.</span>
      </div>
      <div className="vt-card kt-tile">
        <span className="kt-tile-label">What this kit cost</span>
        <strong className="kt-big">{kit.credits}<small> credits</small></strong>
        <span>Model use for this run: {usd(r.costUsd)} across {r.ai?.calls ?? 0} {r.ai?.calls === 1 ? 'call' : 'calls'} ({r.model}).</span>
      </div>
      <div className="vt-card vt-tone-grey kt-tile">
        <span className="kt-tile-label">Repo</span>
        <strong className="kt-name">{hostOf(r.url)}-kit</strong>
        <span>Vite, React, Tailwind v4, Storybook. Built {formatWhen(r.createdAt)}.</span>
        <button type="button" className="vt-btn vt-btn-sm" onClick={onDownload} disabled={downloading}>{downloading ? 'Preparing…' : 'Download ZIP'}</button>
      </div>
    </div>
  );
}

function ComponentTiles({ result, selected, onSelect }) {
  return (
    <div className="kt-tiles" role="tablist" aria-label="Components">
      {orderedComponents(result).map((k) => {
        const c = result.components[k];
        return (
          <button key={k} type="button" role="tab" aria-selected={selected === k} className="kt-tile-btn" onClick={() => onSelect(k)}>
            <span className="kt-tile-name">{KINDS[k].label}</span>
            <FidelityBadge score={c.score} verified={c.verified} size="sm" />
            <span className="kt-tile-meta">{c.verified ? `from ${c.winner}` : 'from tokens'}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---- gallery -----------------------------------------------------------

const FRAME_HEIGHT = { button: 300, input: 300, badge: 220, card: 360, nav: 260, hero: 520, section: 560 };

function Preview({ result, kind }) {
  const bg = result.vars.find((v) => v.name === '--color-background')?.value || '#ffffff';
  const doc = useMemo(() => {
    const defs = Object.fromEntries(Object.entries(result.components).map(([k, c]) => [k, c.def]));
    return buildGalleryDoc({ vars: result.vars, defs, kind, background: bg });
  }, [result, kind, bg]);
  return (
    <iframe
      className="kt-frame"
      title={`${KINDS[kind].label} preview`}
      sandbox={PREVIEW_SANDBOX}
      srcDoc={doc}
      style={{ height: FRAME_HEIGHT[kind] || 360 }}
      referrerPolicy="no-referrer"
    />
  );
}

function Code({ result, kind }) {
  const files = useMemo(() => buildRepoFiles({ ...result, components: result.components }).files, [result]);
  const names = codeFiles(files, kind);
  const [name, setName] = useState(names[0]);
  useEffect(() => { setName(codeFiles(files, kind)[0]); }, [files, kind]);
  const text = files[name] || '';
  return (
    <div className="kt-code">
      <div className="kt-code-bar">
        <div className="kt-files" role="tablist" aria-label="Files">
          {names.map((n) => (
            <button key={n} type="button" role="tab" aria-selected={n === name} onClick={() => setName(n)}>{n.split('/').slice(-1)[0]}</button>
          ))}
        </div>
        <CopyButton text={text} />
      </div>
      <pre tabIndex={0}><code>{text}</code></pre>
      <p className="vt-meta">{name}</p>
    </div>
  );
}

function Compare({ result, media, kind }) {
  const c = result.components[kind];
  if (!c.verified) return <p className="vt-note">{c.note}</p>;
  return (
    <div className="kt-compare">
      <dl className="kt-sub">
        <div><dt>Score</dt><dd>{c.score}</dd></div>
        <div><dt>Pixel</dt><dd>{c.subscores.pixel}</dd></div>
        <div><dt>Perceptual</dt><dd>{c.subscores.perceptual}</dd></div>
        <div><dt>Size</dt><dd>{c.subscores.geometry}</dd></div>
      </dl>
      <p className="vt-meta">
        Chosen from {c.winner}. History: {c.history.map((h) => `${h.stage} ${h.score ?? '–'}`).join(', ')}.
      </p>
      {c.samples.map((s) => {
        const m = media?.[s.id];
        return (
          <figure key={s.id} className="kt-sample">
            <figcaption>{s.variant ? `${s.variant} · ` : ''}{s.score} / 100 · {s.changedPct}% of pixels differ · {s.size.source.w}×{s.size.source.h} source, {s.size.rendered.w}×{s.size.rendered.h} render</figcaption>
            {m ? (
              <div className="kt-imgs">
                {/* eslint-disable @next/next/no-img-element */}
                <div><img src={m.source} alt="The real element on the site" /><span>Source</span></div>
                <div><img src={m.rendered} alt="The generated component, rendered" /><span>Generated</span></div>
                {m.diff && <div><img src={m.diff} alt="Pixels that differ, in red" /><span>Difference</span></div>}
                {/* eslint-enable @next/next/no-img-element */}
              </div>
            ) : <p className="vt-note">The images for this sample were not kept.</p>}
          </figure>
        );
      })}
    </div>
  );
}

export function Gallery({ kit }) {
  const result = kit.result;
  const kinds = orderedComponents(result);
  const [kind, setKind] = useState(kinds[0]);
  const [tab, setTab] = useState('preview');
  useEffect(() => { if (!kinds.includes(kind)) setKind(kinds[0]); }, [kinds, kind]);
  if (!kind) return null;
  const c = result.components[kind];
  return (
    <section className="vt-card kt-gallery" aria-labelledby="kt-gal-h">
      <div className="vt-card-head">
        <h2 id="kt-gal-h">Components</h2>
        <p>Live previews run in a sandbox with no scripts and no network. Hover and press Tab to try the states.</p>
      </div>
      <ComponentTiles result={result} selected={kind} onSelect={setKind} />
      <div className="kt-panel">
        <div className="kt-panel-head">
          <h3>{KINDS[kind].label}</h3>
          <FidelityBadge score={c.score} verified={c.verified} />
          <div className="kt-tabs" role="tablist" aria-label="View">
            {[['preview', 'Preview'], ['code', 'Code'], ['compare', 'Fidelity']].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
        </div>
        {tab === 'preview' && <Preview result={result} kind={kind} />}
        {tab === 'code' && <Code result={result} kind={kind} />}
        {tab === 'compare' && <Compare result={result} media={kit.media} kind={kind} />}
        {c.note && tab !== 'compare' && <p className="vt-meta">{c.note}</p>}
      </div>
    </section>
  );
}

// ---- page --------------------------------------------------------------

export default function KitView() {
  const id = useQueryParam('id');
  const kitParam = useQueryParam('kit');
  const { gate, status, data, error, code, refetch } = useVaultData(id ? `/api/kit?project=${encodeURIComponent(id)}` : null);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState(null);
  const [kitId, setKitId] = useState(null);
  const [kit, setKit] = useState(null);
  const [kitError, setKitError] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const running = useRef(false);

  const latestDone = data?.kits?.find((k) => k.status === 'done')?.id || null;
  useEffect(() => {
    if (kitId) return;
    const want = kitParam || latestDone;
    if (want) setKitId(want);
  }, [kitParam, latestDone, kitId]);

  useEffect(() => {
    if (!kitId) return undefined;
    let live = true;
    setKit(null); setKitError(null);
    vaultFetch(`/api/kit/${kitId}`).then((res) => {
      if (!live) return;
      if (res.ok && res.body?.result) setKit(res.body);
      else setKitError(res.body?.error || 'Could not load that kit.');
    });
    return () => { live = false; };
  }, [kitId]);

  const start = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true); setRunError(null); setEvents([]);
    try {
      const res = await apiFetch('/api/kit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project: id }) });
      if (!res.ok || !res.body) {
        const paywall = await paywallFrom(res);
        const body = paywall || (await res.json().catch(() => null));
        setRunError({ error: body?.error || 'Could not start the kit.', code: body?.code });
        return;
      }
      let finished = null;
      for await (const ev of readJsonEvents(res.body)) {
        if (ev.type === 'progress') {
          const line = stageText(ev);
          if (line) setEvents((list) => [...list, line]);
        } else if (ev.type === 'done') finished = ev.id;
        else if (ev.type === 'error') setRunError({ error: ev.error, code: ev.code });
      }
      if (finished) { setKitId(finished); }
      await refetch();
    } catch {
      setRunError({ error: 'The connection dropped. If a kit was building it is saved under Previous kits; if not, your credits were returned.' });
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [id, refetch]);

  const onDownload = async () => {
    setDownloading(true);
    try {
      const res = await apiFetch(`/api/kit/${kitId}/zip`);
      if (!res.ok) { setKitError('Could not prepare the ZIP. Try again.'); return; }
      download(await res.blob(), `${hostOf(kit.result.url)}-kit.zip`);
    } finally { setDownloading(false); }
  };

  if (id === undefined) return <p className="vt-note" role="status">Loading…</p>;
  if (!id) return <p className="vt-error">Open a kit from a project.</p>;
  const host = data?.site ? hostOf(data.site) : 'this site';
  const blocked = blockedReason(data);

  return (
    <>
      <a className="vt-crumb" href={`/projects/view?id=${encodeURIComponent(id)}`}>&larr; Project</a>
      <header className="vt-head">
        <div>
          <h1 className="vt-title">UI <strong>kit</strong></h1>
          <p className="vt-sub">Components for {host} that come with a measured fidelity score.</p>
        </div>
      </header>
      <Gate gate={gate} what="your kits" />
      {gate === null && status === 'error' && <ErrorNote error={error} code={code} />}
      {gate === null && data && (
        <div className="kt-stack">
          <StartCard info={data} host={host} busy={busy} onStart={start} blocked={blocked} events={events} error={runError} />
          {data.kits.length > 1 && (
            <div className="vt-card kt-history">
              <div className="vt-card-head"><h2>Previous kits</h2></div>
              <div className="vt-chips">
                {data.kits.filter((k) => k.status === 'done').map((k) => (
                  <button key={k.id} type="button" className={`vt-btn vt-btn-sm ${k.id === kitId ? '' : 'vt-btn-quiet'}`} onClick={() => setKitId(k.id)}>
                    {formatWhen(k.created_at)} · {k.overall ?? '–'}
                  </button>
                ))}
              </div>
            </div>
          )}
          {kitError && <p className="vt-error" role="alert">{kitError}</p>}
          {kit && (
            <>
              <Summary kit={kit} onDownload={onDownload} downloading={downloading} />
              <Gallery kit={kit} />
            </>
          )}
          {!kit && !kitError && !busy && !kitId && (
            <div className="vt-card vt-tone-grey"><p className="vt-note">No kit yet. Build one above and it will appear here with its scores.</p></div>
          )}
        </div>
      )}
    </>
  );
}
