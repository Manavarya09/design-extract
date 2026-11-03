'use client';

// The owner's builder for a project's hosted docs site: publish, link, theme,
// password, address, versions, export. Read from ?id=<project id>.

import { useCallback, useEffect, useState } from 'react';
import { ErrorNote, Gate, useVaultData, vaultFetch } from '../vault-ui';
import useCopy from '../../components/share/useCopy';
import { apiFetch } from '../../../lib/api.js';
import { MODES } from '../../../lib/dssite/brand.js';
import './docs.css';

const dateOf = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function useQueryParam(name) {
  const [value, setValue] = useState(undefined);
  useEffect(() => { setValue(new URLSearchParams(window.location.search).get(name) || ''); }, [name]);
  return value;
}

function CopyField({ label, text }) {
  const [copied, copy] = useCopy();
  return (
    <div className="dd-copy">
      <span className="dd-lbl">{label}</span>
      <div className="dd-copy-row">
        <code>{text}</code>
        <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => copy(text, label)} aria-label={`Copy ${label}`}>{copied === label ? 'Copied' : 'Copy'}</button>
      </div>
    </div>
  );
}

function Publish({ project, onDone }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const go = async () => {
    setBusy(true);
    setProblem(null);
    const res = await vaultFetch('/api/ds/manage', { method: 'POST', body: JSON.stringify({ projectId: project.id }) });
    setBusy(false);
    if (res.ok) onDone(); else setProblem(res.body);
  };
  return (
    <section className="vt-card vt-tone-purple" aria-labelledby="dd-publish">
      <h2 id="dd-publish">Turn {project.name} into a docs site</h2>
      <p className="vt-note" style={{ color: 'inherit' }}>
        One click builds documentation from your newest snapshot: colours with ramps and contrast, type, spacing, shapes, motion, components with states, and every token to download.
        It starts unlisted: only people with the private link can open it. It updates by itself when you save a new snapshot.
      </p>
      <p><button type="button" className="vt-btn vt-btn-navy" disabled={busy} onClick={go}>{busy ? 'Building…' : 'Publish docs site'}</button></p>
      {problem && (
        <p className="vt-error" role="alert">
          {problem.error} {(problem.code === 'pro_only' || problem.code === 'site_limit') && <a href="/pricing">See plans</a>}
        </p>
      )}
    </section>
  );
}

function Versions({ site, act, busy }) {
  const ref = site.listed && site.slug ? site.slug : site.token;
  return (
    <section className="vt-card" aria-labelledby="dd-versions">
      <div className="vt-card-head"><h2 id="dd-versions">Versions</h2><p>{site.versions?.length || 0} kept, newest first</p></div>
      <label className="dd-check">
        <input type="checkbox" checked={site.auto_update} disabled={busy} onChange={(e) => act({ action: 'update', auto_update: e.target.checked })} />
        Add a version when a new snapshot is saved
      </label>
      <p className="vt-note">Pin a version to show it to visitors while newer ones keep collecting. Visitors can still look back with the &ldquo;view as of&rdquo; picker.</p>
      <ul className="dd-versions">
        {(site.versions || []).map((v) => (
          <li key={v.n}>
            <span><strong>v{v.n}</strong> <span className="vt-meta">{dateOf(v.created_at)} &middot; {v.source}</span>
              {site.pinned_version === v.n && <span className="dd-pin"> pinned</span>}</span>
            <span className="dd-actions">
              <a className="vt-btn vt-btn-quiet vt-btn-sm" href={`/ds/${ref}?v=${v.n}`} target="_blank" rel="noreferrer">View</a>
              {site.pinned_version === v.n
                ? <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => act({ action: 'update', pinned_version: null })}>Unpin</button>
                : <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => act({ action: 'update', pinned_version: v.n })}>Pin</button>}
            </span>
          </li>
        ))}
      </ul>
      <p><button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => act({ action: 'rebuild' })}>Rebuild from the newest snapshot</button></p>
    </section>
  );
}

