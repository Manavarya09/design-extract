'use client';

// Edge-states gallery: the 404 page, validation messages, loading skeletons,
// empty states, error toasts, and disabled and read-only controls, each with
// the colours, type and icons it uses. Nothing here was submitted: fields were
// only focused and typed into.

import {
  changeRows, colorChips, edgeSections, notFoundKind, notFoundNote, shapeLine, typeLine, validationSource,
} from '../../../lib/edge-view.js';
import { useBlobUrl } from './deep-hooks';
import './edge.css';

function Shot({ snapshotId, file, available, alt }) {
  const usable = file && available?.[file] !== false ? file : null;
  const { src, state } = useBlobUrl(usable ? `/api/vault/deep/${snapshotId}?f=${encodeURIComponent(usable)}` : null);
  return (
    <div className="ed-shot">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt={alt} /> : <span>{state === 'loading' ? 'Loading…' : (file ? 'Picture expired' : 'No picture kept')}</span>}
    </div>
  );
}

function Tokens({ tokens }) {
  if (!tokens) return null;
  const chips = colorChips(tokens);
  const icons = tokens.icons || [];
  return (
    <div className="ed-tokens">
      <div className="ed-swatches">
        {chips.map((c) => (
          <span key={c.role} className="ed-swatch" title={`${c.role} ${c.hex}`}>
            <i style={{ background: c.hex }} aria-hidden />{c.role} <code>{c.hex}</code>
          </span>
        ))}
      </div>
      <p className="vt-meta">{[typeLine(tokens), shapeLine(tokens)].filter(Boolean).join(' · ')}</p>
      {icons.length > 0 && (
        <p className="vt-meta">Icons: {icons.map((i) => `${i.kind}${i.size ? ` ${i.size}` : ''}${i.glyph ? ` ${i.glyph}` : ''}`).join(', ')}</p>
      )}
    </div>
  );
}

function Card({ title, chip, children, tone }) {
  return (
    <article className={`ed-card ${tone ? `ed-${tone}` : ''}`}>
      <div className="ed-card-head"><b className="vt-clip">{title}</b>{chip && <span className="vt-chip vt-chip-kind">{chip}</span>}</div>
      {children}
    </article>
  );
}

function Section({ id, label, count, children, empty }) {
  return (
    <section aria-labelledby={`ed-${id}`}>
      <h3 className="dp-h3" id={`ed-${id}`}>{label} <span className="ed-count">{count}</span></h3>
      {count ? <div className="ed-grid">{children}</div> : <p className="vt-note">{empty}</p>}
    </section>
  );
}

