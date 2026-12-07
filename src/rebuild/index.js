// designlang rebuild: infer a clean 3-tier token system from an extraction,
// generate dark mode, check contrast, export. Free, deterministic, no AI.
//
//   import { rebuildFromDesign, rebuildFromSnapshot } from 'designlang/rebuild'

import { toSnapshot } from '../snapshot/index.js';
import { buildSystem, normalizeParams, DEFAULT_PARAMS } from './system.js';
import { exportAll } from './export.js';

export { buildSystem, normalizeParams, DEFAULT_PARAMS, resolveComponentRef } from './system.js';
export { buildRamp, STEPS } from './ramp.js';
export { contrast, hexToOklch, oklchToHex } from './color.js';
export { diffSystemAgainstSnapshot } from './diff.js';
export {
  exportAll, toDtcg, toDtcgModes, toCss, toTailwindV4, toFigmaVariables, toFigmaDto, toExplainer, toContrastMarkdown,
} from './export.js';

export function rebuildFromSnapshot(snapshot, params) {
  return buildSystem(snapshot, params);
}

export function rebuildFromDesign(design, params) {
  return buildSystem(toSnapshot(design, { url: design?.meta?.url }), params);
}

// A snapshot (schema v1) or a full extraction, as read from a JSON file.
export function isSnapshot(obj) {
  return !!obj && obj.v === 1 && Array.isArray(obj.colors) && !!obj.roles;
}

export function rebuildFromJson(obj, params) {
  return isSnapshot(obj) ? rebuildFromSnapshot(obj, params) : rebuildFromDesign(obj, params);
}
