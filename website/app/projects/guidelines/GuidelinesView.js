'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorNote, Gate, vaultFetch, useVaultData } from '../vault-ui';
import useCopy from '../../components/share/useCopy';
import { API_BASE, apiFetch, openPaywall } from '../../../lib/api.js';
import { chapterNumber } from '../../../lib/guidelines/chapters.js';
import { css, renderChapter, renderFigures, scopeCss } from '../../../lib/guidelines/html.js';
import { runsOf } from '../../../lib/guidelines/validate.js';
import './guidelines.css';

const SCOPE = '.gl-doc';
const STYLE = scopeCss(css('#1b1d3a', '#8a4fe0'), SCOPE);

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

const KIND = { lead: 'Lead', p: 'Paragraph', rule: 'Rule' };

function Chip({ fact, id }) {
  if (!fact) return null;
  return (
    <span className="chip" title={`${fact.label} (${id})`}>
      {fact.swatch ? <i style={{ background: fact.swatch }} /> : null}
      {fact.text}
    </span>
  );
}

function Runs({ doc, text }) {
  return runsOf(text, doc.ledger).map((r, i) => (r.t === 'chip'
    ? <Chip key={i} fact={doc.ledger.facts[r.id]} id={r.id} />
    : <span key={i}>{r.v}</span>));
}

// One editable block: a textarea with a live preview, saved when you leave it.
function BlockEditor({ doc, chapter, block, onSave, onRemove, busy }) {
  const [text, setText] = useState(block.text);
  const [error, setError] = useState('');
  const ref = useRef(null);
  useEffect(() => { setText(block.text); }, [block.text]);

  const facts = (doc.ledger.byChapter[chapter.id] || []).filter((id) => doc.ledger.facts[id]);
  const insert = (id) => {
    const el = ref.current;
    const marker = `{{${id}}}`;
    const at = el ? el.selectionStart : text.length;
    const next = `${text.slice(0, at)}${marker}${text.slice(el ? el.selectionEnd : at)}`;
    setText(next);
  };

  const save = async () => {
    if (text === block.text) return;
    setError('');
    const err = await onSave(block.id, text);
    if (err) setError(err);
  };

  return (
    <div className="gl-block">
      <header>
        <span>{KIND[block.kind] || 'Paragraph'} {block.edited ? <span className="gl-edited">edited</span> : null}</span>
        <button type="button" className="gl-mini gl-danger" onClick={() => onRemove(block.id)} disabled={busy}>Remove</button>
      </header>
      <textarea
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        aria-label={`Edit ${chapter.title} ${KIND[block.kind] || 'paragraph'}`}
        maxLength={600}
      />
      <div className="gl-tools">
        <select className="gl-mini" aria-label="Insert a measured value" value="" onChange={(e) => e.target.value && insert(e.target.value)}>
          <option value="">Insert a measured value…</option>
          {facts.map((id) => <option key={id} value={id}>{doc.ledger.facts[id].label}: {doc.ledger.facts[id].text}</option>)}
        </select>
        <button type="button" className="gl-mini gl-primary" onClick={save} disabled={busy || text === block.text}>Save</button>
      </div>
      <div className="gl-preview"><Runs doc={doc} text={text} /></div>
      {error ? <div className="gl-flag" role="alert">{error}</div> : null}
      {block.flags?.length ? (
        <div className="gl-flag">
          {block.flags.some((f) => f.reason === 'value_not_in_data') ? 'This text has a value that is not in the measured data. It is kept, but it is not backed by a measurement.' : 'This text names a measurement that does not exist.'}
        </div>
      ) : null}
    </div>
  );
}

