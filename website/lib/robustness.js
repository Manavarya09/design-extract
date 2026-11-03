// The Pro robustness matrix on a project: what it costs, who may run it, how a
// request body is read and how a finished run is summarised for the history.
// Pure, so the API route and the project page agree. The engine lives in
// src/robustness; this file only knows the product rules.

import { CONDITION_IDS, conditionInfo } from '../../src/robustness/score.js';

// One matrix is nine renders (the baseline and eight conditions), so it is
// priced at 3 credits, claimed as one run and handed back if nothing was measured.
export const ROBUSTNESS_COST = 3;

// How many runs a project keeps, and for how long.
export const ROBUSTNESS_MAX_RUNS = 20;
export const ROBUSTNESS_TTL_DAYS = 90;

// The route gives the whole matrix this long before it stops waiting. The engine
// has its own, shorter cap (see ROBUSTNESS_LIMITS.totalMs) and skips what it
// cannot finish, so this is the backstop.
export const ROBUSTNESS_RUN_MS = 110_000;
export const ROBUSTNESS_ENGINE_MS = 85_000;

/** Pro (and legacy Pro) plans may run the matrix. Same rule as the deep options. */
export function robustnessAllowed(limits) {
  const plan = limits?.plan;
  return !!plan && plan !== 'free';
}

/**
 * { url?, conditions? } from a request body. Conditions are limited to the
 * known ids (anything else is dropped); an empty list means all of them.
 */
export function parseRobustnessBody(body) {
  const b = body && typeof body === 'object' ? body : {};
  const url = typeof b.url === 'string' && b.url.trim() ? b.url.trim().slice(0, 2048) : null;
  const asked = Array.isArray(b.conditions) ? b.conditions.filter((c) => typeof c === 'string') : [];
  const conditions = [...new Set(asked.filter((c) => CONDITION_IDS.includes(c)))];
  return { url, conditions };
}

/** "Run the matrix (3 credits)". */
export function robustnessLabel() {
  return `Run the matrix (${ROBUSTNESS_COST} credits)`;
}

const RUN_ID = /^\d{8}T\d{6}Z-[0-9a-f]{6}$/;
export function isRunId(v) { return typeof v === 'string' && RUN_ID.test(v); }

/**
 * What the history list keeps for one run: small enough to read many at once.
 * `result` is the engine's result; `id` the stored run id.
 */
export function summarizeRun(result, id) {
  const wcag = result?.wcag22;
  return {
    id,
    capturedAt: result?.capturedAt || null,
    url: result?.url || null,
    score: result?.score?.score ?? null,
    grade: result?.score?.grade ?? null,
    ran: result?.score?.ran ?? 0,
    skipped: result?.score?.skipped ?? 0,
    ms: result?.ms ?? null,
    conditions: (result?.conditions || []).map((c) => ({
      id: c.id, status: c.status, score: c.score ?? null, errors: c.counts?.errors ?? 0, warns: c.counts?.warns ?? 0,
    })),
    wcag22: wcag ? {
      targetSize: !!wcag.targetSize?.pass, focus: !!wcag.focus?.pass, contrast: !!wcag.contrast?.pass,
    } : null,
    colourOnly: result?.cvd?.findings?.length ?? 0,
  };
}

/** Which of the engine's condition ids this build knows (for the page's grid order). */
export function knownCondition(id) {
  return !!conditionInfo(id);
}
