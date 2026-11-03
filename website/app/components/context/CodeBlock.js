'use client';

import { useState } from 'react';

// A navy code block with a purple copy button.
export default function CodeBlock({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch { /* clipboard blocked: the text is selectable */ }
  };
  return (
    <div className="ctx-code-wrap">
      <pre className="ctx-code" tabIndex={0}>{text}</pre>
      <button type="button" className="ctx-copy" onClick={copy} aria-label={`${label} to clipboard`}>
        <span aria-live="polite">{copied ? 'Copied' : label}</span>
      </button>
    </div>
  );
}
