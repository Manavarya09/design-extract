// Default models and the per-model price table (USD per million tokens), for
// cost tracking. Override or extend with AI_PRICES, a JSON object such as
// {"my-model":{"input":1,"output":4}}. A model that is in neither is priced at
// the most expensive default so a cost cap errs on the side of stopping early.

export const DEFAULT_MODELS = {
  atlas: { main: 'moonshotai/kimi-k3.1-pro', fast: 'zai-org/glm-5.3-flash' },
  openai: { main: 'gpt-6.1-sol', fast: 'gpt-6-luna' },
  anthropic: { main: 'claude-sonnet-5-5', fast: 'claude-haiku-5-5' },
};

export const PRICES = {
  'gpt-6-astra': { input: 10, output: 50 },
  'gpt-6.1-sol': { input: 2, output: 10 },
  'gpt-6-sol': { input: 2, output: 10 },
  'gpt-6.1-terra': { input: 1, output: 5 },
  'gpt-6-luna': { input: 0.1, output: 0.5 },
  'gpt-5.6-sol': { input: 4, output: 20 },
  'gpt-5.6-terra': { input: 2, output: 12 },
  'gpt-5.6-luna': { input: 0.2, output: 1.2 },
  'gpt-5.5': { input: 5, output: 30 },
  'gpt-5.4': { input: 2.5, output: 15 },
  'gpt-5.4-mini': { input: 0.75, output: 4.5 },
  'gpt-5.4-nano': { input: 0.2, output: 1.25 },
  'gpt-5-mini': { input: 0.25, output: 2 },
  'gpt-5-nano': { input: 0.05, output: 0.4 },
  // Atlas Cloud, USD per million tokens, from https://www.atlascloud.ai/pricing
  // and the model pages under https://www.atlascloud.ai/models (checked 2026-11-04).
  'moonshotai/kimi-k3.1-pro': { input: 2, output: 10 },
  'moonshotai/kimi-k3.1-pro-highspeed': { input: 4, output: 20 },
  'zai-org/glm-5.3-flash': { input: 0.15, output: 0.5 },
  'minimaxai/minimax-m3.1-flash': { input: 0.15, output: 0.6 },
  'deepseek-ai/deepseek-v4.1-flash': { input: 0.3, output: 1.2 },
  'deepseek-ai/deepseek-v4.1-flash-1017': { input: 0.3, output: 1.2 },
  'google/gemini-4-argon': { input: 1.6, output: 8 },
  'google/gemini-4-argon-developer': { input: 1.2, output: 6 },
  'tencent/hy4-preview': { input: 0.834, output: 2.501 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
};

const UNKNOWN = { input: 10, output: 50 };

function overrides(env) {
  try {
    const o = env?.AI_PRICES ? JSON.parse(env.AI_PRICES) : null;
    return o && typeof o === 'object' ? o : {};
  } catch {
    return {};
  }
}

const num = (v) => (v !== null && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null);

// { input, output, known }
export function priceFor(model, env = {}) {
  const o = overrides(env)[model];
  const input = num(o?.input);
  const output = num(o?.output);
  if (input !== null && output !== null) return { input, output, known: true };
  const p = Object.hasOwn(PRICES, model) ? PRICES[model] : null;
  return p ? { ...p, known: true } : { ...UNKNOWN, known: false };
}

export function costUsd(model, usage, env = {}) {
  if (!usage) return 0;
  const p = priceFor(model, env);
  const usd = ((usage.input_tokens || 0) * p.input + (usage.output_tokens || 0) * p.output) / 1e6;
  return Math.round(usd * 1e6) / 1e6;
}
