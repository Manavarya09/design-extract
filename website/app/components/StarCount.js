'use client';

import { useEffect, useState } from 'react';

// The count is baked in at build time, but the build machine is often
// rate-limited by GitHub. The browser refreshes it, trying ungh.cc (a cached
// GitHub mirror with no per-visitor limit) before GitHub itself, and keeps it
// for a few hours so each visit doesn't ask again.
const SOURCES = [
  ['https://ungh.cc/repos/Manavarya09/design-extract', (d) => d?.repo?.stars],
  ['https://api.github.com/repos/Manavarya09/design-extract', (d) => d?.stargazers_count],
];
const CACHE_KEY = 'dl-stars';
const CACHE_MS = 6 * 60 * 60 * 1000;

export function formatStars(n) {
  if (n == null) return null;
  if (n < 1000) return String(n);
  const k = n / 1000;
  return (k >= 10 ? k.toFixed(0) : k.toFixed(1)) + 'k';
}

function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c && typeof c.n === 'number' && Date.now() - c.at < CACHE_MS) return c.n;
  } catch { /* storage blocked */ }
  return null;
}

async function fromSources() {
  for (const [url, pick] of SOURCES) {
    try {
      const r = await fetch(url);
      if (!r.ok) continue;
      const n = pick(await r.json());
      if (typeof n === 'number') return n;
    } catch { /* try the next one */ }
  }
  return null;
}

let pending = null;
function fetchStars() {
  pending ??= fromSources().then((n) => {
    if (n != null) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ n, at: Date.now() })); } catch { /* ignore */ }
    }
    return n;
  });
  return pending;
}

export function useStars(initial) {
  const [stars, setStars] = useState(initial ?? null);
  useEffect(() => {
    const cached = readCache();
    if (cached != null) { setStars(cached); return; }
    let live = true;
    fetchStars().then((n) => { if (live && n != null) setStars(n); });
    return () => { live = false; };
  }, []);
  return stars;
}

export default function StarCount({ initial, suffix = '' }) {
  const text = formatStars(useStars(initial));
  if (!text) return null;
  return <span className="mono">{text}{suffix}</span>;
}
