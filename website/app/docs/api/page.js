import { openApiSpec } from '../../../lib/agency/openapi.js';
import { SITE_URL } from '../../seo-config';
import '../../projects/projects.css';
import '../../agency/agency.css';

export const metadata = {
  title: 'API — designlang',
  description: 'Read a page\'s design system and fetch your snapshots over HTTP.',
  alternates: { canonical: `${SITE_URL}/docs/api` },
};

const spec = openApiSpec('https://api.designlang.app');
const ops = Object.entries(spec.paths).flatMap(([path, methods]) =>
  Object.entries(methods).map(([method, op]) => ({ path, method: method.toUpperCase(), op })));

const CURL = `curl https://api.designlang.app/api/v1/extract \\
  -H "Authorization: Bearer dla_..." \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://example.com"}'`;

export default function ApiDocsPage() {
  return (
    <main className="vt-page">
      <div className="vt-head"><div>
        <h1 className="vt-title">The <strong>API</strong></h1>
        <p className="vt-sub">{spec.info.description}</p>
      </div></div>
      <div className="ag-stack">
        <section className="ag-card">
          <h2>Authentication</h2>
          <p className="vt-note">Make a key in <a className="vt-link" href="/settings/api">Settings</a> and send it as a bearer token. Keys are shown once. Each key has a per-minute limit set by your plan; a 429 says when to retry.</p>
          <pre className="ag-code">{CURL}</pre>
        </section>
        <section className="ag-card">
          <h2>Endpoints</h2>
          {ops.map(({ path, method, op }) => (
            <div className="ag-row" key={`${method} ${path}`}>
              <div><strong><code>{method} {path}</code></strong><span className="vt-meta">{op.summary}</span></div>
            </div>
          ))}
          <p className="vt-note">The full description is at <a className="vt-link" href="/api/v1/openapi.json">/api/v1/openapi.json</a>.</p>
        </section>
        <section className="ag-card">
          <h2>Errors</h2>
          <p className="vt-note">Every error is JSON with an <code>error</code> message and a <code>code</code>: <code>invalid_key</code>, <code>revoked_key</code>, <code>plan_required</code>, <code>quota</code>, <code>rate_limited</code>, <code>bad_url</code>, <code>not_found</code>.</p>
        </section>
      </div>
    </main>
  );
}
