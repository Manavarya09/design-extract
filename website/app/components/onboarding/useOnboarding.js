'use client';

// The signed-in user's onboarding view (lib/onboarding.js), shared by the
// welcome dialog and the dashboard checklist so they never disagree. One fetch
// at a time; changes are posted and every listener gets the new view.

import { useEffect, useState } from 'react';
import useAccount from '../account/useAccount';
import { LIVE_API, apiFetch } from '../../../lib/api.js';

const EVENT = 'designlang:onboarding';
let cache = null;
let inflight = null;

function publish(view) {
  cache = view;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: view }));
}

async function call(init) {
  try {
    const res = await apiFetch('/api/account/onboarding', init);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function loadOnboarding() {
  if (!inflight) {
    inflight = call().then((view) => { inflight = null; if (view) publish(view); return view; });
  }
  return inflight;
}

// change: { step } | { seen: true } | { dismiss: true } | { restart: true } | { finish: true }
export async function changeOnboarding(change) {
  const view = await call({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(change) });
  if (view) publish(view);
  return view;
}

// { view, loading }. `auto: false` waits for the caller to load it, for the
// global welcome dialog, which only asks once per signed-in user per device.
export default function useOnboarding({ auto = true } = {}) {
  const { enabled, user } = useAccount();
  const [view, setView] = useState(cache);

  useEffect(() => {
    const on = (e) => setView(e.detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  useEffect(() => {
    if (!auto || !enabled || !user || !LIVE_API) return;
    if (cache) setView(cache);
    else loadOnboarding();
  }, [auto, enabled, user]);

  return { view, loading: !!user && !view, enabled: enabled && LIVE_API };
}
