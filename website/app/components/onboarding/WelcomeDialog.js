'use client';

// The first-run question, shown once after sign-in: "What do you want to do?",
// answered with one of the three jobs. Picking one saves it as the goal and
// opens that job's setup. Closing it any way (Not now, the X, Escape) counts as
// seen, so it never comes back by itself; the dashboard keeps the same three
// choices at the top. Mounted once in the layout.
//
// To stay cheap it asks the server at most once per signed-in user per browser
// (localStorage), and again only if that answer was "not yet".

import { useEffect, useRef, useState } from 'react';
import useAccount from '../account/useAccount';
import useOnboarding, { changeOnboarding, loadOnboarding } from './useOnboarding';
import { JobGlyph } from './JobGlyph';
import { LIVE_API } from '../../../lib/api.js';
import './onboarding.css';

const key = (id) => `dl-onboarding:${id}`;
const read = (id) => { try { return localStorage.getItem(key(id)); } catch { return null; } };
const write = (id, v) => { try { localStorage.setItem(key(id), v); } catch { /* private window */ } };

// The three choices, drawn the same way here and in the static preview.
export function JobChoices({ steps, onPick, busy }) {
  return (
    <ul className="onb-jobs">
      {steps.map((s) => (
        <li key={s.id}>
          <a
            className={`onb-job onb-job-${s.id}`}
            href={s.href}
            aria-busy={busy === s.id}
            onClick={(e) => { if (onPick) { e.preventDefault(); onPick(s); } }}
          >
            <JobGlyph job={s.id} />
            <span className="onb-job-text">
              <b>{s.title}</b>
              <span>{s.blurb}</span>
            </span>
            <span className="onb-job-go" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9h10M10 5l4 4-4 4" /></svg>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function WelcomeDialog() {
  const ref = useRef(null);
  const [busy, setBusy] = useState(null);
  const { enabled, user } = useAccount();
  const { view } = useOnboarding({ auto: false });

  useEffect(() => {
    if (!enabled || !user || !LIVE_API) return;
    if (read(user.id) === 'done') return;
    loadOnboarding().then((v) => { if (v && !v.showWelcome) write(user.id, 'done'); });
  }, [enabled, user]);

  // Straight back from checkout the overview shows its own welcome instead.
  const [afterCheckout, setAfterCheckout] = useState(false);
  useEffect(() => { setAfterCheckout(new URLSearchParams(window.location.search).has('welcome')); }, []);
  const open = !!view?.showWelcome && !!user && !afterCheckout;
  useEffect(() => {
    const d = ref.current;
    if (open && d && !d.open) d.showModal();
  }, [open]);

  if (!enabled || !user || !view) return null;

  const close = () => ref.current?.close();
  const onClose = () => {
    write(user.id, 'done');
    if (view.showWelcome && !busy) changeOnboarding({ seen: true });
  };
  const pick = async (s) => {
    setBusy(s.id);
    write(user.id, 'done');
    await changeOnboarding({ goal: s.id });
    window.location.href = s.href;
  };

  return (
    <dialog ref={ref} className="paywall onb-welcome" onClose={onClose} aria-labelledby="onb-title" aria-describedby="onb-lede">
      <button type="button" className="paywall-close" aria-label="Close" onClick={close}><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
      <h2 id="onb-title">What do you want to do?</h2>
      <p id="onb-lede">Pick one and we will set it up first. The other two stay on your dashboard.</p>
      <JobChoices steps={view.steps} onPick={pick} busy={busy} />
      <button type="button" className="onb-later" onClick={close}>Not now</button>
    </dialog>
  );
}