export default function EdgeStatesPanel({ snapshotId, data }) {
  const available = data.available || {};
  const nf = data.notFound;
  const counts = Object.fromEntries(edgeSections(data).map((s) => [s.id, s.count]));
  const fields = (data.validation?.fields || []).filter((f) => f.messages?.length || f.message);
  const controls = [...(data.controls?.disabled || []), ...(data.controls?.readonly || [])];
  const shotProps = { snapshotId, available };
  return (
    <div className="dp-stack">
      <ul className="ed-summary" aria-label="What was found">
        {edgeSections(data).map((s) => (
          <li key={s.id} className={s.count ? 'is-on' : ''}><b>{s.count}</b> {s.label}</li>
        ))}
      </ul>

      <Section id="notFound" label="404 page" count={counts.notFound} empty={notFoundNote(nf)}>
        {nf?.captured && (
          <Card title={nf.heading || nf.title || 'Not found'} chip={notFoundKind(nf)} tone="purple">
            <p className="vt-meta">{notFoundNote(nf)}</p>
            <Shot {...shotProps} file={nf.shot} alt="The 404 page" />
            {nf.text && <p className="vt-meta">{nf.text}</p>}
            <div className="ed-parts">
              {Object.entries(nf.parts || {}).map(([name, t]) => (
                <div key={name}><span className="ed-part">{name === 'art' ? 'illustration' : name}</span><Tokens tokens={t} /></div>
              ))}
            </div>
          </Card>
        )}
      </Section>

      <Section id="validation" label="Validation messages" count={counts.validation} empty="No client-side validation messages could be triggered without submitting.">
        {validationSource(data.validation, data.url) && <p className="vt-meta ed-wide">{validationSource(data.validation, data.url)}</p>}
        {fields.map((f, i) => (
          <Card key={`${f.label}-${i}`} title={f.label} chip={f.type}>
            <Shot {...shotProps} file={f.shot} alt={`Validation for ${f.label}`} />
            {(f.messages || []).map((m) => (
              <div key={m.trigger} className="ed-msg">
                <span className="vt-chip vt-chip-kind">{m.trigger === 'typed-invalid' ? `typed "${m.typed}"` : m.trigger === 'blur-empty' ? 'left empty' : m.trigger}</span>
                <b>{m.text}</b>
                <Tokens tokens={m.tokens} />
              </div>
            ))}
            {!f.messages?.length && f.message?.native && <p className="vt-meta">Only the browser’s own bubble: “{f.message.native}”</p>}
            {f.states?.invalid && <><span className="ed-part">invalid field</span><Tokens tokens={f.states.invalid} /></>}
          </Card>
        ))}
      </Section>

      <Section id="loading" label="Loading states" count={counts.loading} empty="No skeletons or spinners showed on a slowed connection.">
        {data.loading?.groups?.map((g) => (
          <Card key={g.selector} title={g.selector} chip={`${g.count} ${g.kind}${g.count === 1 ? '' : 's'}`} tone="lime">
            {data.loading.shot && g === data.loading.groups[0] && <Shot {...shotProps} file={data.loading.shot} alt="A loading state" />}
            <p className="vt-meta">{g.motion?.animation || 'No animation'}{g.motion?.gradient ? ', gradient shimmer' : ''}</p>
            <Tokens tokens={g.tokens} />
          </Card>
        ))}
      </Section>

      <Section id="empty" label="Empty states" count={counts.empty} empty="No empty states were found.">
        {data.empty?.map((e, i) => (
          <Card key={`${e.text}-${i}`} title={e.text} chip={e.provoked ? 'from a search' : (e.hasArt ? 'with art' : null)}>
            <Shot {...shotProps} file={e.shot} alt={`Empty state: ${e.text}`} />
            {e.cta && <p className="vt-meta">Action: {e.cta}</p>}
            <Tokens tokens={e.tokens} />
          </Card>
        ))}
      </Section>

      <Section id="toasts" label="Error toasts" count={counts.toasts} empty="No toast could be triggered safely.">
        {data.toasts?.map((t, i) => (
          <Card key={`${t.text}-${i}`} title={t.text} chip={t.kind}>
            <Shot {...shotProps} file={t.shot} alt={`Toast: ${t.text}`} />
            <p className="vt-meta">Shown after pressing “{t.trigger}” with the network off.</p>
            <Tokens tokens={t.tokens} />
          </Card>
        ))}
      </Section>

      <Section id="controls" label="Disabled and read-only" count={counts.controls} empty="No disabled or read-only controls on this page.">
        {controls.map((c, i) => (
          <Card key={`${c.selector}-${i}`} title={c.label || c.selector} chip={c.kind}>
            <Tokens tokens={c.tokens} />
            {changeRows(c.changes).length > 0 && (
              <table className="dp-table"><tbody>
                {changeRows(c.changes).map((r) => (
                  <tr key={r.path}>
                    <th scope="row">{r.label}</th>
                    <td>{r.fromHex && <i className="dp-dot" style={{ background: r.fromHex }} aria-hidden />}<code>{r.fromHex || r.from}</code></td>
                    <td aria-hidden>→</td>
                    <td>{r.toHex && <i className="dp-dot" style={{ background: r.toHex }} aria-hidden />}<code>{r.toHex || r.to}</code></td>
                  </tr>
                ))}
              </tbody></table>
            )}
          </Card>
        ))}
      </Section>

      <details className="dp-safety">
        <summary>Safety</summary>
        <p className="vt-meta">
          Nothing was submitted. {(data.usage?.blockedRequests ?? 0) + (data.usage?.writesBlocked ?? 0)} writes (analytics beacons included) and {data.usage?.submitsBlocked ?? 0} form submits the page tried were stopped.
          Sign-in, payment and password fields were skipped.
        </p>
        {data.validation?.skipped?.length ? (
          <ul className="vt-suppressed">{data.validation.skipped.map((s, i) => <li key={i}>{s.label} ({s.reason})</li>)}</ul>
        ) : null}
      </details>
    </div>
  );
}
