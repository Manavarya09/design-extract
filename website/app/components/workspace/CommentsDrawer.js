'use client';

// Comments on the snapshot you are looking at, in a drawer: on the whole
// snapshot, on one token (a colour, a font) or on one component. People are
// @mentioned by the start of their email and get an email. Viewers can read;
// editors and above can write. Other parts of the page open the drawer for a
// token with openComments({ kind: 'token', key: 'colors.role.primary' }).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { vaultFetch } from '../../projects/vault-ui';
import { formatWhen } from '../../../lib/vault/view.js';
import { canDeleteComment, canEditComment } from '../../../lib/workspace/permissions.js';
import '../../workspace/workspace.css';

export const COMMENTS_EVENT = 'designlang:comments';

export function openComments(target) {
  window.dispatchEvent(new CustomEvent(COMMENTS_EVENT, { detail: target || {} }));
}

const FILTERS = [['all', 'All'], ['token', 'Tokens'], ['component', 'Components'], ['snapshot', 'Snapshot']];

function Body({ text, handles }) {
  // @handle that belongs to someone in the workspace is highlighted.
  const parts = String(text).split(/(@[a-z0-9][a-z0-9._-]*)/gi);
  return (
    <p className="cm-body">
      {parts.map((p, i) => (p.startsWith('@') && handles.has(p.slice(1).toLowerCase().replace(/[._-]+$/, ''))
        ? <span key={i} className="cm-mention">{p}</span>
        : p))}
    </p>
  );
}

function targetName(c) {
  if (c.target_kind === 'token') return `Token ${c.target_key}`;
  if (c.target_kind === 'component') return `Component ${c.target_key}`;
  return 'Whole snapshot';
}

