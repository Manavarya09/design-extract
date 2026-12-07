'use client';

// The AI Design Assistant: a chat about one saved project. Answers stream in
// from /api/assistant; generated code shows in a code block with Copy and a
// live preview in a sandboxed iframe (scripts allowed, no same-origin).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, paywallFrom } from '../../../lib/api.js';
import { readJsonEvents } from '../../../lib/assistant/sse.js';
import { parseBlocks } from '../../../lib/assistant/render.js';
import { buildPreviewDoc, previewKind, PREVIEW_SANDBOX } from '../../../lib/assistant/preview.js';
import './assistant.css';

const SUGGESTIONS = [
  'What are the primary and secondary tokens?',
  'Find all button variants',
  'Explain the type hierarchy',
  'Find accessibility problems and suggest fixes',
  'Compare this brand with another of my projects',
  'Generate a React + Tailwind pricing section using these tokens',
];

function Inline({ runs }) {
  return runs.map((r, i) => (r.t === 'code' ? <code key={i}>{r.v}</code> : r.t === 'b' ? <strong key={i}>{r.v}</strong> : <span key={i}>{r.v}</span>));
}

function Code({ block, vars, streaming }) {
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);
  const kind = previewKind(block.lang);
  const doc = useMemo(() => (preview && kind ? buildPreviewDoc({ code: block.code, kind, vars }) : null), [preview, kind, block.code, vars]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch { /* clipboard blocked: the text is selectable */ }
  };
  return (
    <div className="as-code">
      <div className="as-code-bar">
        <span className="as-code-lang">{block.lang || 'code'}</span>
        <span className="as-code-actions">
          {kind && !streaming && (
            <button type="button" className="as-chip-btn" aria-pressed={preview} onClick={() => setPreview((p) => !p)}>
              {preview ? 'Hide preview' : 'Live preview'}
            </button>
          )}
          <button type="button" className="as-chip-btn" onClick={copy} aria-label="Copy code to clipboard">
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </span>
      </div>
      <pre tabIndex={0}><code>{block.code}</code></pre>
      {doc && (
        <div className="as-preview">
          <iframe title="Live preview of the generated component" sandbox={PREVIEW_SANDBOX} srcDoc={doc} loading="lazy" referrerPolicy="no-referrer" />
          <p className="as-preview-note">Preview runs in an isolated frame and loads Tailwind and React from a CDN.</p>
        </div>
      )}
    </div>
  );
}

function Message({ m, vars, streaming }) {
  const blocks = useMemo(() => parseBlocks(m.content), [m.content]);
  return (
    <li className={`as-msg as-msg-${m.role}`}>
      <span className="as-who">{m.role === 'user' ? 'You' : 'Assistant'}</span>
      <div className="as-body">
        {blocks.map((b, i) => {
          if (b.type === 'code') return <Code key={i} block={b} vars={vars} streaming={streaming && i === blocks.length - 1} />;
          if (b.type === 'ul') return <ul key={i}>{b.items.map((it, j) => <li key={j}><Inline runs={it} /></li>)}</ul>;
          if (b.type === 'ol') return <ol key={i}>{b.items.map((it, j) => <li key={j}><Inline runs={it} /></li>)}</ol>;
          if (b.type === 'h') return <p key={i} className="as-h"><Inline runs={b.inline} /></p>;
          return <p key={i}><Inline runs={b.inline} /></p>;
        })}
        {m.notice && <p className="as-notice">{m.notice}</p>}
        {m.tool && streaming && <p className="as-status">Looking at {m.tool.replace(/^get_|^find_/, '').replace(/_/g, ' ')}…</p>}
      </div>
      {m.meta && <span className="as-meta">{m.meta}</span>}
    </li>
  );
}

