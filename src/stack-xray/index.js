// Stack X-ray: deep stack detection with versions, confidence and evidence.
//
//   detectStack(signals)        the engine (pure)
//   extractStackXray(rawLight)  what the design pipeline calls
//   basicList(result)           the free CLI's names-only view
//   stackSnapshotFields(result) fields for a Vault snapshot
//   diffStack(a, b)             the monitor's "stack changed" signal
//
// Signatures live in signatures.json (versioned). See engine.js.

export {
  detectStack, basicList, nameOf, getSignatures, normalizeSignals, signalsFromHtml, scanScript, scanStylesheet,
  combine, SCHEMA, MIN_CONFIDENCE,
} from './engine.js';
export { stackSnapshotFields, diffStack, versionMove, stackLine, SNAPSHOT_MIN_CONFIDENCE } from './snapshot.js';
export { planProbes, applyProbe } from './probes.js';
export { attachStackCapture, collectStackSignals } from './collect.js';

import { detectStack } from './engine.js';

/**
 * From the crawler's light-pass data. Uses the full signals when the crawler
 * collected them, else the older, smaller `stack` block (scripts, metas,
 * classes and globals), so a design read before X-ray still gets a list.
 */
export function extractStackXray(light = {}) {
  if (light.stackXray) return detectStack(light.stackXray);
  const old = light.stack || {};
  return detectStack({
    url: light.url,
    scripts: old.scripts,
    metas: old.metas,
    classes: old.classNameSample,
    globals: Object.fromEntries((old.windowGlobals || []).map((g) => [g, true])),
  });
}
