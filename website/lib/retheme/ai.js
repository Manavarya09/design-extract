// The one seam between re-theme and the AI provider (lib/ai/provider.js).
//
//   const chat = rethemeChat(ai)        // ai = createAI(resolveProvider(env)), or a fake in tests
//   await chat({ tier, system, messages, schema, maxTokens, signal })
//     -> { json, text, usage, costUsd, model }
//
// Everything in lib/retheme that talks to a model goes through this file, so
// the provider can change without touching the planner. Failures are the
// provider's AIError (kind: auth | quota | rate | refusal | truncated |
// bad_output ...); callers treat any of them as "no model help" and fall back
// to the deterministic path, or refund when the model was required.

export const MAX_COST_USD = 0.25;   // a whole re-theme's model budget

export function rethemeChat(ai) {
  if (!ai) return null;
  let spent = 0;
  const chat = async ({ tier = 'fast', system, messages, schema, schemaName = 'retheme', maxTokens = 1500, signal } = {}) => {
    if (spent >= MAX_COST_USD) {
      const err = new Error('The model budget for this run is spent.');
      err.kind = 'cost_cap';
      throw err;
    }
    const out = schema
      ? await ai.structured({ tier, system, messages, schema, schemaName, maxTokens, signal, strict: true })
      : await ai.chat({ tier, system, messages, maxTokens, signal });
    spent += out.costUsd || 0;
    return { json: schema ? out.data : undefined, text: out.text, usage: out.usage, costUsd: out.costUsd || 0, model: out.model };
  };
  chat.spent = () => Math.round(spent * 10000) / 10000;
  return chat;
}
