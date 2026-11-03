// POST /api/guard/rules/suggest { workspace? }
// AI-drafted logo notes and banned values for the rules editor. Suggestions
// only: nothing is saved. Paid plans, 10 an hour per workspace, cost-capped
// per call. No credits are spent, so there is nothing to refund on failure.

import { guardContext, jsonBody } from '../../../../../lib/guard/http.js';
import { fail, ok } from '../../../../../lib/guard/service.js';
import { sanitizeRules } from '../../../../../lib/guard/rules.js';
import { suggestRules } from '../../../../../lib/guard/ai.js';
import { createAI, resolveProvider, aiEnv, AIError } from '../../../../../lib/ai/provider.js';
import { checkRate } from '../../../../../lib/rate-limit.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MESSAGES = {
  rate: 'The AI provider is busy. Try again in a minute.',
  overloaded: 'The AI provider is busy. Try again in a minute.',
  quota: 'AI suggestions are unavailable right now.',
  auth: 'AI suggestions are unavailable right now.',
};

export async function POST(request) {
  const body = (await jsonBody(request)) || {};
  const ctx = await guardContext(request, { workspace: body.workspace ?? null, action: 'manage' });
  if (ctx instanceof Response) return ctx;
  if (ctx.plan === 'free') return fail(402, 'pro_only', 'AI rule suggestions are part of Pro.');
  const env = aiEnv();
  const sel = resolveProvider(env);
  if (!sel) return fail(503, 'ai_unavailable', 'AI is not set up on this server.');
  const rate = checkRate(`guard-suggest:${ctx.workspaceId}`, { limit: 10, windowMs: 3600_000 });
  if (!rate.allowed) return fail(429, 'rate_limited', 'Up to 10 suggestions an hour. Try again later.');

  const brand = await ctx.store.brandFor(ctx.workspaceId);
  if (!brand?.rules) return fail(409, 'no_brand', 'Choose the brand first.');
  try {
    const ai = createAI({ ...sel, env });
    const out = await suggestRules({ ai, rules: sanitizeRules(brand.rules) });
    return ok({ notes: out.notes, banned: out.banned });
  } catch (err) {
    if (err instanceof AIError) return fail(502, `ai_${err.kind}`, MESSAGES[err.kind] || 'Could not draft suggestions. Try again.');
    console.error('[guard] suggest failed', err?.message);
    return fail(500, 'guard_error', 'Could not draft suggestions. Try again.');
  }
}
