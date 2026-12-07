'use client';

// The interactive parts of the brand specimen: copy a colour, try your own
// words in the brand's type scale, and the section menu that follows the page.

import { useEffect, useState } from 'react';

export function CopyHex({ hex }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="spx-copy"
      onClick={async () => {
        try { await navigator.clipboard.writeText(hex); setDone(true); setTimeout(() => setDone(false), 1200); } catch { /* clipboard blocked */ }
      }}
      aria-label={`Copy ${hex}`}
    >
      {done ? 'Copied' : hex}
    </button>
  );
}

export function TypeTester({ stack, scale, brand }) {
  const [text, setText] = useState(`${brand} sets the pace`);
  return (
    <div className="spx-tester" data-reveal>
      <label className="spx-tester-input">
        <span>Try your own words</span>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={80} />
      </label>
      <ol className="spx-scale">
        {scale.map((t) => (
          <li key={`${t.px}-${t.weight}`}>
            <span className="spx-scale-meta">
              <b>{t.px}px</b>
              <small>{t.weight} · {t.lineHeight}{t.letterSpacing && t.letterSpacing !== 'normal' ? ` · ${t.letterSpacing}` : ''}</small>
              <small className="spx-scale-on">{t.usedOn}</small>
            </span>
            <span className="spx-scale-sample" style={{ fontFamily: stack, fontSize: Math.min(t.px, 72), fontWeight: t.weight, letterSpacing: t.letterSpacing !== 'normal' ? t.letterSpacing : undefined }}>
              {text || 'Aa'}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Sticks under the site header and marks the section in view.
export function SpecimenNav({ items }) {
  const [on, setOn] = useState(items[0]?.[0]);
  const [present, setPresent] = useState(null);
  useEffect(() => {
    const els = items.map(([id]) => document.getElementById(id)).filter(Boolean);
    setPresent(new Set(els.map((el) => el.id)));
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setOn(visible[0].target.id);
    }, { rootMargin: '-35% 0px -55% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav className="spx-nav" aria-label="On this page">
      <div className="wrap spx-nav-inner">
        {items.filter(([id]) => !present || present.has(id)).map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className={on === id ? 'is-on' : undefined}
            aria-current={on === id ? 'location' : undefined}
            onClick={(e) => {
              // Scroll without adding a history entry, so Back leaves the page.
              const el = document.getElementById(id);
              if (!el) return;
              e.preventDefault();
              const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
              history.replaceState(history.state, '', `#${id}`);
              setOn(id);
            }}
          >
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
