'use client';

import { useEffect, useState } from 'react';
import Theatre from '../components/theatre/Theatre';

// The static build can't read ?u= on the server, so pick it up here.
export default function LiveWatch() {
  const [initial, setInitial] = useState(undefined);

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('u') || '';
    setInitial(sanitize(raw));
  }, []);

  if (initial === undefined) return null;
  return <Theatre autoStart={initial || null} live big />;
}

// Only let http(s) URLs through to autoplay; anything else falls back to idle.
function sanitize(raw) {
  if (!raw) return '';
  try {
    const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}
