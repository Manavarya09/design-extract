'use client';

// /workspace: members, roles, invites, seat usage and the plan of the
// workspace you are working in (the switcher in the nav picks it).

import { useCallback, useEffect, useState } from 'react';
import { ErrorNote, Gate, vaultFetch } from '../projects/vault-ui';
import useAccount from '../components/account/useAccount';
import useWorkspaces, { forgetWorkspaces } from '../components/workspace/useWorkspaces';
import IntervalToggle from '../components/account/IntervalToggle';
import { openBillingPortal, startCheckout } from '../../lib/api.js';
import { PLANS, WORKSPACE_PLAN_KEYS, planPrice } from '../../lib/plan.js';
import {
  ROLES, ROLE_BLURB, ROLE_LABEL, can, canChangeRole, canRemoveMember, invitableRoles,
} from '../../lib/workspace/permissions.js';
import { seatSummary } from '../../lib/workspace/seats.js';
import './workspace.css';

function formatDay(iso) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function initialOf(email) {
  return (email || '?').slice(0, 1).toUpperCase();
}

function planLine(ws) {
  const plan = PLANS[ws.plan]?.name || ws.plan;
  if (ws.kind === 'personal') return `${plan}, just for you`;
  if (ws.subscription_status === 'active') {
    const price = planPrice(ws.plan, ws.billing_interval) || '';
    return `${plan}${price ? `, ${price}` : ''}. Renews ${ws.current_period_end ? formatDay(ws.current_period_end) : 'automatically'}.`;
  }
  if (ws.subscription_status === 'cancelled' && ws.current_period_end && new Date(ws.current_period_end) > new Date()) {
    return `${plan}, cancelled. Access ends ${formatDay(ws.current_period_end)}.`;
  }
  if (ws.subscription_status === 'on_hold') return 'The last payment failed. The owner needs to update the card.';
  return 'No plan yet. One seat and no credits until the owner chooses Team or Agency.';
}

function Meter({ label, used, limit, id }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="ws-meter">
      <div className="ws-meter-top"><span id={id}>{label}</span><strong>{used} of {limit}</strong></div>
      <div className="ws-meter-track" role="progressbar" aria-labelledby={id} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)}>
        <div className="ws-meter-bar" style={{ width: `${pct}%` }} data-full={pct >= 100 ? 'true' : undefined} />
      </div>
    </div>
  );
}

function CreateForm({ onCreated, autoFocus }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await vaultFetch('/api/workspaces', { method: 'POST', body: JSON.stringify({ name }) });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    setName('');
    onCreated(res.body.id);
  };

  return (
    <form className="vt-form" onSubmit={submit} aria-busy={busy}>
      <label className="ws-sr" htmlFor="ws-new-name">Team workspace name</label>
      <input
        id="ws-new-name" className="vt-input" type="text" maxLength={60} required autoFocus={autoFocus}
        placeholder="Acme design team" autoComplete="organization" value={name} onChange={(e) => setName(e.target.value)} disabled={busy}
      />
      <button type="submit" className="vt-btn vt-btn-navy" disabled={busy || !name.trim()}>{busy ? 'Creating…' : 'Create workspace'}</button>
      {error && <div style={{ flexBasis: '100%' }}><ErrorNote error={error.error} code={error.code} /></div>}
    </form>
  );
}

