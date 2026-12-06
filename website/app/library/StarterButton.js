'use client';

// The "Build my library" button on /library. The questions, the picking and
// the search they use are in Starter.js, which is only fetched when it is
// needed: the first time someone comes here, or when the button is pressed.
// Someone who asked for less motion is not shown the questions unasked.

import { useEffect, useRef, useState } from 'react';

const KEY = 'dl-library-starter';

export default function StarterButton({ items }) {
  const [Starter, setStarter] = useState(null);
  const [start, setStart] = useState(false);
  const [count, setCount] = useState(0);
  const handle = useRef(null);
  const load = () => import('./Starter').then((m) => setStarter(() => m.default)).catch(() => {});

  useEffect(() => {
    let kept = null;
    let first = false;
    try { const raw = window.localStorage.getItem(KEY); first = raw === null; kept = JSON.parse(raw || 'null'); } catch { /* private window: wait to be asked */ }
    if (kept?.picks?.length) setCount(kept.picks.length);
    else if (first && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) load();
  }, []);

  const press = () => { if (handle.current) handle.current(); else { setStart(true); load(); } };

  return (
    <>
      <p className="st-open">
        <button type="button" className="st-btn" onClick={press}>{count ? `My library (${count})` : 'Build my library'}</button>
        <span>{count ? 'The pieces picked for your project.' : 'Answer five questions and get the pieces that fit your project, as a zip or one prompt.'}</span>
      </p>
      {Starter ? <Starter items={items} start={start} handle={handle} onCount={setCount} /> : null}
    </>
  );
}
