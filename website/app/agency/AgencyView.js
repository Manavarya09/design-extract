'use client';

import { useEffect, useState } from 'react';
import { Gate, ErrorNote, PlanWall, Field, PageHead, vaultFetch, useVaultData } from './agency-ui';

const EMPTY = { name: '', logo: null, primary_color: '#1b1d3a', accent_color: '#8a4fe0', footer: '', show_credit: false };
const MAX_LOGO_BYTES = 150 * 1024;

function BrandCard({ brand, canEdit, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState({ busy: false, error: null, saved: false });
  useEffect(() => { if (brand) setForm({ ...EMPTY, ...brand, footer: brand.footer || '' }); }, [brand]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) { setState({ busy: false, error: { error: 'Use a logo under 150 KB.' }, saved: false }); return; }
    const r = new FileReader();
    r.onload = () => setForm((f) => ({ ...f, logo: String(r.result) }));
    r.readAsDataURL(file);
  };

  const save = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, saved: false });
    const res = await vaultFetch('/api/agency/brand', { method: 'PUT', body: JSON.stringify(form) });
    setState({ busy: false, error: res.ok ? null : res.body, saved: res.ok });
    if (res.ok) onSaved();
  };

  return (
    <form className="ag-card" onSubmit={save} aria-busy={state.busy}>
      <h2>Your brand</h2>
      <p className="vt-note">Your name, logo and colours appear on every client report. Nothing says designlang unless you choose to.</p>
      {!canEdit && <PlanWall error="White-label reports are on the Agency plan." code="plan_required" />}
      <fieldset disabled={!canEdit || state.busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <div className="ag-cols">
          <Field id="ag-name" label="Agency name"><input id="ag-name" className="vt-input" value={form.name} onChange={set('name')} maxLength={60} required /></Field>
          <Field id="ag-footer" label="Footer line" hint="Contact details or a sign-off."><input id="ag-footer" className="vt-input" value={form.footer} onChange={set('footer')} maxLength={200} /></Field>
        </div>
        <div className="ag-cols">
          <Field id="ag-primary" label="Main colour">
            <div className="ag-color"><input type="color" id="ag-primary" value={form.primary_color} onChange={set('primary_color')} /><code>{form.primary_color}</code></div>
          </Field>
          <Field id="ag-accent" label="Accent colour">
            <div className="ag-color"><input type="color" id="ag-accent" value={form.accent_color} onChange={set('accent_color')} /><code>{form.accent_color}</code></div>
          </Field>
        </div>
        <Field id="ag-logo" label="Logo" hint="PNG, JPEG or WebP, up to 150 KB.">
          {form.logo ? <img className="ag-logo" src={form.logo} alt="Your logo" /> : null}
          <input id="ag-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={pickLogo} />
          {form.logo ? <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={() => setForm((f) => ({ ...f, logo: null }))}>Remove logo</button> : null}
        </Field>
        <label className="ag-check"><input type="checkbox" checked={!!form.show_credit} onChange={set('show_credit')} /> Add a small &ldquo;Made with designlang&rdquo; line</label>
        <div className="ag-actions">
          <button type="submit" className="vt-btn vt-btn-navy">{state.busy ? 'Saving…' : 'Save brand'}</button>
          {state.saved && <span className="ag-ok" role="status">Saved</span>}
        </div>
      </fieldset>
      {state.error && <ErrorNote error={state.error.error} code={state.error.code} />}
    </form>
  );
}

const KIND_HELP = {
  basic: 'The username and password for a staging site that asks for them in the browser.',
  header: 'A header your staging site checks, such as X-Staging-Key.',
  cookie: 'A session cookie, written name=value. Separate several with semicolons.',
};

