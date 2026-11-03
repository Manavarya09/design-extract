'use client';

// ⌘K: jump to any tool, project or action. Arrow keys move, Enter opens,
// Escape closes. Locked tools open the PaywallDialog instead. Projects come
// from the overview summary at once and the full list once it loads.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { openPaywall } from '../../../lib/api.js';
import { paletteResults } from '../../../lib/app-nav.js';
import { useCurrentWorkspaceId } from '../workspace/useWorkspaces';
import { vaultFetch } from '../../projects/vault-ui';
import Icon from './Icon';

let projectCache = null;

export default function CommandPalette({ open, onClose, state, projectId, summary }) {
  const ref = useRef(null);
  const input = useRef(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [projects, setProjects] = useState(projectCache);
  const ws = useCurrentWorkspaceId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); setQ(''); setSel(0); setTimeout(() => input.current?.focus(), 0); }
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open || projectCache || ws === undefined) return;
    vaultFetch(`/api/vault/projects${ws ? `?workspace=${encodeURIComponent(ws)}` : ''}`).then((r) => {
      if (r.ok && Array.isArray(r.body?.projects)) { projectCache = r.body.projects; setProjects(projectCache); }
    });
  }, [open, ws]);

  const groups = useMemo(
    () => paletteResults(q, { projects: projects || summary?.projects || [], projectId, state, limit: q ? 8 : 6 }),
    [q, projects, summary, projectId, state],
  );
  const flat = groups.flatMap((g) => g.items);
  useEffect(() => { setSel(0); }, [q]);

  const router = useRouter();
  const go = (item) => {
    if (!item) return;
    onClose();
    if (item.locked && item.feature) { openPaywall('pro_only', item.feature); return; }
    // In-app paths move without a reload; anything else is a normal page load.
    if (/^\/(?!\/)/.test(item.href)) router.push(item.href);
    else window.location.href = item.href;
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(flat.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(flat[sel]); }
  };

  useEffect(() => {
    ref.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  let i = -1;
  return (
    <dialog
      ref={ref}
      className="dla-cmd"
      aria-label="Search tools, projects and actions"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="dla-cmd-box">
        <div className="dla-cmd-field">
          <Icon name="search" size={18} />
          <input
            ref={input}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="dla-cmd-list"
            aria-activedescendant={flat[sel] ? `dla-cmd-${flat[sel].id}` : undefined}
            aria-autocomplete="list"
            placeholder="Search tools, projects and actions"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </div>
        <div className="dla-cmd-list" id="dla-cmd-list" role="listbox" aria-label="Results">
          {flat.length === 0 && <p className="dla-cmd-empty">Nothing matches &ldquo;{q}&rdquo;. Try a tool name, a site or &ldquo;billing&rdquo;.</p>}
          {groups.map((g) => (
            <div key={g.group} role="group" aria-label={g.group}>
              <p className="dla-cmd-group">{g.group}</p>
              {g.items.map((item) => {
                i += 1;
                const n = i;
                return (
                  <div
                    key={item.id}
                    id={`dla-cmd-${item.id}`}
                    data-i={n}
                    role="option"
                    aria-selected={n === sel}
                    className={`dla-cmd-row${n === sel ? ' is-sel' : ''}`}
                    onMouseMove={() => setSel(n)}
                    onClick={() => go(item)}
                  >
                    <span className="dla-cmd-label">{item.label}</span>
                    {item.hint && <span className="dla-cmd-hint">{item.hint}</span>}
                    {item.locked && <span className="dla-cmd-lock"><Icon name="lock" size={13} />{item.min === 'agency' ? 'Agency' : 'Pro'}</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="dla-cmd-foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
          <span><kbd>↵</kbd> to open</span>
        </div>
      </div>
    </dialog>
  );
}
