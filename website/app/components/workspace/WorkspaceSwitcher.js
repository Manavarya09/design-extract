'use client';

// Nav slot: which workspace you are working in. A native select, so it works
// with every keyboard, screen reader and phone. Shown only to signed-in users
// with a workspace API; a person with no team sees just their personal
// workspace and a link to make one.

import { useRouter } from 'next/navigation';
import useWorkspaces from './useWorkspaces';
import '../../workspace/workspace.css';

const NEW = '__new';

export default function WorkspaceSwitcher({ variant = 'nav' }) {
  const { status, workspaces, current, setCurrent } = useWorkspaces();
  const router = useRouter();
  if (status !== 'ready' || !current) return null;

  const onChange = (e) => {
    if (e.target.value === NEW) { router.push('/workspace?new=1'); return; }
    setCurrent(e.target.value);
  };
  const label = (w) => (w.kind === 'personal' ? 'Personal' : w.name);

  return (
    <div className={`ws-switch ws-switch-${variant}`}>
      <label className="ws-switch-label" htmlFor={`ws-switch-${variant}`}>Workspace</label>
      <select id={`ws-switch-${variant}`} className="ws-switch-select" value={current.id} onChange={onChange}>
        {workspaces.map((w) => <option key={w.id} value={w.id}>{label(w)}</option>)}
        <option value={NEW}>New team workspace…</option>
      </select>
    </div>
  );
}
