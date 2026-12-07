'use client';

// "Copy prompt": the item as a brief for an AI coding agent. One press copies
// the whole brief; the disclosure under it shows what is being copied.

import { useRef, useState } from 'react';
import useAccount from '../components/account/useAccount';
import { openPaywall } from '../../lib/api.js';

export default function CopyPrompt({ prompt, name, textHref = null }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const words = prompt.trim().split(/\s+/).length;
  // Copying needs an account wherever the site can sign people in.
  const { enabled, loading, user } = useAccount();
  const locked = enabled && !user;

  async function copy() {
    if (loading) return;
    if (locked) { openPaywall('prompt'); return; }
    let ok = false;
    try {
      await navigator.clipboard.writeText(prompt);
      ok = true;
    } catch {
      // Where the clipboard is not allowed: select it in a hidden field and copy that.
      const ta = document.createElement('textarea');
      ta.value = prompt;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      document.body.removeChild(ta);
    }
    if (!ok) return;
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="lb-prompt">
      <button type="button" className="lb-prompt-btn" onClick={copy}>
        <svg viewBox="0 0 16 16" aria-hidden="true" width="16" height="16">
          {copied
            ? <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            : <path d="M5.5 5.5V3.2c0-.4.3-.7.7-.7h6.6c.4 0 .7.3.7.7v6.6c0 .4-.3.7-.7.7h-2.3M3.2 5.5h6.6c.4 0 .7.3.7.7v6.6c0 .4-.3.7-.7.7H3.2c-.4 0-.7-.3-.7-.7V6.2c0-.4.3-.7.7-.7z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />}
        </svg>
        <span aria-live="polite">{copied ? 'Copied' : locked ? 'Sign in to copy the prompt' : 'Copy prompt'}</span>
      </button>
      <p className="lb-prompt-note">A full brief for building {name} with any AI coding agent: what it is, its props, its rules and how to tell it is done. {words.toLocaleString('en')} words.{locked ? ' Free with an account.' : ''}</p>
      {locked || loading ? null : <details className="lb-prompt-read">
        <summary>Read the prompt</summary>
        <pre tabIndex={0} aria-label={`The prompt for ${name}`}>{prompt}</pre>
        {textHref ? <p><a href={textHref}>Open it as plain text</a></p> : null}
      </details>}
    </div>
  );
}