function KeySettings({ status, onChange }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const res = await apiFetch('/api/assistant/key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: value }) });
    const body = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) { setMsg({ error: true, text: body?.error || 'Could not save the key.' }); return; }
    setValue('');
    setMsg({ text: 'Saved. Your key is stored encrypted and never shown again.' });
    onChange();
  };
  const remove = async () => {
    setBusy(true); setMsg(null);
    const res = await apiFetch('/api/assistant/key', { method: 'DELETE' });
    setBusy(false);
    if (!res.ok) { setMsg({ error: true, text: 'Could not remove the key.' }); return; }
    setMsg({ text: 'Key removed.' });
    onChange();
  };

  return (
    <div className="as-keys">
      <p>
        Use your own OpenAI or Anthropic API key and messages cost no designlang credits. It is stored encrypted on the server and is never sent back to your browser.
      </p>
      {status?.savedKey && (
        <p className="as-saved">Saved key: <code>{status.savedKey}</code>{' '}
          <button type="button" className="as-link" onClick={remove} disabled={busy}>Remove</button>
        </p>
      )}
      {status && !status.canSaveKey ? (
        <p className="as-error" role="alert">Saving your own key is not set up on this server.</p>
      ) : (
        <form onSubmit={save} className="as-keyform">
          <label htmlFor="as-key-input" className="as-label">{status?.savedKey ? 'Replace key' : 'OpenAI or Anthropic API key'}</label>
          <div className="as-row">
            <input id="as-key-input" className="as-input" type="password" autoComplete="off" spellCheck={false} placeholder="sk-…" value={value} onChange={(e) => setValue(e.target.value)} maxLength={260} />
            <button type="submit" className="as-btn" disabled={busy || value.trim().length < 20}>{busy ? 'Saving…' : 'Save key'}</button>
          </div>
        </form>
      )}
      {msg && <p className={msg.error ? 'as-error' : 'as-ok'} role={msg.error ? 'alert' : 'status'}>{msg.text}</p>}
    </div>
  );
}

