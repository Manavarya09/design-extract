'use client';

// The claim flow, four steps on one page: name the site, sign in, prove you
// own the domain, then manage the page. Every step talks to /api/awards.

import { useCallback, useEffect, useState } from 'react';
import useAccount from '../../components/account/useAccount';
import ProviderButton from '../../components/account/ProviderButton';
import { API_BASE, apiFetch } from '../../../lib/api.js';

const SITE = 'https://designlang.app';

function Copy({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="aw-copy" onClick={() => { navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }); }}>
      {done ? 'Copied' : label}
    </button>
  );
}

function Code({ text }) {
  return <div className="aw-code-row"><code className="aw-code">{text}</code><Copy text={text} /></div>;
}

async function call(path, init) {
  const res = await apiFetch(path, init && { ...init, headers: { 'content-type': 'application/json' }, body: init.body ? JSON.stringify(init.body) : undefined });
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  return { ok: res.ok, status: res.status, data, error: data?.error || (res.ok ? null : 'Something went wrong. Try again.'), code: data?.code };
}

export default function ClaimFlow({ known }) {
  const account = useAccount();
  const [host, setHost] = useState('');
  const [claim, setClaim] = useState(null);
  const [local, setLocal] = useState(false);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const [wanted, setWanted] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    const site = new URLSearchParams(window.location.search).get('site');
    if (site) setHost(site.slice(0, 253));
  }, []);

  // Without Supabase keys the browser cannot sign in. A local dev API answers
  // anyway (one fixed user); anywhere else claims are simply unavailable.
  useEffect(() => {
    if (account.loading || account.enabled) return;
    call('/api/awards/claims').then((r) => setLocal(r.ok));
  }, [account.loading, account.enabled]);

  const signedIn = !!account.user || local;

  const start = useCallback(async () => {
    setBusy('start'); setMsg(null);
    const r = await call('/api/awards/claims', { method: 'POST', body: { host } });
    setBusy('');
    if (r.ok) { setClaim(r.data.claim); setHost(r.data.claim.host); setWanted(false); } else setMsg({ step: 1, bad: true, text: r.error });
  }, [host]);

  // Named a site before signing in: carry on once the session arrives.
  useEffect(() => { if (wanted && signedIn && !claim && !busy) start(); }, [wanted, signedIn, claim, busy, start]);

  const act = async (name, path, init, step, good) => {
    setBusy(name); setMsg(null);
    const r = await call(path, init);
    setBusy('');
    if (r.ok && r.data.claim) setClaim(r.data.claim);
    setMsg({ step, bad: !r.ok, text: r.ok ? good : r.error });
    return r;
  };

  const onBoard = claim && known.includes(claim.host);
  const badge = claim ? `${API_BASE || SITE}/api/awards/badge/${claim.host}` : '';
  const cert = claim ? `${API_BASE || SITE}/api/awards/certificate/${claim.host}` : '';
  const page = claim ? `${SITE}/awards/${claim.host}` : '';
  const Msg = ({ step }) => (msg?.step === step ? <p className={`aw-msg ${msg.bad ? 'is-bad' : 'is-good'}`} role="status">{msg.text}</p> : null);
  const unavailable = !account.loading && !account.enabled && !local;

  return (
    <ol className="aw-steps">
      <li className={`aw-step${claim ? ' is-done' : ''}`} aria-labelledby="st1">
        <h2 id="st1">Name your site</h2>
        <div>
          {claim ? <p><b>{claim.host}</b>{onBoard ? ' is on the board.' : ' has not been read yet. Once you have proved you own it you can ask for its first reading.'}</p> : (
            <>
              <p>Enter the address of the site you run. It does not have to be on the board yet.</p>
              <form className="aw-field" onSubmit={(e) => { e.preventDefault(); if (!host.trim()) return; if (signedIn) start(); else { setWanted(true); setMsg({ step: 2, text: 'Sign in to carry on with this site.' }); } }}>
                <input className="aw-input" aria-label="Your site's address" placeholder="example.com" value={host} onChange={(e) => setHost(e.target.value)} autoComplete="off" spellCheck={false} />
                <button className="aw-btn" type="submit" disabled={busy === 'start' || unavailable}>{busy === 'start' ? 'Starting' : 'Continue'}</button>
              </form>
              <Msg step={1} />
            </>
          )}
        </div>
      </li>

      <li className={`aw-step${signedIn ? ' is-done' : ''}`} aria-labelledby="st2">
        <h2 id="st2">Sign in</h2>
        <div>
          {account.user ? <p>Signed in as <b>{account.user.email}</b>. The claim belongs to this account.</p>
            : local ? <p>Local development: sign-in is skipped and claims are kept in memory until the server restarts.</p>
              : unavailable ? <p>Claims are not available in this build of the site. Use <a className="aw-link" href={`${SITE}/awards/claim`}>designlang.app/awards/claim</a>.</p>
                : (
                  <>
                    <p>A claim belongs to an account, so the owner can come back to it. Signing in is free and you return to this page.</p>
                    <div className="aw-field"><ProviderButton provider="google" stay /><ProviderButton provider="github" stay /></div>
                    <Msg step={2} />
                  </>
                )}
        </div>
      </li>

      <li className={`aw-step${claim?.verified ? ' is-done' : !claim ? ' is-off' : ''}`} aria-labelledby="st3">
        <h2 id="st3">Prove you own the domain</h2>
        <div>
          {!claim ? <p>You will get a short code to publish on your site, as a meta tag or a DNS record. Either one is enough.</p>
            : claim.verified ? <p>Verified on {new Date(claim.verifiedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} by {claim.verifiedVia === 'dns' ? 'DNS record' : 'meta tag'}. Leave the {claim.verifiedVia === 'dns' ? 'record' : 'tag'} in place: it is what keeps the claim yours if someone else tries to claim this domain.{claim.proofMissingSince ? <><br /><b>Someone else has proved control of this domain and your {claim.verifiedVia === 'dns' ? 'record' : 'tag'} was not found on {new Date(claim.proofMissingSince).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.</b> Put it back within seven days of that date to keep the claim.</> : null}</p>
              : (
                <>
                  <p>Publish this code on {claim.host} in one of two ways, then check. The code is safe to leave in public, and it should stay there.</p>
                  <div className="aw-methods">
                    <div>
                      <h3>A meta tag</h3>
                      <p>Add this inside the &lt;head&gt; of your home page. A tag in the body does not count.</p>
                      <Code text={claim.instructions.meta.tag} />
                    </div>
                    <div>
                      <h3>A DNS TXT record</h3>
                      <p>Add a TXT record with this name and value.</p>
                      <Code text={claim.instructions.dns.name} />
                      <Code text={claim.instructions.dns.value} />
                    </div>
                  </div>
                  <button className="aw-btn" type="button" disabled={busy === 'verify'} onClick={() => act('verify', `/api/awards/claims/${claim.id}/verify`, { method: 'POST' }, 3, `Verified. ${claim.host} is yours to manage.`)}>{busy === 'verify' ? 'Checking' : 'Check now'}</button>
                  <Msg step={3} />
                </>
              )}
        </div>
      </li>

      <li className={`aw-step${claim?.verified ? '' : ' is-off'}`} aria-labelledby="st4">
        <h2 id="st4">Your page</h2>
        <div>
          {!claim?.verified ? <p>Once verified you can copy a badge with your live rank and a certificate image, ask for a new reading, and hide or remove your page.</p> : (
            <>
              <div className="aw-owner">
                <div>
                  <h3>Rank badge</h3>
                  <p>Shows your live rank and score. It updates on its own when the board changes.</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <p><img src={`${API_BASE}/api/awards/badge/${claim.host}`} alt={`designlang awards badge for ${claim.host}`} height="20" /></p>
                  <Code text={`<a href="${page}"><img src="${badge}" alt="designlang awards rank" height="20"></a>`} />
                  <Code text={`[![designlang awards](${badge})](${page})`} />
                </div>
                <div>
                  <h3>Certificate</h3>
                  <p>A 1200 by 630 image with your rank, score and honours, for sharing.</p>
                  {onBoard && claim.visibility === 'public'
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <p><img src={`${API_BASE}/api/awards/certificate/${claim.host}`} alt={`designlang awards certificate for ${claim.host}`} width="600" height="315" /></p>
                    : <p>There is no certificate while the site is {onBoard ? 'off the board' : 'not on the board'}.</p>}
                  <div className="aw-field">
                    <a className="aw-btn is-quiet" href={`${cert}?format=png`} target="_blank" rel="noopener">Open as PNG</a>
                    <a className="aw-btn is-quiet" href={cert} target="_blank" rel="noopener">Open as SVG</a>
                  </div>
                </div>
                <div>
                  <h3>New reading</h3>
                  <p>Changed your design? Ask for a new reading. One every seven days. The new score replaces the old one, whichever way it moves.</p>
                  <button className="aw-btn is-quiet" type="button" disabled={busy === 'reread' || !!claim.reread.allowedAt || claim.visibility === 'removed'} onClick={async () => { const r = await act('reread', `/api/awards/claims/${claim.id}/reread`, { method: 'POST' }, 4, 'A new reading is queued.'); if (r.ok) setClaim((c) => ({ ...c, reread: { last: r.data.requestedAt, allowedAt: 'soon' } })); }}>{busy === 'reread' ? 'Asking' : 'Ask for a new reading'}</button>
                  {claim.reread.last ? <p style={{ marginTop: 8 }}>Last asked on {new Date(claim.reread.last).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.</p> : null}
                </div>
                <div>
                  <h3>Visibility</h3>
                  <p>{claim.visibility === 'public' ? 'Your page is public and on the board.' : claim.visibility === 'hidden' ? 'Your page is hidden. It is off the board, the awards and the badge until you show it again.' : 'Your page is removed. The site is off the board and will not be read again.'}</p>
                  {claim.visibility !== 'removed' ? (
                    <div className="aw-radio">
                      <button className="aw-chip" type="button" aria-pressed={claim.visibility === 'public'} disabled={!!busy} onClick={() => act('vis', `/api/awards/claims/${claim.id}`, { method: 'PATCH', body: { visibility: 'public' } }, 4, 'Your page is public.')}>Public</button>
                      <button className="aw-chip" type="button" aria-pressed={claim.visibility === 'hidden'} disabled={!!busy} onClick={() => act('vis', `/api/awards/claims/${claim.id}`, { method: 'PATCH', body: { visibility: 'hidden' } }, 4, 'Your page is hidden.')}>Hidden</button>
                      {confirmRemove
                        ? <button className="aw-chip" type="button" disabled={!!busy} onClick={() => { setConfirmRemove(false); act('vis', `/api/awards/claims/${claim.id}`, { method: 'PATCH', body: { visibility: 'removed' } }, 4, 'Your page is removed.'); }}>Yes, remove it for good</button>
                        : <button className="aw-chip" type="button" onClick={() => setConfirmRemove(true)}>Remove</button>}
                    </div>
                  ) : null}
                  {confirmRemove ? <p>Removing cannot be undone from here. To list the site again you would have to write to us.</p> : null}
                </div>
              </div>
              <Msg step={4} />
            </>
          )}
        </div>
      </li>
    </ol>
  );
}
