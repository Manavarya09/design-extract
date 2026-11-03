'use client';

// The first-run welcome: three steps, shown once after sign-in. Closing it any
// way (Skip, the X, Escape) counts as seen, so it never comes back by itself;
// the dashboard checklist keeps the steps. Mounted once in the layout.
//
// To stay cheap it asks the server at most once per signed-in user per browser
// (localStorage), and again only if that answer was "not yet".

import { useEffect, useRef } from 'react';
import useAccount from '../account/useAccount';
import useOnboarding, { changeOnboarding, loadOnboarding } from './useOnboarding';
import { LIVE_API } from '../../../lib/api.js';
import './onboarding.css';

const key = (id) => `dl-onboarding:${id}`;
const read = (id) => { try { return localStorage.getItem(key(id)); } catch { return null; } };
const write = (id, v) => { try { localStorage.setItem(key(id), v); } catch { /* private window */ } };

export default function WelcomeDialog() {
  const ref = useRef(null);
  const { enabled, user } = useAccount();
  const { view } = useOnboarding({ auto: false });

  useEffect(() => {
    if (!enabled || !user || !LIVE_API) return;
    if (read(user.id) === 'done') return;
    loadOnboarding().then((v) => { if (v && !v.showWelcome) write(user.id, 'done'); });
  }, [enabled, user]);

  const open = !!view?.showWelcome && !!user;
  useEffect(() => {
    const d = ref.current;
    if (open && d && !d.open) d.showModal();
  }, [open]);

  if (!enabled || !user || !view) return null;

  const close = () => ref.current?.close();
  const onClose = () => {
    write(user.id, 'done');
    if (view.showWelcome) changeOnboarding({ seen: true });
  };
  const first = view.steps.find((s) => !s.done) || view.steps[0];

  return (
    <dialog ref={ref} className="paywall onb-welcome" onClose={onClose} aria-labelledby="onb-title" aria-describedby="onb-lede">
      <button type="button" className="paywall-close" aria-label="Close" onClick={close}>×</button>
      <p className="onb-kicker">Welcome</p>
      <h2 id="onb-title">Three steps to your first design system</h2>
      <p id="onb-lede">It takes a few minutes. You can skip this and find the same list on your dashboard.</p>
      <ol className="onb-steps">
        {view.steps.map((s, i) => (
          <li key={s.id}>
            <span className="onb-num" aria-hidden="true">{i + 1}</span>
            <div><b>{s.title}</b><span>{s.blurb}</span></div>
          </li>
        ))}
      </ol>
      <div className="paywall-actions">
        <a className="paywall-btn" href={first.href} onClick={close}>{first.cta}</a>
        <button type="button" className="paywall-btn paywall-btn-quiet" onClick={close}>Skip for now</button>
      </div>
    </dialog>
  );
}