export default function AssistantPanel({ projectId }) {
  const [messages, setMessages] = useState([]);
  const [vars, setVars] = useState([]);
  const [status, setStatus] = useState(null);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('auto');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [showKeys, setShowKeys] = useState(false);
  const abortRef = useRef(null);
  const logRef = useRef(null);

  const loadStatus = useCallback(async () => {
    const res = await apiFetch('/api/assistant/key').catch(() => null);
    if (res?.ok) setStatus(await res.json().catch(() => null));
  }, []);

  useEffect(() => {
    let live = true;
    loadStatus();
    apiFetch(`/api/assistant?project=${encodeURIComponent(projectId)}`).then(async (res) => {
      if (!res.ok || !live) return;
      const body = await res.json().catch(() => null);
      if (!body || !live) return;
      setVars(body.vars || []);
      setMessages(body.messages.map((m) => ({ id: `h${m.id}`, role: m.role, content: m.content })));
    }).catch(() => {});
    return () => { live = false; abortRef.current?.abort(); };
  }, [projectId, loadStatus]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const noKey = status && !status.serverKey && !status.savedKey;

  const patchLast = (fn) => setMessages((all) => all.map((m, i) => (i === all.length - 1 ? fn(m) : m)));

  const send = async (text) => {
    const message = text.trim();
    if (!message || busy) return;
    setError(null);
    setBusy(true);
    setInput('');
    const controller = new AbortController();
    abortRef.current = controller;
    setMessages((all) => [...all, { id: `u${Date.now()}`, role: 'user', content: message }, { id: `a${Date.now()}`, role: 'assistant', content: '', pending: true }]);
    try {
      const res = await apiFetch('/api/assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ project: projectId, message, ...(mode !== 'auto' && { mode }) }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const paywall = await paywallFrom(res);
        const body = paywall || (await res.json().catch(() => null));
        if (body?.code === 'byok_required') setShowKeys(true);
        setError(body?.error || 'The assistant could not answer that.');
        setMessages((all) => all.slice(0, -2));
        setInput(message);
        return;
      }
      for await (const ev of readJsonEvents(res.body)) {
        if (ev.type === 'meta') { if (ev.vars) setVars(ev.vars); }
        else if (ev.type === 'text') patchLast((m) => ({ ...m, content: m.content + ev.text, tool: null }));
        else if (ev.type === 'tool') patchLast((m) => ({ ...m, tool: ev.name }));
        else if (ev.type === 'notice') patchLast((m) => ({ ...m, notice: ev.text }));
        else if (ev.type === 'error') {
          setError(ev.error + (ev.refunded ? ' You were not charged.' : ''));
          if (ev.code === 'byok_invalid') setShowKeys(true);
        } else if (ev.type === 'done') {
          const meta = ev.byo ? 'Your key · no credits' : `${ev.credits} ${ev.credits === 1 ? 'credit' : 'credits'}`;
          patchLast((m) => ({ ...m, meta: `${meta} · ${ev.mode === 'generate' ? 'component' : 'quick answer'}` }));
          loadStatus();
        }
      }
    } catch (err) {
      if (err?.name !== 'AbortError') setError('Lost the connection. Check your network and try again.');
    } finally {
      setBusy(false);
      abortRef.current = null;
      setMessages((all) => all.filter((m, i) => m.content || m.notice || i !== all.length - 1).map((m) => (m.pending ? { ...m, pending: false } : m)));
    }
  };

  const clear = async () => {
    abortRef.current?.abort();
    const res = await apiFetch(`/api/assistant?project=${encodeURIComponent(projectId)}`, { method: 'DELETE' });
    if (res.ok) { setMessages([]); setError(null); }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input); }
  };

  const credits = status?.credits;
  return (
    <section className="as-card" aria-labelledby="as-title">
      <div className="as-head">
        <div>
          <span className="as-eyebrow">AI Design Assistant</span>
          <h2 id="as-title">Ask about this design system</h2>
        </div>
        <div className="as-head-actions">
          {status?.savedKey
            ? <span className="as-pill">Your key · free</span>
            : status?.serverKey && credits ? <span className="as-pill">{Math.max(0, credits.limit - credits.used)} credits left</span> : null}
          <button type="button" className="as-btn as-btn-quiet" aria-expanded={showKeys} aria-controls="as-keys" onClick={() => setShowKeys((s) => !s)}>API key</button>
          {messages.length > 0 && <button type="button" className="as-btn as-btn-quiet" onClick={clear}>Clear</button>}
        </div>
      </div>

      {noKey && (
        <p className="as-banner" role="status">
          Bring your own key to use the assistant. Add an OpenAI or Anthropic API key under <strong>API key</strong>. It costs no credits.
        </p>
      )}
      {showKeys && <div id="as-keys"><KeySettings status={status} onChange={loadStatus} /></div>}

      <ol className="as-log" ref={logRef} role="log" aria-live="polite" aria-label="Conversation" tabIndex={0}>
        {messages.length === 0 && (
          <li className="as-empty">
            <p>Answers come from the tokens measured on this site. Nothing is guessed. Try one:</p>
            <div className="as-suggest">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="as-suggestion" onClick={() => send(s)} disabled={busy || noKey}>{s}</button>
              ))}
            </div>
          </li>
        )}
        {messages.map((m, i) => <Message key={m.id} m={m} vars={vars} streaming={busy && i === messages.length - 1} />)}
      </ol>

      {error && <p className="as-error" role="alert">{error}</p>}

      <form className="as-composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <label htmlFor="as-input" className="as-label">Message</label>
        <textarea id="as-input" className="as-textarea" rows={2} maxLength={4000} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown} placeholder="Ask about colours, type, components, accessibility…" disabled={busy} />
        <div className="as-row as-actions">
          <div role="radiogroup" aria-label="Answer type" className="as-modes">
            {[['auto', 'Auto'], ['ask', 'Ask · 1 credit'], ['generate', 'Component · 3 credits']].map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={mode === v} className="as-mode" onClick={() => setMode(v)}>{label}</button>
            ))}
          </div>
          {busy
            ? <button type="button" className="as-btn" onClick={() => abortRef.current?.abort()}>Stop</button>
            : <button type="submit" className="as-btn" disabled={!input.trim() || noKey}>Send</button>}
        </div>
        <p className="as-fine">{status?.savedKey ? 'Using your own key: no credits are spent.' : noKey ? 'Nothing is charged until a key is added.' : 'Quick answers cost 1 credit, generated components 3. With your own key they cost none.'}</p>
      </form>
    </section>
  );
}