function Members({ ws, you, reload, announce }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const act = async (key, path, init, done) => {
    setBusy(key); setError(null);
    const res = await vaultFetch(path, init);
    setBusy(null);
    if (!res.ok) { setError(res.body); return; }
    announce(done);
    reload();
  };

  return (
    <section className="vt-card" aria-labelledby="ws-members">
      <div className="vt-card-head"><h2 id="ws-members">People</h2><p>{ws.members.length} {ws.members.length === 1 ? 'member' : 'members'}</p></div>
      <ul className="ws-people">
        {ws.members.map((m) => {
          const self = m.user_id === you;
          const choices = ROLES.filter((r) => r === m.role || canChangeRole(ws.role, m.role, r, { self }));
          const editable = choices.length > 1;
          const removable = canRemoveMember(ws.role, m.role, { self });
          const who = m.email || 'Unknown';
          return (
            <li key={m.user_id} className="ws-person">
              <span className="ws-avatar" aria-hidden>{initialOf(m.email)}</span>
              <div className="ws-person-id">
                <span className="vt-clip">{who}</span>
                {self && <span className="ws-you">You</span>}
              </div>
              {editable ? (
                <>
                  <label className="ws-sr" htmlFor={`role-${m.user_id}`}>Role for {who}</label>
                  <select
                    id={`role-${m.user_id}`} className="vt-select ws-role" value={m.role} disabled={busy === m.user_id}
                    onChange={(e) => {
                      const role = e.target.value;
                      if (role === 'owner' && !window.confirm(`Hand ${ws.name} to ${who}? You will become an admin.`)) return;
                      act(m.user_id, `/api/workspaces/${ws.id}/members/${m.user_id}`, { method: 'PATCH', body: JSON.stringify({ role }) }, `${who} is now ${ROLE_LABEL[role].toLowerCase()}.`);
                    }}
                  >
                    {choices.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </select>
                </>
              ) : (
                <span className={`vt-chip ws-role-chip ws-role-${m.role}`}>{ROLE_LABEL[m.role]}</span>
              )}
              {removable ? (
                confirm === m.user_id ? (
                  <span className="ws-confirm">
                    <button type="button" className="vt-btn vt-btn-sm vt-btn-navy" disabled={busy === m.user_id}
                      onClick={() => { setConfirm(null); act(m.user_id, `/api/workspaces/${ws.id}/members/${m.user_id}`, { method: 'DELETE' }, self ? `You left ${ws.name}.` : `${who} was removed.`).then(() => { if (self) { forgetWorkspaces(); window.location.href = '/workspace'; } }); }}>
                      {self ? 'Leave' : 'Remove'}
                    </button>
                    <button type="button" className="vt-btn vt-btn-sm vt-btn-quiet" onClick={() => setConfirm(null)}>Keep</button>
                  </span>
                ) : (
                  <button type="button" className="vt-link" aria-label={`${self ? 'Leave' : 'Remove'} ${who}`} onClick={() => setConfirm(m.user_id)}>
                    {self ? 'Leave' : 'Remove'}
                  </button>
                )
              ) : <span />}
            </li>
          );
        })}
      </ul>
      {error && <ErrorNote error={error.error} code={error.code} />}
    </section>
  );
}

function Invites({ ws, reload, announce }) {
  const roles = invitableRoles(ws.role);
  const seats = seatSummary(ws.seats_used, ws.seats);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(roles.includes('editor') ? 'editor' : roles[0] || 'viewer');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [link, setLink] = useState(null);

  const send = async (e) => {
    e.preventDefault();
    setBusy('invite'); setError(null); setLink(null);
    const res = await vaultFetch(`/api/workspaces/${ws.id}/invites`, { method: 'POST', body: JSON.stringify({ email, role }) });
    setBusy(null);
    if (!res.ok) { setError(res.body); return; }
    setEmail('');
    if (res.body.link) setLink({ email: res.body.invite.email, url: res.body.link });
    announce(res.body.emailed ? `Invite sent to ${res.body.invite.email}.` : `Invite made for ${res.body.invite.email}. Email is not set up here, so copy the link below.`);
    reload();
  };

  const act = async (id, init, done) => {
    setBusy(id); setError(null);
    const res = await vaultFetch(`/api/workspaces/${ws.id}/invites/${id}`, init);
    setBusy(null);
    if (!res.ok) { setError(res.body); return; }
    if (res.body.link) setLink({ email: res.body.invite?.email, url: res.body.link });
    announce(done);
    reload();
  };

  if (!can(ws.role, 'member.invite')) {
    return (
      <section className="vt-card vt-tone-grey" aria-labelledby="ws-invite">
        <div className="vt-card-head"><h2 id="ws-invite">Invite people</h2></div>
        <p className="vt-note">Only admins and the owner can invite people. Ask one of them to add someone.</p>
      </section>
    );
  }
  return (
    <section className="vt-card vt-tone-lime" aria-labelledby="ws-invite">
      <div className="vt-card-head"><h2 id="ws-invite" style={{ color: 'var(--navy)' }}>Invite people</h2><p style={{ color: 'var(--navy)' }}>{seats.left} {seats.left === 1 ? 'seat' : 'seats'} left</p></div>
      {seats.full && (
        <p className="ws-seatfull" role="status">
          All {seats.seats} seats are taken or held by open invites.{' '}
          {can(ws.role, 'billing.manage') ? <a href="#ws-plan">Upgrade the plan</a> : 'Ask the owner to upgrade the plan.'}
        </p>
      )}
      <form className="ws-invite-form" onSubmit={send} aria-busy={busy === 'invite'}>
        <label className="vt-field">Email
          <input className="vt-input" type="email" required autoComplete="off" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={seats.full} />
        </label>
        <label className="vt-field">Role
          <select className="vt-select" value={role} onChange={(e) => setRole(e.target.value)} disabled={seats.full} aria-describedby="ws-role-blurb">
            {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
        <button type="submit" className="vt-btn vt-btn-navy" disabled={seats.full || busy === 'invite' || !email}>{busy === 'invite' ? 'Sending…' : 'Send invite'}</button>
      </form>
      <p id="ws-role-blurb" className="ws-blurb">{ROLE_BLURB[role]}</p>
      {error && <ErrorNote error={error.error} code={error.code} />}
      {link && (
        <div className="ws-link" role="status">
          <label htmlFor="ws-link-url">Invite link for {link.email}. It works for 7 days and only with that email.</label>
          <div className="ws-link-row">
            <input id="ws-link-url" className="vt-input" readOnly value={link.url} onFocus={(e) => e.target.select()} />
            <button type="button" className="vt-btn vt-btn-sm vt-btn-quiet" onClick={() => navigator.clipboard?.writeText(link.url).then(() => announce('Link copied.'))}>Copy</button>
          </div>
        </div>
      )}
      {ws.invites.length > 0 && (
        <>
          <h3 className="ws-sub">Open invites</h3>
          <ul className="ws-people">
            {ws.invites.map((i) => (
              <li key={i.id} className="ws-person ws-invite-row">
                <span className="ws-avatar ws-avatar-ghost" aria-hidden>{initialOf(i.email)}</span>
                <div className="ws-person-id">
                  <span className="vt-clip">{i.email}</span>
                  <span className="vt-meta">{i.expired ? 'Expired' : `Expires ${formatDay(i.expires_at)}`}</span>
                </div>
                <span className={`vt-chip ws-role-chip ws-role-${i.role}`}>{ROLE_LABEL[i.role]}</span>
                <span className="ws-confirm">
                  <button type="button" className="vt-link" disabled={busy === i.id} aria-label={`Resend the invite to ${i.email}`}
                    onClick={() => act(i.id, { method: 'POST', body: '{}' }, `New invite sent to ${i.email}.`)}>Resend</button>
                  <button type="button" className="vt-link" disabled={busy === i.id} aria-label={`Revoke the invite to ${i.email}`}
                    onClick={() => act(i.id, { method: 'DELETE' }, `Invite to ${i.email} revoked.`)}>Revoke</button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function PlanCard({ ws, announce }) {
  const [interval, setInterval] = useState('month');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const owner = can(ws.role, 'billing.manage');
  const active = ws.subscription_status === 'active';

  const go = async (fn, key) => {
    setBusy(key); setError(null);
    const message = await fn();
    setBusy(null);
    if (message) setError({ error: message });
  };

  return (
    <section id="ws-plan" className="vt-card vt-tone-purple" aria-labelledby="ws-plan-h">
      <div className="vt-card-head"><h2 id="ws-plan-h" style={{ color: 'var(--navy)' }}>Plan</h2></div>
      <p className="ws-plan-line">{planLine(ws)}</p>
      {!owner && <p className="ws-blurb">Only the owner can change the plan or the card.</p>}
      {owner && active && ws.has_billing && (
        <button type="button" className="vt-btn vt-btn-navy" disabled={busy === 'portal'} onClick={() => go(() => openBillingPortal({ workspaceId: ws.id }), 'portal')}>
          Manage billing
        </button>
      )}
      {owner && !active && (
        <>
          <IntervalToggle value={interval} onChange={setInterval} />
          <div className="ws-plans">
            {WORKSPACE_PLAN_KEYS.map((key) => {
              const p = PLANS[key];
              return (
                <div key={key} className="ws-plan-opt">
                  <strong>{p.name}</strong>
                  <span>{planPrice(key, interval)}</span>
                  <span className="ws-plan-facts">{p.seats} seats, {p.credits.toLocaleString()} credits, {p.projects} projects, {p.monitors} monitors</span>
                  <button type="button" className="vt-btn vt-btn-sm vt-btn-navy" disabled={!!busy} onClick={() => go(() => startCheckout(interval, { plan: key, workspaceId: ws.id }), key)}>
                    {busy === key ? 'Opening checkout…' : `Choose ${p.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
      {error && <ErrorNote error={error.error} code={error.code} />}
    </section>
  );
}

function Danger({ ws }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sure, setSure] = useState(false);
  const owner = ws.role === 'owner';
  const blocked = ws.subscription_status === 'active'
    || (ws.subscription_status === 'cancelled' && ws.current_period_end && new Date(ws.current_period_end) > new Date());

  const remove = async () => {
    setBusy(true); setError(null);
    const res = await vaultFetch(`/api/workspaces/${ws.id}`, { method: 'DELETE' });
    setBusy(false);
    if (!res.ok) { setError(res.body); return; }
    forgetWorkspaces();
    window.location.href = '/workspace';
  };

  if (!owner) return null;
  return (
    <section className="vt-card" aria-labelledby="ws-danger">
      <div className="vt-card-head"><h2 id="ws-danger">Delete this workspace</h2></div>
      <p className="vt-note">
        This removes its projects, snapshots, monitors and comments for everyone. {blocked
          ? 'Cancel the subscription from Manage billing first. You can delete once the paid period has ended.'
          : 'It cannot be undone.'}
      </p>
      {sure ? (
        <span className="ws-confirm">
          <button type="button" className="vt-btn vt-btn-sm vt-btn-navy" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : `Delete ${ws.name}`}</button>
          <button type="button" className="vt-btn vt-btn-sm vt-btn-quiet" onClick={() => setSure(false)}>Keep it</button>
        </span>
      ) : (
        <button type="button" className="vt-btn vt-btn-sm vt-btn-quiet" disabled={blocked} onClick={() => setSure(true)}>Delete workspace</button>
      )}
      {error && <ErrorNote error={error.error} code={error.code} />}
    </section>
  );
}

function Team({ id, you }) {
  const { gate, status, data, error, code, refetch } = useDetail(id);
  const [message, setMessage] = useState('');
  const [justPaid, setJustPaid] = useState(false);

  useEffect(() => { setJustPaid(new URLSearchParams(window.location.search).get('checkout') === 'done'); }, []);
  // The webhook can land a few seconds after Dodo sends people back.
  useEffect(() => {
    if (!justPaid || data?.subscription_status === 'active') return undefined;
    const t = window.setInterval(refetch, 3000);
    const stop = window.setTimeout(() => window.clearInterval(t), 60000);
    return () => { window.clearInterval(t); window.clearTimeout(stop); };
  }, [justPaid, data?.subscription_status, refetch]);

  if (gate || status === 'loading' || status === 'idle') return <div className="vt-skeleton" aria-hidden />;
  if (status === 'error') return <ErrorNote error={error} code={code} />;
  const ws = data;
  const seats = seatSummary(ws.seats_used, ws.seats);

  return (
    <>
      <div className="vt-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="vt-title">{ws.name}</h1>
          <p className="vt-sub">
            <span className={`vt-chip ws-role-chip ws-role-${ws.role}`}>{ROLE_LABEL[ws.role]}</span>{' '}
            <span className="vt-chip vt-chip-kind">{PLANS[ws.plan]?.name || ws.plan}</span>
          </p>
        </div>
      </div>
      <p className="ws-live" role="status" aria-live="polite">{message}</p>
      {justPaid && ws.subscription_status !== 'active' && <p className="acct-banner">Payment received. The plan updates in a few seconds.</p>}
      {justPaid && ws.subscription_status === 'active' && <p className="acct-banner">{ws.name} is on {PLANS[ws.plan]?.name}. Thanks for supporting designlang.</p>}

      <div className="ws-layout">
        <div className="vt-stack">
          <Members ws={ws} you={you} reload={refetch} announce={setMessage} />
          <Invites ws={ws} reload={refetch} announce={setMessage} />
        </div>
        <div className="vt-stack">
          <section className="vt-card" aria-labelledby="ws-usage">
            <div className="vt-card-head"><h2 id="ws-usage">Seats and usage</h2></div>
            <Meter id="m-seats" label="Seats" used={seats.used} limit={seats.seats} />
            <Meter id="m-projects" label="Projects" used={ws.counts.projects} limit={ws.limits.projects} />
            <Meter id="m-monitors" label="Monitors" used={ws.counts.monitors} limit={ws.limits.monitors} />
            <Meter id="m-credits" label="Credits this month, shared" used={ws.limits.credits_used} limit={ws.limits.credits} />
            <p className="vt-note" style={{ marginTop: 12 }}>Credits are one pool for everyone here. They reset on the 1st (UTC).</p>
          </section>
          <PlanCard ws={ws} announce={setMessage} />
          <Danger ws={ws} />
        </div>
      </div>
    </>
  );
}

function useDetail(id) {
  const { enabled, loading, user } = useAccount();
  const [state, setState] = useState({ status: 'idle', data: null, error: null, code: null });
  const load = useCallback(async () => {
    const res = await vaultFetch(`/api/workspaces/${id}`);
    setState(res.ok
      ? { status: 'ready', data: res.body.workspace, error: null, code: null }
      : { status: 'error', data: null, error: res.body?.error || 'Something went wrong.', code: res.body?.code || null });
  }, [id]);
  useEffect(() => { if (user && id) { setState((s) => (s.status === 'ready' ? s : { ...s, status: 'loading' })); load(); } }, [user, id, load]);
  return { gate: !enabled || loading || !user, ...state, refetch: load };
}

export default function WorkspaceView() {
  const { user } = useAccount();
  const { status, workspaces, current, setCurrent, reload } = useWorkspaces();
  const [wantsNew, setWantsNew] = useState(false);
  const accountGate = useGate();

  useEffect(() => { setWantsNew(new URLSearchParams(window.location.search).get('new') === '1'); }, []);

  if (accountGate) return <Gate gate={accountGate} what="your workspaces" />;
  if (status === 'loading' || status === 'idle') return <div className="vt-skeleton" aria-hidden />;
  if (status === 'error') return <ErrorNote error="Workspaces are not available right now." code="accounts_unavailable" />;

  const teams = workspaces.filter((w) => w.kind === 'team');
  const created = async (id) => { await reload(); setCurrent(id); setWantsNew(false); window.history.replaceState(null, '', '/workspace'); };

  if (current?.kind === 'team' && !wantsNew) {
    return (
      <>
        <Team id={current.id} you={user?.id} />
        <section className="vt-card ws-more" aria-labelledby="ws-another">
          <div className="vt-card-head"><h2 id="ws-another">Another team</h2></div>
          <CreateForm onCreated={created} />
        </section>
      </>
    );
  }

  return (
    <>
      <div className="vt-head">
        <div>
          <h1 className="vt-title">Work as a <strong>team</strong></h1>
          <p className="vt-sub">A workspace shares projects, monitors, changelogs and one pool of credits. People join by email and get a role: owner, admin, editor or viewer.</p>
        </div>
      </div>
      <div className="ws-layout">
        <section className="vt-card vt-tone-purple" aria-labelledby="ws-create">
          <div className="vt-card-head"><h2 id="ws-create" style={{ color: 'var(--navy)' }}>Create a team workspace</h2></div>
          <p className="ws-blurb" style={{ marginTop: 0 }}>You become the owner. Choose Team ({PLANS.team.price}/month, {PLANS.team.seats} seats) or Agency ({PLANS.agency.price}/month, {PLANS.agency.seats} seats) from its page when you are ready to invite people.</p>
          <CreateForm onCreated={created} autoFocus={wantsNew} />
        </section>
        <section className="vt-card" aria-labelledby="ws-yours">
          <div className="vt-card-head"><h2 id="ws-yours">Your workspaces</h2></div>
          <ul className="ws-people">
            {workspaces.map((w) => (
              <li key={w.id} className="ws-person">
                <span className="ws-avatar" aria-hidden>{initialOf(w.kind === 'personal' ? 'P' : w.name)}</span>
                <div className="ws-person-id"><span className="vt-clip">{w.kind === 'personal' ? 'Personal' : w.name}</span></div>
                <span className={`vt-chip ws-role-chip ws-role-${w.role}`}>{ROLE_LABEL[w.role]}</span>
                <button type="button" className="vt-link" onClick={() => { setCurrent(w.id); setWantsNew(false); }}>Open</button>
              </li>
            ))}
          </ul>
          {teams.length === 0 && <p className="vt-note">You are not in a team yet. Accept an invite from your email, or create one.</p>}
        </section>
      </div>
    </>
  );
}

// 'loading' | 'disabled' | 'signed-out' | null, in the shape Gate wants.
function useGate() {
  const { enabled, loading, user } = useAccount();
  if (loading) return 'loading';
  if (!enabled) return 'disabled';
  return user ? null : 'signed-out';
}
