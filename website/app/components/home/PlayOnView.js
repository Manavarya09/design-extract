'use client';

// Starts each [data-play] mock's one-time sequence when it comes into view,
// by adding .is-playing. The layout's head script sets html.play-ready (with
// js-anim) when JS runs and motion is allowed, and plays everything after 6s
// if this never mounts; otherwise every mock is drawn in its final state.

import { useEffect } from 'react';

export default function PlayOnView() {
  useEffect(() => {
    const root = document.documentElement;
    const els = [...document.querySelectorAll('[data-play]')];
    if (!root.classList.contains('play-ready')) return undefined;
    root.dataset.play = '1';
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-playing');
        io.unobserve(e.target);
      }
    }, { threshold: 0.35 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
