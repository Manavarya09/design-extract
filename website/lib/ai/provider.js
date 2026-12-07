// The one AI provider module for designlang Cloud. Every AI feature (the
// assistant, the guidelines writer, Verified Clone kits, and whatever is built
// next) talks to this interface and never to a vendor API directly.
//
//   const sel = resolveProvider(deps.env, { byoKey });      // { name, apiKey, byo } | null
//   const ai  = createAI({ ...sel, env: deps.env, fetch: deps.fetch });
//
//   ai.chat({ tier, system, messages, tools?, toolbox?, maxTokens, effort?, signal?, emit?, maxCostUsd? })
//       -> { text, usage, costUsd, model, stopReason, rounds }
//   ai.conversation(opts) -> { model, run({ emit }) }   // opens the first request now, so a
//                                                       // failure can be answered (and refunded) before streaming starts
//   ai.structured({ ...opts, schema, schemaName? })
//       -> { data, text, usage, costUsd, model }        // JSON-schema output, parsed
//   ai.modelFor(tier) / ai.costUsd(model, usage)
//
// tier: 'main' (capable) or 'fast' (cheap). Failures throw AIError (./errors.js)
// with kind: auth | quota | rate | overloaded | bad_request | aborted | error,
// plus refusal | truncated | bad_output from structured().
// Tools are { name, description, input_schema } and a toolbox is
// { run(name, input) -> { content: string, isError? } }. Tool results are
// passed back to the model as data. stopReason: end | refusal | max_tokens |
// tool_rounds | cost_cap.

import { AIError } from './errors.js';
import { DEFAULT_MODELS, costUsd as priceUsd, priceFor } from './pricing.js';
import { createOpenAIBackend } from './openai.js';
import { createAnthropicBackend } from './anthropic.js';
import { createChatCompletionsBackend } from './chat-completions.js';
import { firstSchemaError } from './validate.js';

export { AIError } from './errors.js';
export { DEFAULT_MODELS, PRICES, priceFor } from './pricing.js';

export const MAX_TOOL_ROUNDS = 6;

const ENV_KEYS = [
  'AI_PROVIDER', 'ATLAS_API_KEY', 'ATLAS_BASE_URL', 'ATLAS_MODEL', 'ATLAS_MODEL_FAST', 'ATLAS_STRUCTURED', 'OPENAI_API_KEY', 'OPENAI_MODEL', 'OPENAI_MODEL_FAST', 'OPENAI_REASONING',
  'ANTHROPIC_API_KEY', 'ANTHROPIC_MODEL', 'ANTHROPIC_MODEL_FAST', 'AI_PRICES', 'ASSISTANT_KEY_SECRET',
];

/** The AI-related slice of process.env, for a deps object. */
export function aiEnv(src = process.env) {
  return Object.fromEntries(ENV_KEYS.map((k) => [k, src[k] || '']));
}

/** Which vendor a bring-your-own key belongs to, or null. */
export function keyProvider(key) {
  const k = String(key || '').trim();
  if (/^sk-ant-[A-Za-z0-9_-]{20,220}$/.test(k)) return 'anthropic';
  if (/^sk-[A-Za-z0-9_-]{20,250}$/.test(k)) return 'openai';
  return null;
}

// Atlas keys have no documented prefix, so they cannot be told from OpenAI
// keys: keyProvider() never returns 'atlas'. Atlas is a server-key vendor.
export const ATLAS_BASE_URL = 'https://api.atlascloud.ai/v1';
const VENDORS = ['atlas', 'openai', 'anthropic'];
const keyOf = (env, name) => (name === 'atlas' ? env.ATLAS_API_KEY : name === 'openai' ? env.OPENAI_API_KEY : env.ANTHROPIC_API_KEY) || '';

/**
 * The server's provider: AI_PROVIDER if set (and its key present), else Atlas
 * when ATLAS_API_KEY is set, else OpenAI, else Anthropic.
 * With `byoKey` the key's own vendor is used. null when nothing is configured.
 */
