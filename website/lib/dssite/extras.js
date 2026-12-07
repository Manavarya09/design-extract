// What the saved snapshot does not carry but the docs site can show: the brand
// voice and the icons found on the page. Read from the full extraction at save
// time (the Vault stores only the small canonical snapshot) and kept small.

import { sanitizeSvg } from './svg.js';

const MAX_ICONS = 24;
const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const list = (a, n, len) => (Array.isArray(a) ? a : [])
  .map((x) => clip(typeof x === 'string' ? x : x?.text || x?.pattern || '', len)).filter(Boolean).slice(0, n);

export function docsExtras(design) {
  const out = {};
  const v = design?.voice;
  if (v && typeof v === 'object') {
    const voice = {
      tone: clip(v.tone, 30),
      ctaVerbs: list(v.ctaVerbs, 12, 24),
      buttonPatterns: list(v.buttonPatterns, 12, 60),
      sampleHeadings: list(v.sampleHeadings, 8, 120),
    };
    if (voice.tone || voice.ctaVerbs.length || voice.sampleHeadings.length) out.voice = voice;
  }
  const icons = [];
  for (const i of design?.icons?.icons || []) {
    const svg = sanitizeSvg(i?.svg);
    if (svg) icons.push({ svg, style: clip(i.style, 12), size: clip(i.sizeClass, 4) });
    if (icons.length >= MAX_ICONS) break;
  }
  if (icons.length) {
    out.icons = icons;
    const lib = design?.iconSystem?.library;
    if (lib && lib !== 'unknown') out.iconLibrary = clip(lib, 40);
  }
  return out;
}
