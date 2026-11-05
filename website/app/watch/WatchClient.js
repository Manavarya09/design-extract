'use client';

// The page is static, so the site to read (?u=) is picked up in the browser.
// It only prefills the field: a live read spends a free run, so it waits for
// the visitor's click.

import { useEffect, useState } from 'react';
import Theatre from '../components/theatre/Theatre';

function sanitize(raw) {
  if (!raw) return '';
  try {
    const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

export default function WatchClient() {
  const [initial, setInitial] = useState(undefined);
  useEffect(() => {
    setInitial(sanitize(new URLSearchParams(window.location.search).get('u') || ''));
  }, []);
  if (initial === undefined) return <Theatre live big />;
  return <Theatre key={initial || 'idle'} autoStart={initial || null} live big />;
}