function LoginCard({ canEdit }) {
  const { data } = useVaultData('/api/vault/projects');
  const [projectId, setProjectId] = useState('');
  const [current, setCurrent] = useState(null);
  const [kind, setKind] = useState('basic');
  const [f, setF] = useState({ username: '', password: '', header_name: '', header_value: '', cookie: '' });
  const [state, setState] = useState({ busy: false, error: null, saved: false });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const projects = data?.projects || [];

  useEffect(() => {
    setCurrent(null);
    if (!projectId || !canEdit) return;
    vaultFetch(`/api/agency/projects/${projectId}/auth`).then((r) => r.ok && setCurrent(r.body.auth));
  }, [projectId, canEdit]);

  const save = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: null, saved: false });
    const res = await vaultFetch(`/api/agency/projects/${projectId}/auth`, { method: 'PUT', body: JSON.stringify({ kind, ...f }) });
    setState({ busy: false, error: res.ok ? null : res.body, saved: res.ok });
    if (res.ok) { setCurrent(res.body.auth); setF({ username: '', password: '', header_name: '', header_value: '', cookie: '' }); }
  };
  const remove = async () => {
    const res = await vaultFetch(`/api/agency/projects/${projectId}/auth`, { method: 'DELETE' });
    if (res.ok) setCurrent(null);
  };

  return (
    <form className="ag-card" onSubmit={save} aria-busy={state.busy}>
      <h2>Sites behind a login</h2>
      <p className="vt-note">Store a staging login for a project. It is encrypted, and sent only to that site&apos;s own https address, never to anywhere a redirect leads.</p>
      {!canEdit && <PlanWall error="Authenticated crawling is on the Agency plan." code="plan_required" />}
      <fieldset disabled={!canEdit || state.busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <Field id="ag-project" label="Project">
          <select id="ag-project" className="ag-select" value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
            <option value="">Choose a project</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        {current && (
          <div className="ag-row">
            <div><strong>{current.label} stored for {current.host}</strong><span className="vt-meta">The value is never shown again.</span></div>
            <button type="button" className="vt-btn vt-btn-quiet vt-btn-sm" onClick={remove}>Remove</button>
          </div>
        )}
        {projectId && (
          <>
            <Field id="ag-kind" label="Kind" hint={KIND_HELP[kind]}>
              <select id="ag-kind" className="ag-select" value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="basic">Basic auth</option><option value="header">Header</option><option value="cookie">Cookie</option>
              </select>
            </Field>
            {kind === 'basic' && (
              <div className="ag-cols">
                <Field id="ag-user" label="Username"><input id="ag-user" className="vt-input" autoComplete="off" value={f.username} onChange={set('username')} required /></Field>
                <Field id="ag-pass" label="Password"><input id="ag-pass" type="password" className="vt-input" autoComplete="new-password" value={f.password} onChange={set('password')} required /></Field>
              </div>
            )}
            {kind === 'header' && (
              <div className="ag-cols">
                <Field id="ag-hn" label="Header name"><input id="ag-hn" className="vt-input" autoComplete="off" value={f.header_name} onChange={set('header_name')} placeholder="X-Staging-Key" required /></Field>
                <Field id="ag-hv" label="Header value"><input id="ag-hv" type="password" className="vt-input" autoComplete="new-password" value={f.header_value} onChange={set('header_value')} required /></Field>
              </div>
            )}
            {kind === 'cookie' && (
              <Field id="ag-cookie" label="Cookie"><input id="ag-cookie" type="password" className="vt-input" autoComplete="new-password" value={f.cookie} onChange={set('cookie')} placeholder="session=abc123" required /></Field>
            )}
            <div className="ag-actions">
              <button type="submit" className="vt-btn vt-btn-navy">{state.busy ? 'Saving…' : current ? 'Replace login' : 'Store login'}</button>
              {state.saved && <span className="ag-ok" role="status">Stored</span>}
            </div>
          </>
        )}
      </fieldset>
      {state.error && <ErrorNote error={state.error.error} code={state.error.code} />}
    </form>
  );
}

export default function AgencyView() {
  const { gate, status, data, error, code, refetch } = useVaultData('/api/agency/brand');
  return (
    <>
      <PageHead title="Your" strong="agency" sub="Put your name on the audits you send, and read sites that are behind a login." />
      <Gate gate={gate} what="your agency" />
      {!gate && status === 'error' && <PlanWall error={error} code={code} />}
      {!gate && status === 'ready' && (
        <div className="ag-stack">
          <BrandCard brand={data.brand} canEdit={data.features.white_label} onSaved={refetch} />
          <LoginCard canEdit={data.features.auth_crawl} />
          <p className="vt-note"><a className="vt-link" href="/reports">Client reports</a> · <a className="vt-link" href="/bulk">Bulk extraction</a> · <a className="vt-link" href="/settings/api">API keys</a></p>
        </div>
      )}
    </>
  );
}
