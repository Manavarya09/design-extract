'use client';

// The switch between the site's dark appearance (the default) and its light
// one. The choice is kept in the browser; a script in the layout's head
// applies it before the page paints.

import { useEffect, useState } from 'react';

const KEY = 'dl-site-theme';

export default function SiteTheme() {
  const [light, setLight] = useState(false);
  useEffect(() => { setLight(document.documentElement.dataset.site === 'light'); }, []);
  const flip = () => {
    const next = !light;
    setLight(next);
    if (next) document.documentElement.dataset.site = 'light';
    else delete document.documentElement.dataset.site;
    try { if (next) window.localStorage.setItem(KEY, 'light'); else window.localStorage.removeItem(KEY); } catch { /* storage is optional */ }
  };
  return (
    <button type="button" className="site-theme" onClick={flip} aria-pressed={light} aria-label="Light appearance" title={light ? 'Switch to dark' : 'Switch to light'}>
      <svg className="to-light" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" /></svg>
      <svg className="to-dark" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z" /></svg>
    </button>
  );
}