function ChapterEdit({ doc, chapter, num, onSave, onRemove, onRegenerate, cost, busy }) {
  const editable = chapter.status === 'ai';
  const [fresh, setFresh] = useState(false);
  useEffect(() => { setFresh(false); }, [chapter.blocks.length]);
  if (!editable) return <div dangerouslySetInnerHTML={{ __html: renderChapter(doc, chapter) }} />;
  const hasEdits = chapter.blocks.some((b) => b.edited);
  return (
    <section className="chapter" id={chapter.id}>
      <div className="gl-chaphead">
        <div><div className="num">{num}</div><h2>{chapter.title}</h2></div>
        <button
          type="button"
          className="gl-mini"
          disabled={busy}
          onClick={() => {
            if (hasEdits && !window.confirm('Writing this chapter again replaces your edits to it. Continue?')) return;
            setFresh(true);
            onRegenerate(chapter.id);
          }}
        >
          {busy && fresh ? 'Writing…' : `Write again (${cost.section} credit)`}
        </button>
      </div>
      <div className="gl-edit">
        {chapter.blocks.map((b) => (
          <BlockEditor key={b.id} doc={doc} chapter={chapter} block={b} onSave={(id, text) => onSave(chapter.id, id, text)} onRemove={(id) => onRemove(chapter.id, id)} busy={busy} />
        ))}
        {!chapter.blocks.length ? <p className="empty">Every block is removed. Write the chapter again to fill it.</p> : null}
      </div>
      <div dangerouslySetInnerHTML={{ __html: renderFigures(doc, chapter) }} />
    </section>
  );
}

