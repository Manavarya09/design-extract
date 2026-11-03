// The two model calls of a kit run: generate every component, then repair the
// ones that missed. Both go through the assistant's Anthropic provider
// (streaming, usage accounting) with no tools: the facts are in the request,
// and they are the validated ones from spec.js.

import { AIError } from '../ai/provider.js';
import { KIT_MODEL, KIT_SYSTEM_PROMPT, allowedDoc } from './config.js';
import { PROPS } from './decl.js';
import { KINDS, sanitizeDef } from './defs.js';
import { specForModel } from './spec.js';

export class KitModelError extends Error {
  constructor(kind, message) {
    super(message || kind);
    this.kind = kind;
  }
}

// First balanced {...} in the text, parsed. Tolerates a code fence or a stray sentence.
export function extractJson(text) {
  const s = String(text ?? '');
  const start = s.indexOf('{');
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
    } else if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) {
      try { return JSON.parse(s.slice(start, i + 1)); } catch { return null; }
    }
  }
  return null;
}

// { defs: { kind: def }, dropped: { kind: [...] } } from a model reply.
export function parseComponents(text, { only = null, allowedVars = null } = {}) {
  const parsed = extractJson(text);
  const src = parsed && typeof parsed === 'object' && parsed.components && typeof parsed.components === 'object' ? parsed.components : null;
  if (!src) return null;
  const defs = {};
  const dropped = {};
  for (const kind of Object.keys(KINDS)) {
    if (only && !only.includes(kind)) continue;
    if (!Object.hasOwn(src, kind) || !src[kind] || typeof src[kind] !== 'object') continue;
    const r = sanitizeDef(kind, src[kind], { allowedVars });
    defs[kind] = r.def;
    if (r.dropped.length) dropped[kind] = r.dropped;
  }
  return Object.keys(defs).length ? { defs, dropped } : null;
}

async function ask({ ai, payload, signal }) {
  let out;
  try {
    out = await ai.chat({
      tier: KIT_MODEL.tier, maxTokens: KIT_MODEL.maxTokens, effort: KIT_MODEL.effort,
      system: KIT_SYSTEM_PROMPT, messages: [{ role: 'user', content: JSON.stringify(payload) }], signal,
    });
  } catch (err) {
    if (err instanceof AIError) throw new KitModelError(err.kind, `The model request failed (${err.kind}).`);
    throw err;
  }
  if (out.stopReason === 'refusal') throw new KitModelError('refusal', 'The model declined this request.');
  if (out.stopReason === 'max_tokens') throw new KitModelError('truncated', 'The model ran out of room before finishing.');
  return { text: out.text, usage: out.usage, costUsd: out.costUsd, model: out.model };
}

/** Round 0: one definition per component, from the spec and the baseline. */
export async function generateDefs({ ai, spec, baseline, signal }) {
  const payload = {
    task: 'generate',
    spec: specForModel(spec),
    allowed: allowedDoc(PROPS, KINDS),
    baseline,
    note: 'baseline is built from the measurements. Return improved definitions for all seven components.',
  };
  const r = await ask({ ai, payload, signal });
  const parsed = parseComponents(r.text, { allowedVars: new Set(spec.allowedVars) });
  if (!parsed) throw new KitModelError('bad_output', 'The model reply could not be read as component definitions.');
  return { ...parsed, usage: r.usage, costUsd: r.costUsd };
}

/** A repair round for the components that missed: `items` = { kind: { current, reports } }. */
export async function repairDefs({ ai, spec, items, round, signal }) {
  const payload = {
    task: 'repair',
    round,
    allowed: allowedDoc(PROPS, KINDS),
    allowedVars: spec.allowedVars,
    vars: spec.vars,
    components: items,
    note: 'Each report compares a render of the current definition with the real element. Change the definitions to close the gaps; return only the components listed.',
  };
  const r = await ask({ ai, payload, signal });
  const parsed = parseComponents(r.text, { only: Object.keys(items), allowedVars: new Set(spec.allowedVars) });
  if (!parsed) throw new KitModelError('bad_output', 'The model reply could not be read as component definitions.');
  return { ...parsed, usage: r.usage, costUsd: r.costUsd };
}