export function resolveProvider(env = {}, { byoKey } = {}) {
  if (byoKey) {
    const name = keyProvider(byoKey);
    return name ? { name, apiKey: byoKey.trim(), byo: true } : null;
  }
  const want = String(env.AI_PROVIDER || '').toLowerCase();
  const order = VENDORS.includes(want) ? [want] : VENDORS;
  for (const name of order) if (keyOf(env, name)) return { name, apiKey: keyOf(env, name), byo: false };
  return null;
}

/** True when the server has any provider key (before any user key). */
export const aiConfigured = (env) => !!resolveProvider(env);

/** The model id for a provider and tier, honouring the env overrides. */
export function modelFor(env = {}, name = 'openai', tier = 'main') {
  const fast = tier === 'fast';
  const prefix = name === 'atlas' ? 'ATLAS' : name === 'openai' ? 'OPENAI' : 'ANTHROPIC';
  const override = env[`${prefix}_MODEL${fast ? '_FAST' : ''}`];
  return String(override || '').trim() || DEFAULT_MODELS[name][fast ? 'fast' : 'main'];
}

/**
 * @param {{ name?: 'atlas'|'openai'|'anthropic', apiKey?: string, env?: object, fetch?: Function, openaiClient?: object }} cfg
 */
export function createAI({ name, apiKey, env = {}, fetch: fetchImpl, openaiClient } = {}) {
  // An explicit key without a known vendor must not fall back to the server's key.
  if (apiKey && !VENDORS.includes(name)) throw new AIError('auth', 'Unknown key vendor.');
  const sel = name ? { name, apiKey } : resolveProvider(env);
  if (!sel || (!sel.apiKey && !openaiClient)) throw new AIError('auth', 'No AI provider is configured.');
  const backend = sel.name === 'anthropic'
    ? createAnthropicBackend({ apiKey: sel.apiKey, fetch: fetchImpl })
    : sel.name === 'atlas'
      ? createChatCompletionsBackend({
        name: 'atlas', apiKey: sel.apiKey, fetch: fetchImpl,
        baseUrl: atlasBaseUrl(env), structured: String(env.ATLAS_STRUCTURED || '').toLowerCase() || 'json_object',
        // Atlas's reasoning models think out of the same max_tokens budget.
        thinkTokens: env.ATLAS_THINK_TOKENS === undefined ? 1024 : Number(env.ATLAS_THINK_TOKENS),
      })
      : createOpenAIBackend({ apiKey: sel.apiKey, client: openaiClient, fetch: fetchImpl, env });

  const model = (tier) => modelFor(env, sel.name, tier);
  const cost = (m, usage) => priceUsd(m, usage, env);

  async function conversation(opts) {
    const {
      tier = 'main', system = '', messages = [], tools = [], toolbox = null, maxTokens = 2048, effort = 'low',
      signal, maxRounds = MAX_TOOL_ROUNDS, maxCostUsd = null, schema = null, schemaName, strict, cacheSystem,
    } = opts;
    const id = opts.model || model(tier);
    const input = backend.initInput(messages);
    const request = () => ({ model: id, system, input, tools, maxTokens, effort, tier, signal, schema, schemaName, strict, cacheSystem });
    let current = await backend.open(request());

    return {
      model: id,
      provider: sel.name,
      async run({ emit = () => {} } = {}) {
        const usage = { input_tokens: 0, output_tokens: 0 };
        let text = '';
        let stopReason = 'end';
        let rounds = 0;
        for (let round = 0; round < maxRounds; round++) {
          if (!current) current = await backend.open(request());
          const turn = await backend.readTurn(current, (t) => { text += t; emit({ type: 'text', text: t }); });
          current = null;
          rounds++;
          usage.input_tokens += turn.usage.input_tokens;
          usage.output_tokens += turn.usage.output_tokens;
          stopReason = turn.stopReason;
          if (stopReason !== 'tool_use' || !turn.toolCalls.length) break;
          if (maxCostUsd != null && cost(id, usage) >= maxCostUsd) { stopReason = 'cost_cap'; break; }
          const results = [];
          for (const c of turn.toolCalls) {
            emit({ type: 'tool', name: String(c.name).slice(0, 40) });
            const r = c.invalid ? { content: JSON.stringify({ error: 'The tool input was not valid JSON.' }), isError: true }
              : toolbox ? await toolbox.run(c.name, c.input)
                : { content: JSON.stringify({ error: 'No tools in this request.' }), isError: true };
            results.push({ id: c.id, content: r.content, isError: !!r.isError });
          }
          backend.addToolRound(input, turn, results);
          if (round === maxRounds - 1) stopReason = 'tool_rounds';
        }
        if (stopReason === 'refusal') emit({ type: 'notice', text: 'The model declined to answer that. Try rephrasing the question.' });
        else if (stopReason === 'max_tokens') emit({ type: 'notice', text: 'The answer was cut off. Ask me to continue.' });
        else if (stopReason === 'tool_rounds') emit({ type: 'notice', text: 'That took too many lookups. Try a narrower question.' });
        else if (stopReason === 'cost_cap') emit({ type: 'notice', text: 'That question needed more lookups than allowed. Try a narrower one.' });
        return { text, usage, costUsd: cost(id, usage), model: id, stopReason, rounds };
      },
    };
  }

  const chat = async (opts) => (await conversation(opts)).run(opts);

  async function structured(opts) {
    if (!opts?.schema) throw new AIError('bad_request', 'structured() needs a schema.');
    const attempt = async (o) => {
      const out = await chat({ ...o, tools: [], toolbox: null });
      if (out.stopReason === 'refusal') throw new AIError('refusal', 'The model declined this request.');
      if (out.stopReason === 'max_tokens') throw new AIError('truncated', 'The model ran out of room before finishing.');
      const data = parseJson(out.text);
      // A host that cannot enforce the schema (backend.validates) gets it checked here.
      const problem = data === undefined ? 'it was not valid JSON'
        : backend.validates && backend.structuredMode !== 'json_schema' ? firstSchemaError(opts.schema, data) : null;
      return { out, data, problem };
    };
    let { out, data, problem } = await attempt(opts);
    if (problem && backend.validates) {
      // One repair retry: show the model its reply and what was wrong with it.
      const first = out;
      ({ out, data, problem } = await attempt({
        ...opts,
        messages: [
          ...(opts.messages || []),
          { role: 'assistant', content: String(first.text || '{}').slice(0, 6000) },
          { role: 'user', content: `That reply was rejected: ${problem}. Reply again with only one JSON object that matches the schema.` },
        ],
      }));
      out = { ...out, usage: { input_tokens: first.usage.input_tokens + out.usage.input_tokens, output_tokens: first.usage.output_tokens + out.usage.output_tokens }, costUsd: first.costUsd + out.costUsd };
    }
    if (problem) throw new AIError('bad_output', data === undefined ? 'The model reply was not valid JSON.' : 'The model reply did not match the schema.');
    return { data, text: out.text, usage: out.usage, costUsd: out.costUsd, model: out.model };
  }

  return { name: sel.name, modelFor: model, costUsd: cost, priceFor: (m) => priceFor(m, env), conversation, chat, structured };
}

function atlasBaseUrl(env) {
  const u = String(env.ATLAS_BASE_URL || '').trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(u) ? u : ATLAS_BASE_URL;
}

// JSON.parse that tolerates a code fence or a stray sentence; undefined on failure.
export function parseJson(text) {
  const s = String(text ?? '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(s); } catch { /* try the outermost braces */ }
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(s.slice(a, b + 1)); } catch { /* fall through */ } }
  return undefined;
}