function SharePanel({ doc, canWhiteLabel, whiteLabel }) {
  const [links, setLinks] = useState(null);
  const [fresh, setFresh] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, copy] = useCopy();
  const base = (API_BASE || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');

  const load = useCallback(async () => {
    const r = await vaultFetch(`/api/guidelines/${doc.id}/share`);
    if (r.ok) setLinks(r.body.shares); else setError(r.body?.error || 'Could not load the links.');
  }, [doc.id]);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setBusy(true); setError('');
    const r = await vaultFetch(`/api/guidelines/${doc.id}/share`, { method: 'POST', body: JSON.stringify({ white_label: whiteLabel }) });
    setBusy(false);
    if (!r.ok) { setError(r.body?.error || 'Could not create the link.'); return; }
    setFresh(`${base}${r.body.path}`);
    load();
  };
  const revoke = async (id) => {
    setBusy(true);
    const r = await vaultFetch(`/api/guidelines/${doc.id}/share?share=${encodeURIComponent(id)}`, { method: 'DELETE' });
    setBusy(false);
    if (!r.ok) setError(r.body?.error || 'Could not revoke the link.'); else { setFresh(null); load(); }
  };

  return (
    <section className="vt-card vt-tone-grey gl-panel" aria-labelledby="gl-share">
      <div className="vt-card-head"><h2 id="gl-share">Public link</h2><p>Anyone with the link can read it until you revoke it</p></div>
      <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={create} disabled={busy}>
        {whiteLabel && canWhiteLabel ? 'Create a white-label link' : 'Create a public link'}
      </button>
      {fresh ? (
        <div className="gl-url" role="status">
          <a href={fresh} target="_blank" rel="noreferrer">{fresh}</a>
          <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => copy(fresh, 'url')}>{copied === 'url' ? 'Copied' : 'Copy'}</button>
        </div>
      ) : null}
      {fresh ? <p className="vt-meta" style={{ marginTop: 8 }}>This is the only time the link is shown. Add <code>/pdf</code> or <code>/md</code> to it for the other formats.</p> : null}
      <ErrorNote error={error} />
      {links?.length ? (
        <ul className="gl-links">
          {links.map((l) => (
            <li key={l.id} className={l.revoked_at ? 'gl-revoked' : ''}>
              <span>{l.white_label ? 'White label' : 'designlang'} link · created {new Date(l.created_at).toLocaleDateString()} · {l.view_count} {l.view_count === 1 ? 'view' : 'views'}</span>
              {l.revoked_at ? <span>Revoked</span> : <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => revoke(l.id)} disabled={busy}>Revoke</button>}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function GuidelinesView() {
  const id = useQueryParam('id');
  const { gate, status, data, error, code, refetch } = useVaultData(id ? `/api/guidelines?project=${encodeURIComponent(id)}` : null);
  const [doc, setDoc] = useState(null);
  const [working, setWorking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const [edit, setEdit] = useState(false);
  const [whiteLabel, setWhiteLabel] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => { if (data) setDoc(data.document || null); }, [data]);

  const cost = data?.cost || { document: 5, section: 1 };
  const canEdit = data ? ['editor', 'admin', 'owner'].includes(data.role) : false;

  const generate = async (force) => {
    if (force && !window.confirm(`Write the whole document again for ${cost.document} credits? Your edits will be replaced.`)) return;
    setWorking(true); setProblem(''); setNote('');
    const r = await vaultFetch('/api/guidelines', { method: 'POST', body: JSON.stringify({ project: id, force: !!force }) });
    setWorking(false);
    if (!r.ok) { setProblem(r.body?.error || 'Could not write the guidelines.'); return; }
    setDoc(r.body.document);
    setNote(r.body.cached ? 'This snapshot already has guidelines, so nothing was charged.' : `Written. ${r.body.credits} credits used.`);
    refetch();
  };

  const patch = async (payload) => {
    setBusy(true);
    const r = await vaultFetch(`/api/guidelines/${doc.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    setBusy(false);
    if (!r.ok) return r.body?.error || 'Could not save.';
    setDoc(r.body.document);
    return null;
  };
  const saveBlock = (chapter, block, text) => patch({ chapter, block, text });
  const removeBlock = async (chapter, block) => { const err = await patch({ chapter, block, remove: true }); if (err) setProblem(err); };

  const regenerate = async (chapter) => {
    setBusy(true); setProblem(''); setNote('');
    const r = await vaultFetch(`/api/guidelines/${doc.id}/section`, { method: 'POST', body: JSON.stringify({ chapter }) });
    setBusy(false);
    if (!r.ok) { setProblem(r.body?.error || 'Could not write that chapter.'); return; }
    setDoc(r.body.document);
    setNote(`Chapter written again. ${r.body.credits} credit used.`);
  };

  const download = async (format) => {
    setProblem('');
    try {
      const res = await apiFetch(`/api/guidelines/${doc.id}/export?format=${format}${whiteLabel ? '&white_label=1' : ''}`);
      if (res.status === 401) { openPaywall('sign_in'); return; }
      if (!res.ok) { setProblem((await res.json().catch(() => null))?.error || 'The export failed.'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.content.host || 'brand'}-guidelines.${format}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setProblem('Could not reach designlang. Check your connection and try again.');
    }
  };

  const content = doc?.content;
  const chapters = useMemo(() => (content ? content.chapters.filter((c) => c.blocks.length || c.note) : []), [content]);
  const html = useMemo(() => (content ? Object.fromEntries(chapters.map((c) => [c.id, renderChapter(content, c)])) : {}), [content, chapters]);

  return (
    <>
      <a className="vt-crumb" href={id ? `/projects/view?id=${encodeURIComponent(id)}` : '/projects'}>&larr; Back to the project</a>
      <header className="vt-head">
        <div>
          <h1 className="vt-title">Brand <strong>guidelines</strong></h1>
          <p className="vt-sub">A document written from this site&apos;s measured design system. Every claim carries a chip with the value it rests on.</p>
        </div>
      </header>

      <Gate gate={gate} what="brand guidelines" />
      {id === '' ? <p className="vt-note">Open this page from a project.</p> : null}
      {status === 'loading' && !doc ? <p className="vt-note" role="status">Loading…</p> : null}
      {status === 'error' ? <ErrorNote error={error} code={code} /> : null}

      {status === 'ready' && data && !data.hasSnapshot ? (
        <div className="vt-empty vt-tone-purple"><h2>Read the site first</h2><p>Guidelines are written from a saved snapshot, and this project has none yet.</p></div>
      ) : null}

      {working ? (
        <div className="vt-card gl-working" role="status" aria-live="polite">
          <div className="gl-spin" aria-hidden />
          <h2>Writing your guidelines</h2>
          <p className="vt-note">Reading the measured values and writing nine chapters. This takes up to a minute. If it fails, you are not charged.</p>
        </div>
      ) : null}

      {status === 'ready' && data?.hasSnapshot && !doc && !working ? (
        <>
          <section className="gl-hero">
            <span className="gl-cost">{cost.document} credits · free if this snapshot was already written</span>
            <h2>Turn this design system into guidelines</h2>
            <p>Brand overview, logo, colour roles and ratios, type, spacing, components, motion, voice, accessibility and do and don&apos;t, each sentence tied to a value that was measured.</p>
            {canEdit ? <button type="button" className="vt-btn" onClick={() => generate(false)}>Write the guidelines</button> : <p>Ask an editor in this workspace to write them.</p>}
          </section>
          <div className="gl-steps">
            <div className="vt-card vt-tone-purple"><h3>Cited, not guessed</h3><p>The writer only sees validated fields. A value it makes up is removed before you see it.</p></div>
            <div className="vt-card vt-tone-lime"><h3>Yours to edit</h3><p>Change any sentence, or write one chapter again for {cost.section} credit.</p></div>
            <div className="vt-card vt-tone-grey"><h3>Ready to hand over</h3><p>A public link you can revoke, a PDF and Markdown. White label on agency plans.</p></div>
          </div>
        </>
      ) : null}

      <ErrorNote error={problem} />
      {note ? <p className="vt-note" role="status">{note}</p> : null}

      {doc && !working ? (
        <>
          {data?.stale ? (
            <div className="gl-banner gl-warn">
              <span>The site has been read again since these were written.</span>
              {canEdit ? <button type="button" className="vt-btn vt-btn-navy vt-btn-sm" onClick={() => generate(false)}>Write for the latest snapshot ({cost.document} credits)</button> : null}
            </div>
          ) : null}

          <div className="gl-bar" role="toolbar" aria-label="Guidelines actions">
            <span className="gl-title">{content.host || 'Brand guidelines'}</span>
            {data?.canWhiteLabel ? (
              <label className="gl-toggle"><input type="checkbox" checked={whiteLabel} onChange={(e) => setWhiteLabel(e.target.checked)} /> White label</label>
            ) : null}
            <div className="gl-group">
              {canEdit ? <button type="button" className={`vt-btn vt-btn-sm ${edit ? 'vt-btn-navy' : 'vt-btn-quiet'}`} aria-pressed={edit} onClick={() => setEdit(!edit)}>{edit ? 'Done editing' : 'Edit'}</button> : null}
              <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => download('pdf')}>PDF</button>
              <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => download('md')}>Markdown</button>
              <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => download('html')}>HTML</button>
              {canEdit ? <button type="button" className={`vt-btn vt-btn-sm ${sharing ? 'vt-btn-navy' : ''}`} aria-expanded={sharing} onClick={() => setSharing(!sharing)}>Share</button> : null}
            </div>
          </div>

          {sharing ? <SharePanel doc={doc} canWhiteLabel={!!data?.canWhiteLabel} whiteLabel={whiteLabel} /> : null}

          <style>{STYLE}</style>
          <div className="gl-doc">
            <div className="shell">
              <header className="cover">
                <span className="tag">Every claim cites a measured value</span>
                <h1>{`Brand guidelines for ${content.host || 'this site'}`}</h1>
                <p>{content.capturedAt ? `Measured ${String(content.capturedAt).slice(0, 10)}` : ''}</p>
              </header>
              <nav className="toc" aria-label="Contents">
                <b>Contents</b>
                {chapters.map((c) => <a key={c.id} href={`#${c.id}`}><span>{chapterNumber(content, c.id)}</span>{c.title}</a>)}
              </nav>
              <main>
                {chapters.map((c) => (edit && canEdit
                  ? <ChapterEdit key={c.id} doc={content} chapter={c} num={chapterNumber(content, c.id)} onSave={saveBlock} onRemove={removeBlock} onRegenerate={regenerate} cost={cost} busy={busy} />
                  : <div key={c.id} dangerouslySetInnerHTML={{ __html: html[c.id] }} />))}
              </main>
              <p className="foot">Made with <b>designlang</b></p>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
