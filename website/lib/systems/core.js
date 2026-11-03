// Token systems (Pro): the pure parts. A saved system is a name, the tuned
// params and a copy of the snapshot it came from; the computed system is
// always rebuilt from those two with the same code the free CLI runs.

import { buildSystem, normalizeParams } from '../../../src/rebuild/system.js';
import { exportAll } from '../../../src/rebuild/export.js';

export const MAX_NAME = 80;
export const PARAM_KEYS = ['brand', 'hue', 'curve', 'chroma', 'neutralTint', 'contrast'];

/** Pro (any paid plan) may use the hosted editor. */
export function systemsAllowed(limits) {
  const plan = limits?.plan;
  return !!plan && plan !== 'free';
}

export function cleanName(v, fallback = 'Token system') {
  const s = String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, MAX_NAME);
  return s || fallback;
}

/** Only the six known settings, clamped. Anything else in the body is dropped. */
export function cleanParams(body) {
  const src = body && typeof body === 'object' ? body : {};
  const picked = {};
  for (const k of PARAM_KEYS) if (k in src) picked[k] = src[k];
  const p = normalizeParams(picked);
  return Object.fromEntries(PARAM_KEYS.map((k) => [k, p[k]]));
}

/** What the list shows without opening a system. */
export function summarize(system) {
  return {
    light: system.summary.light,
    dark: system.summary.dark,
    allPass: system.summary.allPass,
    brand: system.resolved.light.primary,
  };
}

export function computeSystem(snapshotData, params) {
  const system = buildSystem(snapshotData, params);
  return { system, summary: summarize(system) };
}

/** Files by path, for the export route. */
export function exportFiles(row) {
  const { system } = computeSystem(row.snapshot_data, row.params);
  return exportAll(system, { snapshotId: row.snapshot_id || null });
}

const CONTENT_TYPES = { json: 'application/json', css: 'text/css', md: 'text/markdown' };
export function contentTypeFor(path) {
  const ext = String(path).split('.').pop();
  return `${CONTENT_TYPES[ext] || 'text/plain'}; charset=utf-8`;
}

export const SYSTEM_COLUMNS = 'id, user_id, project_id, workspace_id, snapshot_id, name, params, snapshot_data, summary, created_at, updated_at';
export const LIST_COLUMNS = 'id, project_id, snapshot_id, name, params, summary, created_at, updated_at';
