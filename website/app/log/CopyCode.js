'use client';

import { useState } from 'react';

export default function CopyCode({ text, label }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      /* clipboard blocked: the text is selectable */
    }
  };
  return (
    <div className="cl-code">
      <pre aria-label={label}>{text}</pre>
      <button type="button" onClick={copy}>{done ? 'Copied' : 'Copy'}</button>
    </div>
  );
}
