'use client';

// /compete?id=<group>: the comparison. "My site" and up to four competitors
// side by side (palette, type, spacing, accessibility), who changed what this
// week, and weekly trend charts. Data comes from GET /api/compete/groups/:id.

import { useState } from 'react';
import { ErrorNote, Gate, ScoreRing, Swatch, SeverityChip, useVaultData, vaultFetch } from '../projects/vault-ui';
import { formatWhen, show } from '../../lib/vault/view.js';
import TrendChart, { LINE_STYLES } from './TrendChart';
import './compete.css';

const MONITOR_STATUS = {
  active: { label: 'Watching', tone: 'ok' },
  failing: { label: "Can't reach", tone: 'bad' },
  paused: { label: 'Paused', tone: 'idle' },
  quota: { label: 'Out of credits', tone: 'warn' },
};

const BAND = { close: 'Close to yours', similar: 'Similar', distinct: 'Distinct' };

const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

function Value({ v }) {
  if (isHex(v)) return <span className="cp-val"><Swatch hex={v} size="sm" /><code>{v}</code></span>;
  return <code className="cp-val">{show(v)}</code>;
}

function ChangeRow({ c }) {
  return (
    <li className="cp-change">
      <div className="cp-change-top">
        <b>{c.label}</b>
        <span className="vt-meta">{c.kind}</span>
        <SeverityChip severity={c.severity} />
      </div>
      <div className="cp-change-vals">
        {c.kind === 'added' ? <Value v={c.to} /> : c.kind === 'removed' ? <Value v={c.from} /> : (
          <>
            <Value v={c.from} /><span aria-label="to">→</span><Value v={c.to} />
          </>
        )}
        {c.deltaE != null && <span className="vt-meta">ΔE {c.deltaE}</span>}
      </div>
    </li>
  );
}

function StatusChip({ monitor, ready }) {
  if (!monitor) return <span className="cp-chip cp-chip-idle">Not watched</span>;
  if (!ready && monitor.status === 'active') return <span className="cp-chip cp-chip-idle">Waiting for first check</span>;
  const s = MONITOR_STATUS[monitor.status] || MONITOR_STATUS.paused;
  return <span className={`cp-chip cp-chip-${s.tone}`}>{s.label}</span>;
}

function SiteCard({ row, meta, leaders }) {
  const s = row.summary;
  const v = row.vsMine;
  const mine = row.role === 'mine';
  return (
    <article className={`vt-card cp-site${mine ? ' cp-site-mine' : ''}`} aria-label={`${row.host}${mine ? ', your site' : ''}`}>
      <header className="cp-site-head">
        <div>
          <h3 className="cp-host"><a href={row.url} target="_blank" rel="noopener noreferrer">{row.host}</a></h3>
          <StatusChip monitor={meta?.monitor} ready={row.ready} />
        </div>
        {mine && <span className="cp-you">You</span>}
      </header>

      {!s ? (
        <p className="vt-note">No reading yet. The first check runs within a few minutes of adding the site, and then weekly.</p>
      ) : (
        <>
          <section aria-label="Palette">
            <h4 className="cp-label">Palette</h4>
            <div className="cp-swatches">
              {s.palette.slice(0, 8).map((c) => <Swatch key={c.hex} hex={c.hex} size="sm" role={c.role} />)}
            </div>
            {v?.paletteDistance != null && (
              <p className="cp-fact"><span className={`cp-band cp-band-${v.band}`}>{BAND[v.band]}</span> {v.paletteDistance} ΔE from yours</p>
            )}
          </section>

          <section aria-label="Type">
            <h4 className="cp-label">Type</h4>
            <p className="cp-fact"><b>{s.fontHeading || 'No heading font'}</b>{s.fontBody && s.fontBody !== s.fontHeading ? <> and <b>{s.fontBody}</b></> : null}</p>
            {v && (
              <p className="vt-meta">{v.sameHeadingFont && v.sameBodyFont ? 'Same fonts as you' : v.sameHeadingFont ? 'Same heading font as you' : v.sameBodyFont ? 'Same body font as you' : 'Different fonts from you'}</p>
            )}
            <p className="vt-meta">{s.sizes.length} type sizes</p>
          </section>

          <section aria-label="Spacing and shape">
            <h4 className="cp-label">Spacing</h4>
            <p className="cp-fact"><b>{s.spacingBase ? `${s.spacingBase}px base` : 'No clear base unit'}</b></p>
            <p className="vt-meta">{s.spacingScale.length ? `${s.spacingScale.slice(0, 8).join(', ')}px` : 'No steps found'}{s.radii.length ? ` · radii ${s.radii.slice(0, 3).join(', ')}px` : ''}</p>
            {v && s.spacingBase != null && <p className="vt-meta">{v.sameSpacingBase ? 'Same base as you' : 'Different base from you'}</p>}
          </section>

          <section aria-label="Accessibility">
            <h4 className="cp-label">Accessibility score</h4>
            <p className="cp-score">
              <strong>{s.a11y ?? '–'}</strong>
              {leaders.a11y === row.id && <span className="cp-best">Best here</span>}
            </p>
            {v?.a11yDelta != null && <p className="vt-meta">{v.a11yDelta === 0 ? 'Same as you' : `${v.a11yDelta > 0 ? '+' : ''}${v.a11yDelta} vs you`}</p>}
          </section>
        </>
      )}
    </article>
  );
}

