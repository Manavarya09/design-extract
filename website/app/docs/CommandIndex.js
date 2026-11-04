'use client';

// Every CLI command on one screen, filtered as you type. Each row links to
// its entry in the CLI reference.

import { useMemo, useState } from 'react';

export default function CommandIndex({ commands }) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return commands;
    return commands.filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(s));
  }, [q, commands]);
  return (
    <div className="dh-cmds">
      <label className="dh-cmds-filter">
        <span className="sr-only">Filter commands</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Filter ${commands.length} commands, like "drift" or "theme"`} />
        <span aria-live="polite">{shown.length} of {commands.length}</span>
      </label>
      <ul>
        {shown.map((c) => (
          <li key={c.name}>
            <a href={`/docs/cli-reference#${c.name}`}>
              <code>designlang {c.name}</code>
              <span>{c.description}</span>
              {c.options?.length ? <small>{c.options.length} option{c.options.length === 1 ? '' : 's'}</small> : <small>no options</small>}
            </a>
          </li>
        ))}
      </ul>
      {!shown.length ? <p className="dh-cmds-empty">No command matches &ldquo;{q}&rdquo;. Try a word from what you want to do, like &ldquo;compare&rdquo; or &ldquo;export&rdquo;.</p> : null}
    </div>
  );
}
