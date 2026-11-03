'use client';

import { useEffect, useState } from 'react';
import { ErrorNote, Gate, useVaultData } from '../projects/vault-ui';
import FontReport from '../components/fonts/FontReport';
import SavedReports from '../components/fonts/SavedReports';
import useFontReport from '../components/fonts/useFontReport';
import '../components/fonts/fonts.css';

export default function FontsView() {
  const [url, setUrl] = useState('');
  const [tick, setTick] = useState(0);
  const { gate } = useVaultData(null);
  const { status, report, error, code, saved, run, open } = useFontReport();

  // /fonts?url=example.com fills the box; it does not run, because a run costs a credit.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('url');
    if (q) setUrl(q);
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const clean = url.trim();
    if (!clean) return;
    const target = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
    const out = await run({ url: target });
    if (out?.saved) setTick((t) => t + 1);
    try {
      const next = new URL(window.location.href);
      next.searchParams.set('url', clean);
      window.history.replaceState(null, '', next);
    } catch { /* the address bar is a convenience */ }
  };

  return (
    <>
      <div className="vt-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="vt-title">Fonts</h1>
          <p className="vt-sub">See which web fonts a site loads, who serves them, what each file says it is, and what you could use instead.</p>
        </div>
      </div>

      <Gate gate={gate} what="font reports" />

      {gate === null && (
        <>
          <form className="ft-form" onSubmit={submit}>
            <label className="vt-field" style={{ flex: '1 1 320px' }}>
              Site address
              <input className="vt-input" type="text" inputMode="url" autoComplete="off" placeholder="example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
            </label>
            <button type="submit" className="vt-btn vt-btn-navy" disabled={status === 'running' || !url.trim()} style={{ alignSelf: 'end' }}>
              {status === 'running' ? 'Reading the site…' : 'Check fonts (1 credit)'}
            </button>
          </form>
          {status === 'running' && <p className="vt-note" role="status">Reading the page and its font files. This takes about 20 seconds.</p>}
          {status === 'error' && <ErrorNote error={error} code={code} />}
          {status === 'ready' && report && (
            <div style={{ marginBottom: 24 }}>
              <FontReport report={report} />
              {saved && <p className="vt-note">Saved to your reports.</p>}
            </div>
          )}
          <SavedReports current={saved} refreshKey={tick} onOpen={open} />
        </>
      )}
    </>
  );
}
