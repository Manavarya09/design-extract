'use client';

// Reveals [data-reveal] blocks as they scroll into view and counts up any
// [data-count] number inside them. Only active when the head script set
// html.js-anim (JS on, motion allowed); otherwise everything is already
// visible in its final state and this does nothing.

import { useEffect } from 'react';

const DURATION = 900;
const easeOut = (t) => 1 - (1 - t) ** 3;

function countUp(el) {
  const to = Number(el.dataset.count);
  if (!Number.isFinite(to)) return;
  let start = null;
  const step = (now) => {
    if (start === null) start = now;
    const p = Math.min(1, (now - start) / DURATION);
    el.textContent = String(Math.round(to * easeOut(p)));
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = '0';
  requestAnimationFrame(step);
}

export default function RevealObserver() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('js-anim')) return undefined;
    root.classList.add('reveal-ready');
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        io.unobserve(el);
        el.querySelectorAll('[data-count]').forEach(countUp);
        el.classList.add('is-in');
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
