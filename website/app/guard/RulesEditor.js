'use client';

// The rules editor: the palette, type, scales, banned values and logo usage
// that everything else checks against. The server re-validates every field
// (lib/guard/rules.js sanitizeRules), so this only has to be pleasant.

import { useState } from 'react';
import { vaultFetch, ErrorNote } from '../projects/vault-ui';
import { Swatch } from './parts';

const HEX = /^#[0-9a-f]{6}$/i;
const nums = (s) => String(s).split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0);
const joinScale = (arr, key) => arr.map((e) => e[key]).join(', ');

function rescale(text, prev, key) {
  const byVal = new Map(prev.map((e) => [e[key], e.cssVar]));
  return [...new Set(nums(text))].sort((a, b) => a - b).map((v) => ({ [key]: v, cssVar: byVal.get(v) || null }));
}

export default function RulesEditor({ rules, ws, canManage, demo, onSaved }) {
  const [draft, setDraft] = useState(rules);
  const [scales, setScales] = useState({
    sizes: joinScale(rules.typography.sizes, 'px'), spacing: joinScale(rules.spacing, 'px'), radii: joinScale(rules.radii, 'px'),
  });
  const [hex, setHex] = useState('');
  const [role, setRole] = useState('');
  const [ban, setBan] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [ideas, setIdeas] = useState(null);
  const edit = (fn) => { setSaved(false); setDraft((d) => fn(structuredClone(d))); };
  const locked = !canManage || demo;

  function addColour(e) {
    e.preventDefault();
    if (!HEX.test(hex)) return;
    edit((d) => { if (!d.palette.some((c) => c.hex === hex.toLowerCase())) d.palette.push({ hex: hex.toLowerCase(), role: role.trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || null, cssVar: null }); return d; });
    setHex(''); setRole('');
  }
  function addBan(e) {
    e.preventDefault();
    const v = ban.trim();
    if (!v) return;
    edit((d) => { d.banned.push({ value: v, kind: HEX.test(v) ? 'color' : 'font', reason: '' }); d.palette = d.palette.filter((c) => c.hex !== v.toLowerCase()); return d; });
    setBan('');
  }

  async function save() {
    setBusy(true); setError(null);
    const rulesOut = {
      ...draft,
      typography: { ...draft.typography, sizes: rescale(scales.sizes, draft.typography.sizes, 'px') },
      spacing: rescale(scales.spacing, draft.spacing, 'px'),
      radii: rescale(scales.radii, draft.radii, 'px'),
    };
    const res = await vaultFetch('/api/guard/rules', { method: 'PUT', body: JSON.stringify({ workspace: ws, rules: rulesOut }) });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    setSaved(true);
    onSaved({ quiet: true });
  }

  async function suggest() {
    setBusy(true); setError(null);
    const res = await vaultFetch('/api/guard/rules/suggest', { method: 'POST', body: JSON.stringify({ workspace: ws }) });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    setIdeas(res.body);
  }

  return (
    <section className="vt-card gd-rules" aria-labelledby="gd-rules-h">
      <div className="vt-card-head">
        <h2 id="gd-rules-h">Brand rules</h2>
        <p>{draft.editedAt ? 'Edited by hand' : 'Generated from the snapshot'}. Agents, PR checks and the drift score all read these.</p>
      </div>

      <div className="gd-rules-grid">
        <fieldset className="gd-fs gd-fs-wide" disabled={locked}>
          <legend>Allowed palette</legend>
          <ul className="gd-chips">
            {draft.palette.map((c, i) => (
              <li key={`${i}${c.hex}`} className="gd-chip">
                <Swatch hex={c.hex} />
                <span><strong>{c.role || 'colour'}</strong> <code>{c.cssVar || c.hex}</code></span>
                <button type="button" aria-label={`Remove ${c.hex}`} onClick={() => edit((d) => { d.palette.splice(i, 1); return d; })}>×</button>
              </li>
            ))}
          </ul>
          <form className="gd-inline" onSubmit={addColour}>
            <input className="vt-input" aria-label="Hex colour" placeholder="#533afd" value={hex} onChange={(e) => setHex(e.target.value.trim())} maxLength={7} />
            <input className="vt-input" aria-label="Role" placeholder="role, e.g. accent" value={role} onChange={(e) => setRole(e.target.value)} maxLength={24} />
            <button type="submit" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={!HEX.test(hex)}>Add colour</button>
          </form>
        </fieldset>

        <fieldset className="gd-fs" disabled={locked}>
          <legend>Type</legend>
          <ul className="gd-list">{draft.typography.families.map((f) => <li key={f.family}><strong>{f.family}</strong> {f.role ? <span className="gd-muted">{f.role}</span> : null} {f.cssVar ? <code>{f.cssVar}</code> : null}</li>)}</ul>
          <label className="gd-field"><span>Font sizes (px)</span><input className="vt-input" value={scales.sizes} onChange={(e) => { setSaved(false); setScales({ ...scales, sizes: e.target.value }); }} /></label>
        </fieldset>

        <fieldset className="gd-fs" disabled={locked}>
          <legend>Scales</legend>
          <label className="gd-field"><span>Spacing (px)</span><input className="vt-input" value={scales.spacing} onChange={(e) => { setSaved(false); setScales({ ...scales, spacing: e.target.value }); }} /></label>
          <label className="gd-field"><span>Radii (px)</span><input className="vt-input" value={scales.radii} onChange={(e) => { setSaved(false); setScales({ ...scales, radii: e.target.value }); }} /></label>
          <label className="gd-field"><span>Colour tolerance (dE, near misses below this are warnings)</span>
            <input className="vt-input" type="number" min="1" max="30" value={draft.tolerance} onChange={(e) => edit((d) => { d.tolerance = Number(e.target.value); return d; })} />
          </label>
        </fieldset>

        <fieldset className="gd-fs" disabled={locked}>
          <legend>Banned values</legend>
          <ul className="gd-chips">
            {draft.banned.map((b, i) => (
              <li key={b.value} className="gd-chip gd-chip-ban">
                {b.kind === 'color' ? <Swatch hex={b.value} /> : null}
                <span><code>{b.value}</code>{b.reason ? <span className="gd-muted"> {b.reason}</span> : null}</span>
                <button type="button" aria-label={`Unban ${b.value}`} onClick={() => edit((d) => { d.banned.splice(i, 1); return d; })}>×</button>
              </li>
            ))}
          </ul>
          <form className="gd-inline" onSubmit={addBan}>
            <input className="vt-input" aria-label="Banned colour or font" placeholder="#6366f1 or a font name" value={ban} onChange={(e) => setBan(e.target.value)} maxLength={40} />
            <button type="submit" className="vt-btn vt-btn-quiet vt-btn-sm">Ban</button>
          </form>
        </fieldset>

        <fieldset className="gd-fs" disabled={locked}>
          <legend>Logo usage</legend>
          <label className="gd-field"><span>Minimum width (px)</span><input className="vt-input" type="number" min="8" max="1000" value={draft.logo.minWidthPx} onChange={(e) => edit((d) => { d.logo.minWidthPx = Number(e.target.value); return d; })} /></label>
          <label className="gd-field"><span>Clear space</span><input className="vt-input" maxLength={200} value={draft.logo.clearSpace} onChange={(e) => edit((d) => { d.logo.clearSpace = e.target.value; return d; })} /></label>
          <label className="gd-field"><span>Notes, one per line</span><textarea className="vt-input gd-textarea" rows={3} value={draft.logo.notes.join('\n')} onChange={(e) => edit((d) => { d.logo.notes = e.target.value.split('\n').slice(0, 10); return d; })} /></label>
        </fieldset>
      </div>

      {ideas ? (
        <div className="gd-ideas vt-tone-grey" aria-live="polite">
          <h3>Suggestions</h3>
          {!ideas.notes.length && !ideas.banned.length ? <p className="gd-muted">Nothing new to suggest.</p> : null}
          <ul className="gd-list">
            {ideas.banned.map((b) => (
              <li key={b.value}><code>{b.value}</code> <span className="gd-muted">{b.reason}</span>{' '}
                <button type="button" className="vt-link gd-linkbtn" onClick={() => { edit((d) => { if (!d.banned.some((x) => x.value === b.value)) d.banned.push(b); return d; }); setIdeas({ ...ideas, banned: ideas.banned.filter((x) => x !== b) }); }}>Ban it</button></li>
            ))}
            {ideas.notes.map((n) => (
              <li key={n}>{n}{' '}
                <button type="button" className="vt-link gd-linkbtn" onClick={() => { edit((d) => { d.logo.notes.push(n); return d; }); setIdeas({ ...ideas, notes: ideas.notes.filter((x) => x !== n) }); }}>Add note</button></li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="gd-actions">
        <button type="button" className="vt-btn vt-btn-navy" onClick={save} disabled={busy || locked}>{busy ? 'Saving…' : 'Save rules'}</button>
        <button type="button" className="vt-btn vt-btn-quiet" onClick={suggest} disabled={busy || locked}>Suggest banned values and notes</button>
        {saved ? <span className="gd-muted" role="status">Saved. Agents and PR checks pick it up within a minute.</span> : null}
        {locked && !demo ? <span className="gd-muted">Only admins and owners can edit the rules.</span> : null}
      </div>
      <ErrorNote error={error?.error} code={error?.code} />
    </section>
  );
}
