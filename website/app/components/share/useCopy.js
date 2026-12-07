'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// copy(text) puts text on the clipboard; `copied` is true for 1.8 s afterwards.
// Falls back to a hidden textarea where the async clipboard is unavailable.
export default function useCopy() {
  const [copied, setCopied] = useState(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(async (text, key = true) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch { /* leave ok false */ }
    }
    if (ok) {
      setCopied(key);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 1800);
    }
    return ok;
  }, []);

  return [copied, copy];
}
