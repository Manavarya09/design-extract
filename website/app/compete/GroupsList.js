'use client';

// /compete with no id: your watch groups, and the form that makes a new one
// ("my site" plus up to four competitors).

import { useState } from 'react';
import { ErrorNote, Gate, useVaultData, vaultFetch } from '../projects/vault-ui';
import { formatWhen } from '../../lib/vault/view.js';
import { SkeletonGrid } from '../components/ui/Skeleton';
import './compete.css';

const MAX_COMPETITORS = 4;
const host = (url) => String(url).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

function CreateForm({ canWatch, onCreated }) {
  const [name, setName] = useState('');
  const [mine, setMine] = useState('');
  const [rivals, setRivals] = useState(['', '']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const setRival = (i, value) => setRivals((r) => r.map((x, j) => (j === i ? value : x)));
  const filled = rivals.filter((r) => r.trim());

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await vaultFetch('/api/compete/groups', {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() || host(mine) || 'My market', mine, competitors: filled }),
    });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    onCreated(res.body.id);
  };

  return (
    <form className="vt-card cp-create" onSubmit={submit} aria-busy={busy}>
      <div className="vt-card-head"><h2>Start a watch group</h2><p>Your site plus up to 4 competitors</p></div>

      <div className="cp-field">
        <label htmlFor="cp-name">Group name</label>
        <input id="cp-name" className="vt-input" type="text" maxLength={60} placeholder="My market" value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
      </div>
      <div className="cp-field">
        <label htmlFor="cp-mine">Your site</label>
        <input id="cp-mine" className="vt-input" type="text" inputMode="url" autoComplete="off" placeholder="yourcompany.com" value={mine} onChange={(e) => setMine(e.target.value)} disabled={busy} required />
      </div>
      <fieldset className="cp-field cp-rivals" disabled={busy}>
        <legend>Competitors</legend>
        {rivals.map((r, i) => (
          <input key={i} className="vt-input" type="text" inputMode="url" autoComplete="off" aria-label={`Competitor ${i + 1}`}
            placeholder={['rival.com', 'another.io', 'third.co', 'fourth.net'][i]} value={r} onChange={(e) => setRival(i, e.target.value)} />
        ))}
        {rivals.length < MAX_COMPETITORS && (
          <button type="button" className="vt-link cp-more" onClick={() => setRivals((r) => [...r, ''])}>Add another competitor</button>
        )}
      </fieldset>

      <ErrorNote error={error?.error} code={error?.code} />
      <div className="cp-create-foot">
        <button type="submit" className="vt-btn" disabled={busy || !mine.trim() || filled.length < 1}>{busy ? 'Setting up…' : 'Start watching'}</button>
        <span className="vt-meta">{canWatch ? 'Each site is checked weekly and costs 1 credit a check.' : 'Competitor Watch is part of Pro.'}</span>
      </div>
    </form>
  );
}

function GroupCard({ group }) {
  const mine = group.sites.find((s) => s.role === 'mine');
  const checked = group.sites.map((s) => s.last_checked_at).filter(Boolean).sort().pop();
  return (
    <a className="vt-card cp-group" href={`/compete?id=${encodeURIComponent(group.id)}`}>
      <h3>{group.name}</h3>
      <p className="vt-meta">{checked ? `Last check ${formatWhen(checked)}` : 'Waiting for the first check'}</p>
      <ul className="cp-group-sites" aria-label="Sites in this group">
        {group.sites.map((s) => (
          <li key={s.id} className={s.role === 'mine' ? 'is-mine' : ''}>{host(s.url)}{s === mine ? ' (you)' : ''}</li>
        ))}
      </ul>
      <span className="vt-link">Open the comparison</span>
    </a>
  );
}

export default function GroupsList() {
  const { gate, status, data, error, code } = useVaultData('/api/compete/groups');
  if (gate) return <Gate gate={gate} what="your watch groups" />;
  if (status === 'error') return <ErrorNote error={error} code={code} />;
  if (status !== 'ready') return <SkeletonGrid count={2} lines={3} label="Loading your watch groups" />;

  const open = (id) => { window.location.href = `/compete?id=${encodeURIComponent(id)}`; };
  return (
    <div className="cp-stack">
      {!data.can_watch && (
        <section className="vt-empty vt-tone-purple" aria-labelledby="cp-pro-h">
          <h2 id="cp-pro-h">Competitor Watch is a Pro feature</h2>
          <p>It checks every site in a group once a week with the same monitors you use for your own sites, so it needs a Pro plan.</p>
          <a className="vt-btn vt-btn-navy" href="/pricing">See plans</a>
        </section>
      )}
      {data.groups.length > 0 && (
        <div className="vt-grid" role="list">
          {data.groups.map((g) => <div role="listitem" key={g.id}><GroupCard group={g} /></div>)}
        </div>
      )}
      {data.groups.length < 3 ? <CreateForm canWatch={data.can_watch} onCreated={open} /> : <p className="vt-note">You have 3 watch groups, the most you can keep. Delete one to start another.</p>}
    </div>
  );
}