export default function CommentsDrawer({ snapshot }) {
  const snapshotId = snapshot?.id;
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState({ kind: 'snapshot', key: '', body: '', parent: null });
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const drawerRef = useRef(null);
  const openerRef = useRef(null);
  const bodyRef = useRef(null);

  const load = useCallback(async () => {
    if (!snapshotId) return;
    const res = await vaultFetch(`/api/comments?snapshot=${encodeURIComponent(snapshotId)}`);
    if (res.ok) { setData(res.body); setError(null); } else { setData(null); setError(res.body); }
  }, [snapshotId]);

  useEffect(() => { setData(null); load(); }, [load]);

  // ?comments=1 (from a mention email) opens the drawer.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('comments') === '1') setOpen(true);
  }, []);

  useEffect(() => {
    const onOpen = (e) => {
      const { kind = 'snapshot', key = '' } = e.detail || {};
      setDraft((d) => ({ ...d, kind, key, parent: null }));
      setFilter('all');
      setOpen(true);
    };
    window.addEventListener(COMMENTS_EVENT, onOpen);
    return () => window.removeEventListener(COMMENTS_EVENT, onOpen);
  }, []);

  // Focus moves into the drawer, Escape and the scrim close it, Tab stays inside.
  useEffect(() => {
    if (!open) return undefined;
    const opener = openerRef.current;
    document.body.style.overflow = 'hidden';
    (bodyRef.current || drawerRef.current?.querySelector('button'))?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { setOpen(false); return; }
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const items = [...drawerRef.current.querySelectorAll('button, [href], input, select, textarea')].filter((el) => !el.disabled);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; opener?.focus(); };
  }, [open]);

  // Jump to a comment named in the address (#comment-<id>).
  useEffect(() => {
    if (!open || !data) return;
    const hash = window.location.hash;
    if (hash.startsWith('#comment-')) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'center' });
  }, [open, data]);

  const comments = data?.comments || [];
  const people = data?.people || [];
  const handles = useMemo(() => new Set(people.map((p) => p.handle)), [people]);
  const canWrite = data && data.role !== 'viewer';
  const threads = useMemo(() => {
    const replies = new Map();
    for (const c of comments) if (c.parent_id) replies.set(c.parent_id, [...(replies.get(c.parent_id) || []), c]);
    return comments.filter((c) => !c.parent_id && (filter === 'all' || c.target_kind === filter))
      .map((c) => ({ root: c, replies: replies.get(c.id) || [] }));
  }, [comments, filter]);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await vaultFetch('/api/comments', {
      method: 'POST',
      body: JSON.stringify({ snapshot_id: snapshotId, kind: draft.parent ? undefined : draft.kind, key: draft.key || undefined, body: draft.body, parent_id: draft.parent || undefined }),
    });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    setDraft((d) => ({ ...d, body: '', parent: null }));
    load();
  };

  const patch = async (id, payload) => {
    setBusy(true); setError(null);
    const res = await vaultFetch(`/api/comments/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    setBusy(false);
    if (!res.ok) { setError(res.body); return false; }
    load();
    return true;
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this comment? A thread is deleted with its first comment.')) return;
    setBusy(true); setError(null);
    const res = await vaultFetch(`/api/comments/${id}`, { method: 'DELETE' });
    setBusy(false);
    if (!res.ok) setError(res.body); else load();
  };

  const mention = (handle) => {
    setDraft((d) => ({ ...d, body: `${d.body}${d.body && !d.body.endsWith(' ') ? ' ' : ''}@${handle} ` }));
    bodyRef.current?.focus();
  };

  const count = comments.length;
  const replyingTo = draft.parent ? comments.find((c) => c.id === draft.parent) : null;
  const you = data?.you;

  // A plain function, not a component: a component defined here would remount on every keystroke while editing.
  const row = (c, isRoot = false, resolved = false) => (
    <div key={c.id} className="cm-comment" id={`comment-${c.id}`}>
      <div className="cm-meta">
        <strong>{c.author ? `@${c.author}` : 'Former member'}</strong>
        <span>{formatWhen(c.created_at)}{c.edited_at ? ', edited' : ''}</span>
      </div>
      {editing?.id === c.id ? (
        <form onSubmit={async (e) => { e.preventDefault(); if (await patch(c.id, { body: editing.body })) setEditing(null); }}>
          <label className="ws-sr" htmlFor={`edit-${c.id}`}>Edit your comment</label>
          <textarea id={`edit-${c.id}`} className="vt-input" style={{ borderRadius: 18, minHeight: 72, padding: 12, width: '100%' }} value={editing.body} onChange={(e) => setEditing({ id: c.id, body: e.target.value })} maxLength={4000} required />
          <div className="cm-actions" style={{ marginTop: 8 }}>
            <button type="submit" className="vt-btn vt-btn-sm vt-btn-navy" disabled={busy}>Save</button>
            <button type="button" className="vt-btn vt-btn-sm vt-btn-quiet" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      ) : <Body text={c.body} handles={handles} />}
      {editing?.id !== c.id && (
        <div className="cm-actions">
          {isRoot && canWrite && <button type="button" className="vt-link" onClick={() => { setDraft((d) => ({ ...d, parent: c.id })); bodyRef.current?.focus(); }}>Reply</button>}
          {isRoot && canWrite && <button type="button" className="vt-link" disabled={busy} onClick={() => patch(c.id, { resolved: !resolved })}>{resolved ? 'Reopen' : 'Resolve'}</button>}
          {canEditComment({ authorId: c.author_id, userId: you }) && <button type="button" className="vt-link" onClick={() => setEditing({ id: c.id, body: c.body })}>Edit</button>}
          {data && canDeleteComment(data.role, { authorId: c.author_id, userId: you }) && <button type="button" className="vt-link" disabled={busy} onClick={() => remove(c.id)}>Delete</button>}
        </div>
      )}
    </div>
  );

  if (!snapshotId) return null;
  return (
    <>
      <button type="button" ref={openerRef} className="vt-btn vt-btn-quiet cm-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Comments {count > 0 && <span className="cm-count" aria-label={`${count} comments`}>{count}</span>}
      </button>
      {open && (
        <>
          <div className="cm-scrim" onClick={() => setOpen(false)} aria-hidden />
          <aside ref={drawerRef} className="cm-drawer" role="dialog" aria-modal="true" aria-labelledby="cm-title">
            <div className="cm-head">
              <h2 id="cm-title">Comments</h2>
              <button type="button" className="cm-close" aria-label="Close comments" onClick={() => setOpen(false)}>×</button>
            </div>
            <div className="cm-filters" role="group" aria-label="Show comments about">
              {FILTERS.map(([key, label]) => (
                <button key={key} type="button" className="cm-filter" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
              ))}
            </div>
            <div className="cm-list" aria-live="polite">
              {!data && !error && <p className="cm-empty">Loading…</p>}
              {data && threads.length === 0 && (
                <p className="cm-empty">{count ? 'Nothing under this filter.' : 'No comments on this snapshot yet.'}</p>
              )}
              {threads.map(({ root, replies }) => (
                <div key={root.id} className="cm-thread" data-resolved={root.resolved_at ? 'true' : undefined}>
                  <span className="cm-target">{targetName(root)}{root.resolved_at ? ' · resolved' : ''}</span>
                  {row(root, true, !!root.resolved_at)}
                  {replies.map((r) => row(r))}
                </div>
              ))}
            </div>
            {error && <p className="vt-error" role="alert" style={{ margin: '0 20px 8px' }}>{error.error}</p>}
            {data && !canWrite && <p className="cm-hint" style={{ padding: '12px 20px 20px' }}>You can read comments. Editors and above can write them.</p>}
            {canWrite && (
              <form className="cm-form" onSubmit={send} aria-busy={busy}>
                {replyingTo ? (
                  <p className="cm-hint">
                    Replying to {replyingTo.author ? `@${replyingTo.author}` : 'a former member'}.{' '}
                    <button type="button" className="vt-link" onClick={() => setDraft((d) => ({ ...d, parent: null }))}>Cancel reply</button>
                  </p>
                ) : (
                  <div className="cm-row">
                    <label className="vt-field">About
                      <select className="vt-select" value={draft.kind} onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value, key: e.target.value === 'snapshot' ? '' : d.key }))}>
                        <option value="snapshot">Whole snapshot</option>
                        <option value="token">A token</option>
                        <option value="component">A component</option>
                      </select>
                    </label>
                    {draft.kind !== 'snapshot' && (
                      <label className="vt-field">{draft.kind === 'token' ? 'Token' : 'Component'}
                        <input className="vt-input" value={draft.key} required maxLength={200} onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))}
                          placeholder={draft.kind === 'token' ? 'colors.role.primary' : 'button'} />
                      </label>
                    )}
                  </div>
                )}
                <label className="ws-sr" htmlFor="cm-body">Your comment</label>
                <textarea id="cm-body" ref={bodyRef} value={draft.body} maxLength={4000} required placeholder="Write a comment. Use @name to email someone."
                  onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))} />
                {people.length > 0 && (
                  <div className="cm-people" role="group" aria-label="Mention someone">
                    {people.slice(0, 12).map((p) => <button key={p.user_id} type="button" className="cm-chip" onClick={() => mention(p.handle)}>@{p.handle}</button>)}
                  </div>
                )}
                <button type="submit" className="vt-btn vt-btn-navy" disabled={busy || !draft.body.trim()}>{busy ? 'Posting…' : replyingTo ? 'Reply' : 'Comment'}</button>
              </form>
            )}
          </aside>
        </>
      )}
    </>
  );
}
