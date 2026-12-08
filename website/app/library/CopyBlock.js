'use client';

// A block of code with a copy button: the usage on an item's page.

import { useState } from 'react';

export default function CopyBlock({ code, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* clipboard unavailable */ }
  };
  return (
    <div className="lb-copyblock">
      <button type="button" className="lb-copy" onClick={copy}><span aria-live="polite">{copied ? 'Copied' : label}</span></button>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}
