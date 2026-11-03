'use client';

// Small hooks for the deep panels: protected files fetched with the Supabase
// token, and a copy button's state.

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../../../lib/api.js';

/** { src, state } for a protected file: 'loading' | 'ready' | 'expired' | 'failed'. */
export function useBlobUrl(path, enabled = true) {
  const [src, setSrc] = useState(null);
  const [state, setState] = useState(enabled ? 'loading' : 'idle');
  useEffect(() => {
    let url;
    let cancelled = false;
    setSrc(null);
    if (!path || !enabled) { setState('idle'); return undefined; }
    setState('loading');
    apiFetch(path).then(async (res) => {
      if (cancelled) return;
      if (!res.ok) { setState(res.status === 410 ? 'expired' : 'failed'); return; }
      url = URL.createObjectURL(await res.blob());
      if (cancelled) { URL.revokeObjectURL(url); return; }
      setSrc(url);
      setState('ready');
    }).catch(() => { if (!cancelled) setState('failed'); });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [path, enabled]);
  return { src, state };
}

/** copy(text) puts text on the clipboard; `copied` is true for a moment after. */
export function useCopy() {
  const [copied, setCopied] = useState(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = useCallback(async (text, key = 'x') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
    } catch {
      setCopied(`${key}:failed`);
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1800);
  }, []);
  return { copied, copy };
}

export function CopyButton({ text, id = 'x', label = 'Copy code', className = 'vt-btn vt-btn-quiet vt-btn-sm' }) {
  const { copied, copy } = useCopy();
  const failed = copied === `${id}:failed`;
  return (
    <button type="button" className={className} onClick={() => copy(text, id)} aria-live="polite">
      {copied === id ? 'Copied' : failed ? 'Copy failed' : label}
    </button>
  );
}