function Theme({ site, act, busy }) {
  const [b, setB] = useState(site.brand);
  useEffect(() => setB(site.brand), [site.brand]);
  const set = (k) => (e) => setB((x) => ({ ...x, [k]: e.target.value }));
  return (
    <section className="vt-card" aria-labelledby="dd-theme">
      <div className="vt-card-head"><h2 id="dd-theme">Branding and theme</h2><p>Light and dark are both built in</p></div>
      <form className="dd-form" onSubmit={(e) => { e.preventDefault(); act({ action: 'update', brand: b }); }}>
        <label className="vt-field">Name in the header<input className="vt-input" value={b.brand_name} maxLength={40} onChange={set('brand_name')} placeholder={site.title} /></label>
        <label className="vt-field">Tagline<input className="vt-input" value={b.tagline} maxLength={120} onChange={set('tagline')} /></label>
        <label className="vt-field">Accent colour
          <span className="dd-accent">
            <input type="color" value={b.accent} onChange={set('accent')} aria-label="Pick the accent colour" />
            <input className="vt-input" value={b.accent} onChange={set('accent')} pattern="#[0-9a-fA-F]{6}" spellCheck={false} aria-label="Accent colour as hex" />
          </span>
        </label>
        <label className="vt-field">Theme
          <select className="vt-input" value={b.mode} onChange={set('mode')}>
            {MODES.map((m) => <option key={m} value={m}>{m === 'system' ? 'Follow the visitor’s system' : m === 'light' ? 'Light' : 'Dark'}</option>)}
          </select>
        </label>
        <label className="vt-field">Footer line<input className="vt-input" value={b.footer} maxLength={140} onChange={set('footer')} /></label>
        <div><button type="submit" className="vt-btn vt-btn-sm" disabled={busy}>Save branding</button></div>
      </form>
    </section>
  );
}

function Password({ site, act, busy }) {
  const [pw, setPw] = useState('');
  return (
    <section className="vt-card" aria-labelledby="dd-pw">
      <div className="vt-card-head"><h2 id="dd-pw">Password</h2><p>{site.has_password ? 'On: visitors must enter it' : 'Off: anyone with the link can read'}</p></div>
      <form className="dd-form" onSubmit={(e) => { e.preventDefault(); act({ action: 'update', password: pw }).then((ok) => ok && setPw('')); }}>
        <label className="vt-field">{site.has_password ? 'New password' : 'Set a password'}
          <input className="vt-input" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        <p className="vt-note">At least 8 characters. After 5 wrong tries visitors are locked out for 15 minutes. Changing it signs everyone out.</p>
        <div className="dd-actions">
          <button type="submit" className="vt-btn vt-btn-sm" disabled={busy || pw.length < 8}>{site.has_password ? 'Change password' : 'Turn on password'}</button>
          {site.has_password && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => act({ action: 'update', password: null })}>Remove password</button>}
        </div>
      </form>
    </section>
  );
}

function Address({ site, act, busy }) {
  return (
    <section className="vt-card" aria-labelledby="dd-addr">
      <div className="vt-card-head"><h2 id="dd-addr">Address</h2><p>{site.listed ? 'Listed under your domain name' : 'Unlisted private link'}</p></div>
      {!site.verified && site.verification && (
        <>
          <p className="vt-note">To serve the site at a readable address, prove you control <strong>{site.host}</strong>. Add either record, then check. DNS can take a few minutes.</p>
          <CopyField label="DNS TXT record" text={`${site.verification.dns.name}  TXT  ${site.verification.dns.value}`} />
          <CopyField label="Well-known file" text={`${site.verification.wellKnown.url}\n${site.verification.wellKnown.body}`} />
          <p><button type="button" className="vt-btn vt-btn-sm" disabled={busy} onClick={() => act({ action: 'verify' })}>Check now</button></p>
        </>
      )}
      {site.verified && (
        <>
          <p><span className="dd-ok">&#10003; Domain verified</span></p>
          {site.listed
            ? <p><CopyField label="Public address" text={`${window.location.origin}/ds/${site.slug}`} /><button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => act({ action: 'update', listed: false })}>Stop serving at this address</button></p>
            : <p><button type="button" className="vt-btn vt-btn-sm" disabled={busy || !site.suggested_slug} onClick={() => act({ action: 'update', listed: true, slug: site.suggested_slug })}>Serve at /ds/{site.suggested_slug || '…'}</button></p>}
        </>
      )}
    </section>
  );
}

