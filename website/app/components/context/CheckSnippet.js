'use client';

// "Check a snippet": paste CSS, Tailwind, JSX or TSX and see what is off the
// project's design system, with the nearest token for each.

import { useState } from 'react';
import { apiFetch, paywallFrom } from '../../../lib/api.js';
import CodeBlock from './CodeBlock';
import './context.css';

const SAMPLE = `.cta {
  color: #6a5cf5;
  background: #ff0000;
  padding: 13px 22px;
  border-radius: 5px;
}`;

const SEV = { error: 'Error', warn: 'Warning', info: 'Tip' };

export default function CheckSnippet({ projectId }) {
  const [code, setCode] = useState(SAMPLE);
  const [path, setPath] = useState('snippet.css');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const run = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch('/api/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ project: projectId, code, path, fix: true }),
      });
      if (await paywallFrom(res)) return;
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Could not check that.');
      setResult(body);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const s = result?.summary;
  return (
    <section className="ctx-card ctx-full" aria-labelledby="ctx-check">
      <span className="ctx-eyebrow">Brand Check</span>
      <h2 id="ctx-check">Check a snippet</h2>
      <p>Nothing you paste is stored or logged.</p>
      <div className="ctx-checks">
        <form onSubmit={run} style={{ display: 'grid', gap: 12 }}>
          <label className="ctx-key-meta" htmlFor="ctx-code">Code</label>
          <textarea id="ctx-code" className="ctx-textarea" value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} maxLength={100000} />
          <div className="ctx-form">
            <input className="ctx-input ctx-grow" value={path} onChange={(e) => setPath(e.target.value)} aria-label="File name" placeholder="Button.tsx" maxLength={100} />
            <button type="submit" className="paywall-btn" disabled={busy || !code.trim()}>{busy ? 'Checking…' : 'Check'}</button>
          </div>
          {error && <p className="ctx-error" role="alert">{error}</p>}
        </form>

        <div className="ctx-results" aria-live="polite">
          {!result && <p>Results appear here, with the nearest token for each miss.</p>}
          {result && (
            <>
              <p><strong>{s.score}% on-brand</strong>{result.site ? ` against ${result.site}` : ''}</p>
              <div className="ctx-counts">
                <span className="ctx-pill ctx-count-error">{s.errors} errors</span>
                <span className="ctx-pill ctx-count-warn">{s.warnings} warnings</span>
                <span className="ctx-pill ctx-count-info">{s.infos} tips</span>
              </div>
              {result.violations.length === 0 ? <p>Nothing to fix.</p> : (
                <ul className="ctx-viol">
                  {result.violations.map((v, i) => (
                    <li key={`${v.line}:${v.column}:${i}`}>
                      <span className={`ctx-sev ctx-sev-${v.severity}`}>{SEV[v.severity]}</span>
                      <span className="ctx-viol-loc">{v.line}:{v.column}</span>
                      {v.message}
                    </li>
                  ))}
                </ul>
              )}
              {result.fixesApplied > 0 && (
                <>
                  <p>{result.fixesApplied} fix{result.fixesApplied === 1 ? '' : 'es'} applied to this copy:</p>
                  <CodeBlock text={result.fixedCode} />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