function Mover({ comparison, group }) {
  const top = comparison.movers[0];
  const everyoneNew = comparison.changes.every((c) => c.change.baseline || c.change.empty);
  if (!top) {
    return (
      <section className={`vt-card cp-mover ${everyoneNew ? 'vt-tone-navy' : 'vt-tone-lime'}`} aria-labelledby="cp-mover-h">
        <h2 id="cp-mover-h">{everyoneNew ? 'First readings are in' : 'A quiet week'}</h2>
        <p>{everyoneNew
          ? 'Each site is read once a week. From next week you will see exactly what each one changed.'
          : 'None of these sites changed its design this week.'}</p>
      </section>
    );
  }
  const { change } = top;
  return (
    <section className="vt-card vt-tone-purple cp-mover" aria-labelledby="cp-mover-h">
      <div className="cp-mover-head">
        <div>
          <p className="cp-eyebrow">Biggest mover this week</p>
          <h2 id="cp-mover-h">{top.host}{top.role === 'mine' ? ' (you)' : ''}</h2>
          <p>{change.count} {change.count === 1 ? 'change' : 'changes'}, {change.severity} at most.</p>
        </div>
        <ScoreRing score={change.score} severity={change.severity} />
      </div>
      <ul className="cp-changes cp-changes-on-tone">
        {change.top.slice(0, 3).map((c) => <ChangeRow key={c.key + c.kind} c={c} />)}
      </ul>
      <a className="vt-btn vt-btn-navy vt-btn-sm" href={`/projects/view?id=${group.project_id}`}>Open in your Vault</a>
    </section>
  );
}

