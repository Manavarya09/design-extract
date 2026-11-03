'use client';

// Interactions gallery: what opened (menus, modals, tabs, accordions,
// tooltips), the hover/focus/active/disabled styles per component type as
// chips you can open, and the scroll animations with a video player and
// copy-code buttons for Framer Motion and CSS @keyframes.

import { useState } from 'react';
import { chipsFor, cssColorToHex, formatBytes, keptUntil, panelFacts, stateRows } from '../../../lib/deep-view.js';
import { CopyButton, useBlobUrl } from './deep-hooks';

const KIND_LABEL = { menu: 'Menu', modal: 'Modal', tab: 'Tab', accordion: 'Accordion', tooltip: 'Tooltip' };

function OpenedCard({ snapshotId, item, available }) {
  const file = item.shot && available?.[item.shot] !== false ? item.shot : null;
  const { src, state } = useBlobUrl(file ? `/api/vault/deep/${snapshotId}?f=${encodeURIComponent(file)}` : null);
  return (
    <article className="dp-opened">
      <div className="dp-opened-shot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src ? <img src={src} alt={`${KIND_LABEL[item.kind] || item.kind} "${item.label}" opened`} /> : (
          <span>{state === 'loading' ? 'Loading…' : (item.opened ? 'No picture kept' : 'Nothing visible opened')}</span>
        )}
      </div>
      <div className="dp-opened-meta">
        <span className="vt-chip vt-chip-kind">{KIND_LABEL[item.kind] || item.kind}</span>
        <b className="vt-clip">{item.label}</b>
        <span className="vt-meta">{panelFacts(item)}</span>
      </div>
    </article>
  );
}