function Manager({ data, reload }) {
  const { project, site } = data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Resolves to true when the change was saved.
  const act = useCallback(async (body) => {
    setBusy(true);
    setError(null);
    const res = await vaultFetch(`/api/ds/manage/${site.id}`, { method: 'POST', body: JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) { setError(res.body?.error || 'Something went wrong.'); return false; }
    await reload();
    return true;
  }, [site.id, reload]);

  const exportZip = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/ds/manage/${site.id}/export`);
      if (!res.ok) { setError((await res.json().catch(() => ({}))).error || 'Could not build the ZIP.'); return; }
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${site.host.replace(/[^a-z0-9]+/gi, '-')}-docs.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } finally {
      setBusy(false);
    }
  };

  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const ref = site.listed && site.slug ? site.slug : site.token;
  const live = site.enabled;
  return (
    <div className="dd-stack">
      <section className="vt-card vt-tone-lime" aria-labelledby="dd-live">
        <h2 id="dd-live">{live ? 'Your docs site is live' : 'Your docs site is offline'}</h2>
        <p className="vt-note" style={{ color: 'inherit' }}>
          {live
            ? `${site.has_password ? 'Protected by a password. ' : ''}${site.listed ? 'Served at its public address.' : 'Unlisted: only people with the private link can open it, and search engines are told to skip it.'}`
            : 'Nobody can open it. Publish again to bring back the same link and all versions.'}
        </p>
        {live && <CopyField label="Private link" text={`${origin}/ds/${site.token}`} />}
        <div className="dd-actions">
          {live && <a className="vt-btn vt-btn-navy vt-btn-sm" href={`/ds/${ref}`} target="_blank" rel="noreferrer">Open site</a>}
          {live && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={exportZip}>Export static ZIP</button>}
          {live && <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => act({ action: 'update', rotate_token: true })}>New private link</button>}
          {live
            ? <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => act({ action: 'unpublish' })}>Unpublish</button>
            : <button type="button" className="vt-btn vt-btn-sm" disabled={busy} onClick={async () => {
              setBusy(true);
              const res = await vaultFetch('/api/ds/manage', { method: 'POST', body: JSON.stringify({ projectId: project.id }) });
              setBusy(false);
              if (res.ok) reload(); else setError(res.body?.error || 'Something went wrong.');
            }}>Publish again</button>}
        </div>
        {error && <p className="vt-error" role="alert">{error}</p>}
      </section>
      {live && (
        <>
          <Versions site={site} act={act} busy={busy} />
          <Theme site={site} act={act} busy={busy} />
          <Password site={site} act={act} busy={busy} />
          <Address site={site} act={act} busy={busy} />
        </>
      )}
      <section className="vt-card vt-tone-grey">
        <h2>Delete</h2>
        <p className="vt-note">Removes the site and all its versions. The project and its snapshots stay.</p>
        <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" disabled={busy} onClick={() => { if (window.confirm('Delete this docs site and its versions?')) act({ action: 'delete' }); }}>Delete docs site</button>
      </section>
    </div>
  );
}

export default function DocsView() {
  const id = useQueryParam('id');
  const path = id ? `/api/ds/manage?project=${encodeURIComponent(id)}` : null;
  const { gate, status, data, error, code, refetch } = useVaultData(path);

  return (
    <>
      <a className="vt-crumb" href={id ? `/projects/view?id=${encodeURIComponent(id)}` : '/projects'}>&larr; {id ? 'Back to the project' : 'Projects'}</a>
      <header className="vt-head">
        <div>
          <h1 className="vt-title">Design system <strong>docs</strong></h1>
          <p className="vt-sub">A hosted documentation site for this project, like a mini zeroheight, with your branding. A Pro feature.</p>
        </div>
      </header>
      {id === '' && <p className="vt-note">Open this page from a project.</p>}
      <Gate gate={gate} what="your docs site" />
      {!gate && status === 'loading' && <p className="vt-note" role="status">Loading…</p>}
      {!gate && status === 'error' && <ErrorNote error={error} code={code} />}
      {!gate && status === 'ready' && data && (
        data.site
          ? <Manager data={data} reload={refetch} />
          : data.exists
            ? <p className="vt-note">This project has a docs site, but only admins and owners of the workspace can change it.</p>
            : data.can_edit
              ? <Publish project={data.project} onDone={refetch} />
              : <p className="vt-note">Only admins and owners of the workspace can publish a docs site.</p>
      )}
    </>
  );
}
