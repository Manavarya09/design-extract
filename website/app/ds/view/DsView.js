'use client';

// The public docs site. The ref is read in the browser; the document comes from
// the API and is drawn by the same renderer the ZIP export uses.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { applyHead, fetchFiles, fetchSite, locate, pageHref, saveAccess, submitPassword } from '../../../lib/dssite/client.js';
import { normalizeBrand } from '../../../lib/dssite/brand.js';
import { renderApp } from '../../../lib/dssite/render.js';
import { boot } from '../../../lib/dssite/runtime.js';
import { buildCss } from '../../../lib/dssite/styles.js';

function Shell({ brand, children, label }) {
  const b = normalizeBrand(brand);
  const forced = b.mode === 'light' || b.mode === 'dark' ? b.mode : undefined;
  return (
    <div className="ds-root ds-overlay" data-theme={forced} aria-label={label}>
      <style>{buildCss(b)}</style>
      {children}
    </div>
  );
}

function Note({ brand, title, children }) {
  return (
    <Shell brand={brand}>
      <main className="ds-note"><h1>{title}</h1><p className="ds-lead" style={{ marginInline: 'auto' }}>{children}</p></main>
    </Shell>
  );
}

function Gate({ site, onUnlock }) {
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await onUnlock(pw);
    setBusy(false);
    if (!res.ok) { setError(res.error); setPw(''); }
  };
  return (
    <Shell brand={site.brand}>
      <main className="ds-gate">
        <h1>{site.brand.brand_name || site.title}</h1>
        <p className="ds-muted">This design system is protected. Enter the password to read it.</p>
        <form onSubmit={submit}>
          <label className="ds-sr" htmlFor="ds-pw">Password</label>
          <input id="ds-pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password" required maxLength={256} />
          {error && <p className="ds-error" role="alert">{error}</p>}
          <button type="submit" className="ds-btn" disabled={busy || !pw}>{busy ? 'Checking…' : 'Open'}</button>
        </form>
      </main>
    </Shell>
  );
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = name.split('/').pop();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export default function DsView() {
  const [where, setWhere] = useState(null);
  const [state, setState] = useState({ status: 'loading' });
  const [notice, setNotice] = useState(null);

  const load = useCallback(async (loc) => {
    if (!loc.ref) { setState({ status: 'missing' }); return; }
    const res = await fetchSite(loc.ref, loc.v);
    setState(res.status === 'ok' ? { status: 'ok', ...res.data } : { status: res.status });
    if (res.status === 'ok' && res.data.seo && res.data.state !== 'locked') applyHead(res.data.seo);
  }, []);

  // First load, and back/forward.
  useEffect(() => {
    const go = () => {
      const loc = locate();
      setWhere((prev) => {
        // Only refetch when the site or version changed; page changes are local.
        if (!prev || prev.ref !== loc.ref || prev.v !== loc.v) load(loc);
        return loc;
      });
    };
    go();
    window.addEventListener('popstate', go);
    return () => window.removeEventListener('popstate', go);
  }, [load]);

  // A missing or locked page must never be indexed.
  useEffect(() => {
    if (state.status === 'missing' || state.status === 'error' || state.status === 'ok' && state.state === 'locked') {
      document.title = 'Design system docs — designlang';
      let m = document.head.querySelector('meta[name="robots"]');
      if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'robots'); document.head.appendChild(m); }
      m.setAttribute('content', 'noindex,nofollow');
    }
  }, [state]);

  const ref = where?.ref;
  const navigate = useCallback((href) => {
    window.history.pushState({}, '', href);
    const loc = locate();
    setWhere((prev) => {
      if (!prev || prev.ref !== loc.ref || prev.v !== loc.v) load(loc);
      return loc;
    });
    const main = document.getElementById('ds-main');
    if (main) { main.scrollIntoView?.(); main.focus({ preventScroll: true }); }
  }, [load]);

  const rendered = useMemo(() => {
    if (state.status !== 'ok' || state.state === 'locked' || !state.doc || !where) return null;
    const v = state.picked ? state.version.n : null;
    const current = state.versions?.[0]?.n;
    return renderApp(state.doc, {
      site: { title: state.site.title },
      brand: state.site.brand,
      page: where.page,
      version: state.version,
      versions: state.versions,
      picked: state.picked,
      changes: state.changes,
      href: (id, opts) => pageHref(ref, id, !opts?.current && v && v !== current ? v : null),
      versionHref: (n) => pageHref(ref, where.page, n === current ? null : n),
      fileHref: () => '#',
      mode: 'hosted',
    });
  }, [state, where, ref]);

  useEffect(() => {
    if (rendered) {
      boot();
      if (state.seo) applyHead({ ...state.seo, title: rendered.title });
    }
  }, [rendered, state.seo]);

  const onClick = async (e) => {
    const a = e.target.closest?.('a');
    if (!a) return;
    const name = a.getAttribute('data-download');
    if (name) {
      e.preventDefault();
      try {
        const files = await fetchFiles(ref, state.picked ? state.version.n : null);
        if (files[name]) download(name, files[name]); else setNotice('That file is not available for this version.');
      } catch {
        setNotice('Could not fetch that file. Try again.');
      }
      return;
    }
    const href = a.getAttribute('href') || '';
    if (href.startsWith(`/ds/${ref}`) && !e.metaKey && !e.ctrlKey && !e.shiftKey && !a.target) {
      e.preventDefault();
      navigate(href);
    }
  };

  const onChange = (e) => {
    if (!e.target.matches?.('[data-ds-version]')) return;
    const n = Number(e.target.value);
    const current = state.versions?.[0]?.n;
    navigate(pageHref(ref, where.page, n === current ? null : n));
  };

  if (state.status === 'loading') return <Note brand={null} title="Loading…">One moment.</Note>;
  if (state.status === 'missing') return <Note brand={null} title="Not found">There is no design system docs site at this address. It may be unpublished, or the link may have changed.</Note>;
  if (state.status === 'error') return <Note brand={null} title="Could not load">Something went wrong reaching designlang. Try again in a minute.</Note>;
  if (state.state === 'locked') {
    return (
      <Gate
        site={state.site}
        onUnlock={async (pw) => {
          const res = await submitPassword(ref, pw);
          if (res.ok) await load(where);
          return res;
        }}
      />
    );
  }
  if (!state.doc) return <Note brand={state.site.brand} title={state.site.title}>This site has no version yet. Check back soon.</Note>;

  return (
    <Shell brand={state.site.brand}>
      {/* The pages are drawn from escaped, validated data by lib/dssite/render.js. */}
      <div onClick={onClick} onChange={onChange} dangerouslySetInnerHTML={{ __html: rendered.html }} />
      {notice && <p className="ds-banner" role="status" style={{ position: 'fixed', bottom: 16, left: 16, right: 16, margin: 0, zIndex: 40 }}>{notice} <button type="button" className="ds-btn ds-btn-quiet" onClick={() => setNotice(null)}>Dismiss</button></p>}
    </Shell>
  );
}
