// Deep captures: Responsive Extraction and Interaction Capture.
//
// Both are opt-in. `extractDesignLanguage` calls runDeepCapture only when
// `deepResponsive` or `deepInteractions` is set (the hosted deep options and the
// CLI's --responsive-deep / --interaction-capture flags). With neither set,
// nothing in this directory is imported by the free CLI's default path.

import { captureResponsiveDeep } from './responsive-capture.js';
import { captureInteractionsDeep } from './interaction-capture.js';
import { captureEdgeStates } from './edge-states.js';
import { captureProvenance } from './provenance.js';

export { captureResponsiveDeep, captureInteractionsDeep, captureEdgeStates, captureProvenance };
export { tokensFromDesign } from './provenance.js';
export { captureScrollMotion } from './scroll-motion.js';
export { computeResponsiveDeltas } from './responsive-delta.js';
export { isSafeTrigger, planTriggers } from './safe-triggers.js';
export { animationToCode, toCss, toFramerMotion } from './keyframes-to-code.js';

/**
 * Run the requested deep captures one after the other (never two browsers at
 * once). Each part is independent: one failing leaves the others intact.
 * Returns { responsive?, interactions?, edge?, provenance?, errors }.
 * `edge` and `provenance` are hosted Pro parts: the CLI has no flag for them.
 */
export async function runDeepCapture(url, options = {}) {
  const { responsive = false, interactions = false, edge = false, provenance = false, tokens, ...rest } = options;
  const out = { errors: [] };
  if (responsive) {
    try { out.responsive = await captureResponsiveDeep(url, rest); } catch (err) {
      out.errors.push({ part: 'responsive', error: String(err?.message || err).slice(0, 300) });
    }
  }
  if (interactions) {
    try { out.interactions = await captureInteractionsDeep(url, rest); } catch (err) {
      out.errors.push({ part: 'interactions', error: String(err?.message || err).slice(0, 300) });
    }
  }
  if (edge) {
    try { out.edge = await captureEdgeStates(url, rest); } catch (err) {
      out.errors.push({ part: 'edge', error: String(err?.message || err).slice(0, 300) });
    }
  }
  if (provenance) {
    try { out.provenance = await captureProvenance(url, { ...rest, tokens }); } catch (err) {
      out.errors.push({ part: 'provenance', error: String(err?.message || err).slice(0, 300) });
    }
  }
  return out;
}

/** Text files for a deep result, for the CLI: [{ name, content, label }]. */
export function deepArtifacts(deep, prefix = 'design') {
  const files = [];
  const r = deep?.responsive;
  if (r) {
    files.push({ name: `${prefix}-responsive.tokens.json`, content: JSON.stringify(r.tokens.dtcg, null, 2), label: 'Responsive tokens (DTCG with modes)' });
    files.push({ name: `${prefix}-responsive.tailwind.config.js`, content: r.tokens.tailwind.config, label: 'Tailwind responsive config' });
    files.push({ name: `${prefix}-responsive.tailwind.css`, content: r.tokens.tailwind.css, label: 'Tailwind v4 responsive theme' });
    files.push({ name: `${prefix}-responsive-deep.json`, content: JSON.stringify({ summary: r.summary, deltas: r.deltas, boundaries: r.boundaries, measures: r.measures, screenshots: r.screenshots }, null, 2), label: 'Responsive deltas and measurements' });
  }
  const i = deep?.interactions;
  if (i) {
    files.push({ name: `${prefix}-interactions.json`, content: JSON.stringify({ opened: i.opened, skipped: i.skipped, states: i.states, usage: i.usage }, null, 2), label: 'Interaction capture' });
    const anims = i.scroll?.animations || [];
    if (anims.length) {
      files.push({ name: `${prefix}-scroll-motion.css`, content: anims.map((a) => `/* ${a.selector} (${a.trigger}) */\n${a.code.css}`).join('\n\n') + '\n', label: 'Scroll animations as CSS @keyframes' });
      files.push({ name: `${prefix}-scroll-motion.framer.jsx`, content: anims.map((a) => `{/* ${a.selector} (${a.trigger}) */}\n${a.code.framer}`).join('\n\n') + '\n', label: 'Scroll animations as Framer Motion' });
    }
  }
  return files;
}

/**
 * The JSON kept with a snapshot: everything the project page shows, without
 * the raw per-element measurements' bulk beyond what the UI needs.
 */
export function buildDeepManifest(deep) {
  const out = { version: 1, capturedAt: new Date().toISOString() };
  const r = deep?.responsive;
  if (r) {
    out.responsive = {
      devices: r.devices, summary: r.summary, deltas: r.deltas, boundaries: r.boundaries,
      screenshots: r.screenshots, measures: r.measures, tokens: r.tokens, errors: r.errors, ms: r.ms,
    };
  }
  const i = deep?.interactions;
  if (i) {
    out.interactions = {
      opened: i.opened, skipped: i.skipped, states: i.states, usage: i.usage, caps: i.caps, errors: i.errors,
      scroll: i.scroll ? { video: i.scroll.video || null, videoSkipped: i.scroll.videoSkipped || null, animations: i.scroll.animations, steps: i.scroll.steps } : null,
    };
  }
  if (deep?.edge) {
    const { version, ...edge } = deep.edge;
    out.edgeStates = { version, ...edge };
  }
  if (deep?.provenance) out.provenance = deep.provenance;
  if (deep?.errors?.length) out.errors = deep.errors;
  return out;
}