function StateDetail({ variant, name }) {
  const state = variant.states?.[name];
  const rows = stateRows(state);
  if (!rows.length) {
    return <p className="vt-note">{state?.synthetic ? 'This page has no disabled control of this type, so there is no real disabled style to show.' : 'No style change.'}</p>;
  }
  return (
    <table className="dp-table">
      <tbody>
        {rows.map((r) => (
          <tr key={r.prop}>
            <th scope="row">{r.label}</th>
            <td>{r.fromHex && <i className="dp-dot" style={{ background: r.fromHex }} aria-hidden />}<code>{r.fromHex || r.from}</code></td>
            <td aria-hidden>→</td>
            <td>{r.toHex && <i className="dp-dot" style={{ background: r.toHex }} aria-hidden />}<code>{r.toHex || r.to}</code></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ComponentCard({ group }) {
  const [open, setOpen] = useState(null); // { v, name }
  const variant = open ? group.variants[open.v] : null;
  const chips = chipsFor(group);
  return (
    <article className="dp-comp">
      <div className="dp-comp-head">
        <b>{group.type}</b>
        <span className="vt-meta">{group.variants.length} {group.variants.length === 1 ? 'variant' : 'variants'}</span>
      </div>
      {group.variants.map((v, vi) => {
        const bg = cssColorToHex(v.default?.backgroundColor);
        const fg = cssColorToHex(v.default?.color);
        return (
          <div className="dp-variant" key={`${v.label}-${vi}`}>
            <span className="dp-sample" style={{ background: bg || 'var(--raised)', color: fg || 'var(--fg)', borderRadius: v.default?.borderRadius }}>{v.label || group.type}</span>
            <div className="dp-chips">
              {chipsFor(v).map((c) => (
                <button
                  key={c.name} type="button" disabled={!c.present}
                  className={`dp-chip ${c.present ? 'is-on' : ''} ${open && open.v === vi && open.name === c.name ? 'is-open' : ''}`}
                  aria-pressed={!!(open && open.v === vi && open.name === c.name)}
                  onClick={() => setOpen(open && open.v === vi && open.name === c.name ? null : { v: vi, name: c.name })}
                >{c.name}</button>
              ))}
            </div>
          </div>
        );
      })}
      {variant && (
        <div className="dp-detail">
          <StateDetail variant={variant} name={open.name} />
          {open.name === 'focus' && variant.states?.focus?.ring && (
            <p className="vt-meta">{variant.states.focus.ring.browserDefault ? 'The browser’s default focus ring.' : `Focus ring from ${variant.states.focus.ring.source}.`}</p>
          )}
        </div>
      )}
      {!chips.some((c) => c.present) && <p className="vt-meta">No hover, focus, active or disabled style found.</p>}
    </article>
  );
}

function AnimationCard({ anim }) {
  const [tab, setTab] = useState('framer');
  const code = tab === 'framer' ? anim.code?.framer : anim.code?.css;
  return (
    <article className="dp-anim">
      <div className="dp-anim-head">
        <b className="vt-clip">{anim.name}</b>
        <span className="vt-chip vt-chip-kind">{anim.trigger === 'load' ? 'On load' : 'On scroll'}</span>
        <span className="vt-meta">{anim.durationMs}ms, {anim.easing}{anim.estimated ? ', timing estimated' : ''}</span>
      </div>
      <code className="dp-selector vt-clip">{anim.selector}</code>
      <div className="dp-anim-tabs" role="tablist" aria-label="Code format">
        <button type="button" role="tab" aria-selected={tab === 'framer'} className="dp-seg" onClick={() => setTab('framer')}>Framer Motion</button>
        <button type="button" role="tab" aria-selected={tab === 'css'} className="dp-seg" onClick={() => setTab('css')}>CSS @keyframes</button>
        <CopyButton text={code || ''} id={anim.id} />
      </div>
      <pre className="dp-pre"><code>{code}</code></pre>
    </article>
  );
}

function ScrollVideo({ snapshotId, scroll, available }) {
  const v = scroll?.video;
  const file = v?.file && available?.[v.file] !== false ? v.file : null;
  const { src, state } = useBlobUrl(file ? `/api/vault/deep/${snapshotId}?f=${encodeURIComponent(file)}` : null);
  if (!v && !scroll?.videoSkipped) return null;
  if (!v) {
    return <p className="vt-note">{scroll.videoSkipped === 'too_large' ? 'The scroll recording was over the size limit, so only the animations were kept.' : 'No scroll recording was kept.'}</p>;
  }
  return (
    <div className="dp-video">
      {src ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video src={src} controls playsInline loop muted preload="metadata" aria-label="The page being scrolled" />
      ) : (
        <div className="vt-shot-empty">{state === 'loading' ? 'Loading video…' : 'This video has expired. The animations below are still here.'}</div>
      )}
      <p className="vt-meta">{formatBytes(v.bytes)}, about {Math.round((v.durationMs || 0) / 1000)}s. {file ? keptUntil(v.expiresAt) : ''}</p>
    </div>
  );
}

export default function InteractionsPanel({ snapshotId, data }) {
  const opened = data.opened || [];
  const states = data.states || [];
  const anims = data.scroll?.animations || [];
  const available = data.available || {};
  return (
    <div className="dp-stack">
      <section aria-label="Opened components">
        <h3 className="dp-h3">Opened</h3>
        {opened.length ? (
          <div className="dp-gallery">
            {opened.map((item) => <OpenedCard key={item.id} snapshotId={snapshotId} item={item} available={available} />)}
          </div>
        ) : <p className="vt-note">No menus, modals, tabs, accordions or tooltips could be opened safely on this page.</p>}
      </section>

      <section aria-label="Component states">
        <h3 className="dp-h3">States per component</h3>
        {states.length ? <div className="dp-comps">{states.map((g) => <ComponentCard key={g.type} group={g} />)}</div> : <p className="vt-note">No components to record states for.</p>}
      </section>

      <section aria-label="Scroll animations">
        <h3 className="dp-h3">Scroll animations</h3>
        <ScrollVideo snapshotId={snapshotId} scroll={data.scroll} available={available} />
        {anims.length ? <div className="dp-anims">{anims.map((a) => <AnimationCard key={a.id} anim={a} />)}</div>
          : <p className="vt-note">No scroll-triggered animations were found.</p>}
      </section>

      <details className="dp-safety">
        <summary>Skipped for safety ({data.skipped?.length || 0})</summary>
        <p className="vt-meta">
          {data.usage?.actions ?? 0} actions of {data.caps?.maxActions ?? 24} allowed. Forms were never submitted and links off the page were never followed
          ({data.usage?.blockedRequests ?? 0} writes and {data.usage?.blockedNavigations ?? 0} navigations blocked).
        </p>
        {data.skipped?.length ? (
          <ul className="vt-suppressed">
            {data.skipped.map((s, i) => <li key={i}>{s.kind ? `${s.kind}: ` : ''}{s.label || 'control'} ({s.reason})</li>)}
          </ul>
        ) : null}
      </details>
    </div>
  );
}