function Changes({ comparison, group }) {
  return (
    <section className="cp-changes-grid" aria-labelledby="cp-changes-h">
      <h2 id="cp-changes-h" className="acct-subtitle cp-h">Who changed what this week</h2>
      <div className="cp-changes-cards">
        {comparison.changes.map((c) => {
          const { change } = c;
          return (
            <article key={c.id} className="vt-card cp-changes-card">
              <header className="cp-site-head">
                <h3 className="cp-host">{c.host}</h3>
                {c.role === 'mine' && <span className="cp-you">You</span>}
              </header>
              {change.empty ? <p className="vt-note">Not read yet.</p>
                : change.baseline ? <p className="vt-note">First reading saved. Changes show from next week.</p>
                  : change.count === 0 ? <p className="vt-note">No change this week.</p>
                    : (
                      <>
                        <p className="vt-meta">{change.count} {change.count === 1 ? 'change' : 'changes'} · drift {Number(change.score).toFixed(1)} of 100</p>
                        <ul className="cp-changes">{change.top.map((t) => <ChangeRow key={t.key + t.kind} c={t} />)}</ul>
                        {change.count > change.top.length && <p className="vt-meta">and {change.count - change.top.length} more in your <a className="vt-link" href={`/projects/view?id=${group.project_id}`}>Vault</a>.</p>}
                      </>
                    )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Trends({ comparison }) {
  const { weeks, series } = comparison.trends;
  const label = (s) => `${s.host}${s.role === 'mine' ? ' (you)' : ''}`;
  const make = (key, list = series) => list.map((s, i) => ({
    id: s.id, label: label(s), values: s[key], style: LINE_STYLES[series.indexOf(s) % LINE_STYLES.length],
  }));
  const rivals = series.filter((s) => s.role !== 'mine');
  return (
    <section aria-labelledby="cp-trends-h">
      <h2 id="cp-trends-h" className="acct-subtitle cp-h">Trends</h2>
      <div className="cp-trends">
        <TrendChart id="cp-a11y" title="Accessibility score" hint="Higher is better, out of 100." series={make('a11y')} weeks={weeks} domain={[0, 100]} />
        <TrendChart id="cp-dist" title="Palette distance from you" hint="Lower is closer to your colours." series={make('distance', rivals)} weeks={weeks} unit=" ΔE" />
        <TrendChart id="cp-drift" title="Weekly drift" hint="The most each site moved in a week, 0 to 100." series={make('drift')} weeks={weeks} />
      </div>
    </section>
  );
}

function Manage({ id, data, refetch }) {
  const { group, sites } = data;
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);

  const act = async (key, init, after) => {
    setBusy(key); setError(null);
    const res = await vaultFetch(`/api/compete/groups/${id}`, init);
    setBusy(null);
    if (!res.ok) { setError(res.body); return false; }
    if (after) after(); else refetch();
    return true;
  };
  const patch = (body) => ({ method: 'PATCH', body: JSON.stringify(body) });

  const add = async (e) => {
    e.preventDefault();
    if (await act('add', patch({ add_competitor: url }))) setUrl('');
  };

  return (
    <section className="vt-card cp-manage" aria-labelledby="cp-manage-h">
      <div className="vt-card-head"><h2 id="cp-manage-h">Sites and email</h2><p>{sites.length} of 5 sites</p></div>

      <ul className="cp-manage-list">
        {sites.map((s) => (
          <li key={s.id}>
            <div className="vt-clip">
              <b>{s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</b>
              <span className="vt-meta"> · {s.role === 'mine' ? 'your site' : 'competitor'} · {s.monitor?.last_checked_at ? `checked ${formatWhen(s.monitor.last_checked_at)}` : 'not checked yet'}</span>
              {s.monitor?.last_error && <span className="cp-err"> · {s.monitor.last_error}</span>}
            </div>
            {s.role !== 'mine' && sites.length > 2 && (
              <button type="button" className="vt-link" disabled={busy === s.id} aria-label={`Remove ${s.url}`}
                onClick={() => act(s.id, patch({ remove_site: s.id }))}>Remove</button>
            )}
          </li>
        ))}
      </ul>

      {sites.length < 5 && (
        <form className="cp-add" onSubmit={add}>
          <label className="cp-sr" htmlFor="cp-add-url">Competitor website</label>
          <input id="cp-add-url" className="vt-input" type="text" inputMode="url" autoComplete="off" placeholder="Add a competitor, like rival.com" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="submit" className="vt-btn vt-btn-sm" disabled={!url.trim() || busy === 'add'}>{busy === 'add' ? 'Adding…' : 'Add'}</button>
        </form>
      )}

      <label className="cp-switch">
        <input type="checkbox" checked={group.digest_enabled} disabled={busy === 'digest'}
          onChange={(e) => act('digest', patch({ digest_enabled: e.target.checked }))} />
        <span>Email me the weekly digest</span>
      </label>
      <p className="vt-meta">Each site is checked weekly and costs 1 credit per check. {group.last_digest_at ? `Last digest ${formatWhen(group.last_digest_at)}.` : 'The first digest arrives a week after you set the group up.'}</p>

      {error && <ErrorNote error={error.error} code={error.code} />}

      <div className="cp-danger">
        {confirm ? (
          <>
            <span>Delete this group, its checks and its saved snapshots?</span>
            <button type="button" className="vt-btn vt-btn-sm vt-btn-navy" disabled={busy === 'delete'}
              onClick={() => act('delete', { method: 'DELETE' }, () => { window.location.href = '/compete'; })}>Yes, delete</button>
            <button type="button" className="vt-btn vt-btn-sm vt-btn-quiet" onClick={() => setConfirm(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="vt-link" onClick={() => setConfirm(true)}>Delete this group</button>
        )}
      </div>
    </section>
  );
}

export default function CompareView({ id }) {
  const { gate, status, data, error, code, refetch } = useVaultData(`/api/compete/groups/${id}`);
  if (gate) return <Gate gate={gate} what="your watch group" />;
  if (status === 'error') {
    return (
      <>
        <a className="vt-crumb" href="/compete">← All watch groups</a>
        <ErrorNote error={error} code={code} />
      </>
    );
  }
  if (status !== 'ready') return <p className="vt-note" role="status">Loading the comparison…</p>;

  const { group, sites, comparison } = data;
  const metaById = new Map(sites.map((s) => [s.id, s]));
  const checked = sites.map((s) => s.monitor?.last_checked_at).filter(Boolean).sort().pop();

  return (
    <>
      <a className="vt-crumb" href="/compete">← All watch groups</a>
      <header className="vt-head">
        <div>
          <h1 className="vt-title">{group.name}</h1>
          <p className="vt-sub">{sites.length} sites, checked every week. {checked ? `Last check ${formatWhen(checked)}.` : 'Waiting for the first check.'}</p>
        </div>
      </header>

      <div className="cp-stack">
        <Mover comparison={comparison} group={group} />

        <section aria-labelledby="cp-side-h">
          <h2 id="cp-side-h" className="acct-subtitle cp-h">Side by side</h2>
          <div className="cp-sites">
            {comparison.rows.map((row) => <SiteCard key={row.id} row={row} meta={metaById.get(row.id)} leaders={comparison.leaders} />)}
          </div>
        </section>

        <Changes comparison={comparison} group={group} />
        <Trends comparison={comparison} />
        <Manage id={id} data={data} refetch={refetch} />
      </div>
    </>
  );
}
