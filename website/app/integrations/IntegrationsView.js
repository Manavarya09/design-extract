'use client';

// Setup for Slack (connect, test, toggle), the GitHub Action (copyable
// workflow), the Figma plugin and the MCP server. The setup text is always
// shown; only the Slack card needs an account.

import { useCallback, useEffect, useState } from 'react';
import useAccount from '../components/account/useAccount';
import { SkeletonPage } from '../components/ui/Skeleton';
import CodeBlock from '../components/context/CodeBlock';
import { apiFetch, openPaywall, LIVE_API } from '../../lib/api.js';
import { gateWorkflow, SLACK_STEPS, FIGMA_STEPS, MCP_STEPS } from '../../lib/integrations/setup.js';
import '../components/context/context.css';
import './integrations.css';

const when = (iso) => {
  if (!iso) return null;
  try { return new Date(iso).toLocaleString(); } catch { return null; }
};

function Steps({ items }) {
  return (
    <ol className="int-steps">
      {items.map((s) => <li key={s}>{s}</li>)}
    </ol>
  );
}

function SlackCard() {
  const { enabled, loading, user } = useAccount();
  const [status, setStatus] = useState(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);

  const call = useCallback(async (key, method, body) => {
    setBusy(key); setError(null); setNote(null);
    const res = await apiFetch('/api/integrations/slack', {
      method,
      ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const data = await res.json().catch(() => null);
    setBusy(null);
    if (!res.ok) {
      if (data?.code === 'sign_in') openPaywall('sign_in');
      setError(data?.error || 'Something went wrong.');
      return null;
    }
    return data;
  }, []);

  useEffect(() => {
    if (!user || !LIVE_API) return;
    call('load', 'GET').then((d) => d && setStatus(d));
  }, [user, call]);

  const connect = async (e) => {
    e.preventDefault();
    const d = await call('connect', 'POST', { url });
    if (d) { setStatus(d); setUrl(''); setNote('Connected. A test message is in your channel.'); }
  };
  const test = async () => { const d = await call('test', 'POST', { test: true }); if (d) { setNote('Test message sent.'); call('load', 'GET').then((s) => s && setStatus(s)); } };
  const toggle = async (field, value) => { const d = await call(field, 'PATCH', { [field]: value }); if (d) setStatus(d); };
  const disconnect = async () => { const d = await call('remove', 'DELETE'); if (d) { setStatus(d); setNote('Disconnected and deleted.'); } };

  let body;
  if (!LIVE_API) body = <p className="acct-note">Integrations run on designlang.app.</p>;
  else if (loading) body = <SkeletonPage label="Loading integrations" lines={3} />;
  else if (!enabled) body = <p className="acct-note">Accounts are coming soon.</p>;
  else if (!user) body = <button type="button" className="paywall-btn" onClick={() => openPaywall('sign_in')}>Sign in to connect Slack</button>;
  else if (!status) body = error ? <p className="acct-note" role="alert">{error}</p> : <SkeletonPage label="Loading integrations" lines={3} />;
  else if (status.connected) {
    body = (
      <>
        <div className="int-connected">
          <span className={`ctx-pill ${status.status === 'ok' ? '' : 'ctx-pill-quiet'}`}>
            {status.status === 'ok' ? 'Connected' : status.status === 'revoked' ? 'Webhook removed in Slack' : 'Last send failed'}
          </span>
          <code className="int-hint">{status.hint}</code>
        </div>
        {status.last_error && <p className="ctx-error" role="alert">{status.last_error}</p>}
        {when(status.last_ok_at) && <p className="acct-note">Last delivered {when(status.last_ok_at)}.</p>}
        <label className="int-toggle">
          <input type="checkbox" checked={status.alerts} disabled={!!busy} onChange={(e) => toggle('alerts', e.target.checked)} />
          <span>Send monitor alerts as they are confirmed</span>
        </label>
        <label className="int-toggle">
          <input type="checkbox" checked={status.weekly_report} disabled={!!busy} onChange={(e) => toggle('weekly_report', e.target.checked)} />
          <span>Send the weekly design report on Mondays</span>
        </label>
        <div className="ctx-form">
          <button type="button" className="paywall-btn" disabled={!!busy} onClick={test}>{busy === 'test' ? 'Sending…' : 'Send a test'}</button>
          <button type="button" className="paywall-btn paywall-btn-quiet" disabled={!!busy} onClick={disconnect}>Disconnect</button>
        </div>
        <details className="int-replace">
          <summary>Use a different webhook</summary>
          <form className="ctx-form" onSubmit={connect}>
            <input className="ctx-input ctx-grow" type="password" autoComplete="off" spellCheck={false} placeholder="https://hooks.slack.com/services/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Slack webhook URL" />
            <button type="submit" className="paywall-btn" disabled={!!busy || !url}>Replace</button>
          </form>
        </details>
      </>
    );
  } else {
    body = (
      <form className="ctx-form" onSubmit={connect}>
        <input className="ctx-input ctx-grow" type="password" autoComplete="off" spellCheck={false} placeholder="https://hooks.slack.com/services/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Slack webhook URL" />
        <button type="submit" className="paywall-btn" disabled={!!busy || !url}>{busy === 'connect' ? 'Testing…' : 'Connect and send a test'}</button>
      </form>
    );
  }

  return (
    <section className="ctx-card ctx-wide" id="slack">
      <span className="ctx-eyebrow">Slack</span>
      <h2>Alerts and a weekly report, in a channel</h2>
      <p>Confirmed design changes on the sites you monitor arrive as Slack messages with the change summary, colour swatches and a link to the diff. On Mondays you also get a report of every monitored site&apos;s changes and drift trend.</p>
      <Steps items={SLACK_STEPS} />
      {body}
      {error && status && <p className="ctx-error" role="alert">{error}</p>}
      {note && <p className="int-note" role="status">{note}</p>}
      <p className="acct-note">Only <code>hooks.slack.com</code> webhooks are accepted. The URL is encrypted before it is stored and is never shown again, only a masked hint.</p>
    </section>
  );
}

export default function IntegrationsView() {
  return (
    <div className="ctx-grid">
      <SlackCard />

      <section className="ctx-card ctx-side ctx-lime">
        <span className="ctx-eyebrow">What you get</span>
        <h2>The same alerts, wherever you work</h2>
        <p>Email stays on. Slack adds instant delivery and a weekly summary. The GitHub Action and the Figma plugin read the same saved project, so they never disagree about what the brand is.</p>
        <a className="paywall-btn paywall-btn-navy int-btn" href="/monitors">Set up monitors</a>
      </section>

      <section className="ctx-card ctx-full" id="github">
        <span className="ctx-eyebrow">GitHub Action</span>
        <h2>Preview Gate: check every pull request</h2>
        <p>On each pull request it reads your preview deploy, compares its tokens with your saved project (or a committed tokens file), runs Brand Check on the changed files and keeps one comment up to date with the token diff, new contrast failures and brand violations. It fails the job only if you set a severity.</p>
        <Steps items={[
          'On your project page, open Connect and create a token that follows the latest snapshot.',
          'In GitHub, add it as a repository secret named DESIGNLANG_KEY.',
          'Add this workflow. Pin the action to a release tag.',
        ]} />
        <CodeBlock text={gateWorkflow()} label="Copy workflow" />
        <p className="acct-note">
          Read the preview in your runner with the free engine (the default), or set <code>extract: hosted</code> to have designlang read it (1 credit, Pro).
          Full options are in the <a href="https://github.com/Manavarya09/design-extract/tree/main/github-action#readme" target="_blank" rel="noreferrer">action README</a>.
        </p>
      </section>

      <section className="ctx-card ctx-side ctx-tint" id="figma">
        <span className="ctx-eyebrow">Figma plugin</span>
        <h2>Variables and styles from your project</h2>
        <p>Creates Primitives and Semantic variable collections with light and dark modes, keeps semantic tokens aliased to primitives, adds text and effect styles, and updates in place when you sync again. No Enterprise plan needed.</p>
        <Steps items={FIGMA_STEPS} />
      </section>

      <section className="ctx-card ctx-wide" id="mcp">
        <span className="ctx-eyebrow">MCP</span>
        <h2>Give your coding agent the brand</h2>
        <p>Claude Code, Cursor and any MCP client can read a saved project&apos;s current tokens, rules and a code checker, so what they write matches the site.</p>
        <Steps items={MCP_STEPS} />
        <div className="ctx-form">
          <a className="paywall-btn" href="/projects">Pick a project</a>
          <a className="paywall-btn paywall-btn-quiet" href="/connect">Open Connect</a>
        </div>
      </section>
    </div>
  );
}
