'use client';

// Asks the API whether the owner has hidden or removed this page. The static
// page is built before an owner decides, so the live answer wins: a hidden
// page is covered at once and dropped from the site at the next build.

import { useEffect, useState } from 'react';
import { API_BASE, LIVE_API } from '../../lib/api.js';

export default function OwnerNotice({ host }) {
  const [state, setState] = useState(null);
  useEffect(() => {
    // The static site has no API of its own; without one there is nothing to ask.
    if (process.env.NEXT_PUBLIC_STATIC_SITE === '1' && !LIVE_API) return;
    let live = true;
    fetch(`${API_BASE}/api/awards/state?host=${encodeURIComponent(host)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (live && d) setState(d); })
      .catch(() => {});
    return () => { live = false; };
  }, [host]);

  useEffect(() => {
    const hide = state && state.visibility !== 'public';
    document.querySelectorAll('main > section').forEach((el, i) => { if (i > 0) el.hidden = !!hide; });
    const plate = document.querySelector('[data-awards-page]');
    if (plate) plate.hidden = !!hide;
  }, [state]);

  if (!state) return null;
  if (state.visibility !== 'public') {
    return <div className="aw-msg" role="status">The owner of {host} has {state.visibility === 'removed' ? 'removed' : 'hidden'} this page. It is no longer part of the board.</div>;
  }
  if (state.claimed) return <p className="aw-note" style={{ margin: '0 0 20px' }}>Claimed by the owner of {host}, who proved control of the domain.</p>;
  return null;
}
