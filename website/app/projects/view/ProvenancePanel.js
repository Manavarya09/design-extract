'use client';

// "Where does this come from": a list of the top tokens, and a drawer for the
// one you pick with the winning rule, the var() chain, the rules it beat and
// the original source line when a source map is public.

import { useEffect, useRef, useState } from 'react';
import {
  chainNodes, fileLabel, kindLabel, originalLabel, specificityLabel, swatchOf, tokenTitle, winnerSummary,
} from '../../../lib/edge-view.js';
import { CopyButton } from './deep-hooks';
import './edge.css';

function Location({ file }) {
  const orig = originalLabel(file);
  return (
    <span className="pv-loc">
      <code>{fileLabel(file)}</code>
      {orig && <span className="vt-chip vt-chip-pin" title="From the public source map">source {orig}</span>}
    </span>
  );
}

function Drawer({ token, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const nodes = chainNodes(token.chain, token.value);
  const swatch = swatchOf(token);
  return (
    <div className="pv-scrim" onClick={onClose}>
      <aside className="pv-drawer" role="dialog" aria-modal="true" aria-labelledby="pv-title" onClick={(e) => e.stopPropagation()}>
        <div className="pv-drawer-head">
          <div>
            <p className="vt-meta">Where does this come from</p>
            <h3 id="pv-title">{swatch && <i className="pv-dot" style={{ background: swatch }} aria-hidden />}{tokenTitle(token)}</h3>
            <code className="pv-token-value">{token.value}</code>
          </div>
          <button ref={closeRef} type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={onClose}>Close</button>
        </div>

        <section className="pv-block pv-win" aria-label="Winning rule">
          <span className="vt-chip vt-chip-pin">Winning rule</span>
          <p className="pv-sel"><code>{winnerSummary(token)}</code></p>
          <p className="vt-meta">{token.prop}: <code>{token.declared}</code> {specificityLabel(token.winner.specificity)}</p>
          <Location file={token.winner.file} />
          {token.alsoFrom?.length > 0 && (
            <p className="vt-meta">Other nodes with this value get it from {token.alsoFrom.map((a) => a.selector).join(', ')}.</p>
          )}
        </section>

        {nodes.length > 0 && (
          <section className="pv-block" aria-label="Variable chain">
            <h4>Variable chain</h4>
            <ol className="pv-chain">
              {nodes.map((n, i) => (
                <li key={i} className={`pv-node pv-${n.kind}`}>
                  {n.kind === 'value' && swatchOf({ kind: 'color', value: n.text }) && <i className="pv-dot" style={{ background: swatchOf({ kind: 'color', value: n.text }) }} aria-hidden />}
                  <code>{n.text}</code>
                </li>
              ))}
            </ol>
            <ul className="pv-steps">
              {token.chain.steps.map((s) => (
                <li key={s.name}><code>{s.name}: {s.declared}</code>{s.source && <> <span className="vt-meta">set by <code>{s.source.selector}</code></span> <Location file={s.source.file} /></>}</li>
              ))}
            </ul>
            {token.chain.fallbackUsed && <p className="vt-note">A fallback value is used for {token.chain.unresolved.join(', ')}, which is not set.</p>}
            <CopyButton text={token.chain.display} id={`chain-${token.id}`} label="Copy chain" />
          </section>
        )}

        <section className="pv-block" aria-label="Overridden rules">
          <h4>Overridden ({token.overridden.length})</h4>
          {token.overridden.length ? (
            <ul className="pv-over">
              {token.overridden.map((o, i) => (
                <li key={i}>
                  <code>{o.selector}</code> <span className="vt-meta">{o.prop || token.prop}: {o.declared} {specificityLabel(o.specificity)}</span>
                  <span className="pv-reason">{o.reason}</span>
                  <Location file={o.file} />
                </li>
              ))}
            </ul>
          ) : <p className="vt-note">Nothing else sets this property on the node.</p>}
        </section>
      </aside>
    </div>
  );
}

export default function ProvenancePanel({ data }) {
  const [open, setOpen] = useState(null);
  const tokens = data.tokens || [];
  const opener = useRef(null);
  const close = () => { setOpen(null); opener.current?.focus(); };
  return (
    <div className="dp-stack">
      <section aria-label="Tokens">
        <h3 className="dp-h3">Top tokens <span className="ed-count">{tokens.length}</span></h3>
        {tokens.length ? (
          <ul className="pv-list">
            {tokens.map((t) => (
              <li key={`${t.id}-${t.role}`}>
                <button type="button" className="pv-row" onClick={(e) => { opener.current = e.currentTarget; setOpen(t); }}>
                  <span className="pv-swatch">{swatchOf(t) ? <i style={{ background: swatchOf(t) }} aria-hidden /> : <b aria-hidden>{kindLabel(t.kind)[0]}</b>}</span>
                  <span className="pv-row-main">
                    <b className="vt-clip">{tokenTitle(t)}</b>
                    <span className="vt-meta vt-clip">{t.value}</span>
                  </span>
                  <span className="pv-row-where vt-clip"><code>{t.winner.selector}</code><span className="vt-meta">{fileLabel(t.winner.file)}</span></span>
                  {t.chain?.chain?.length > 0 && <span className="vt-chip vt-chip-kind">var chain</span>}
                  {t.winner.file?.original && <span className="vt-chip vt-chip-pin">source map</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="vt-note">No tokens could be traced to a rule.</p>}
      </section>
      <details className="dp-safety">
        <summary>Stylesheets read ({data.sheets?.length || 0})</summary>
        <ul className="vt-suppressed">
          {(data.sheets || []).map((s, i) => (
            <li key={i}>{s.inline ? 'inline <style> in the page' : fileLabel({ url: s.url, line: 0 }).replace(/:0$/, '')} (source map: {s.sourceMap})</li>
          ))}
        </ul>
      </details>
      {open && <Drawer token={open} onClose={close} />}
    </div>
  );
}
