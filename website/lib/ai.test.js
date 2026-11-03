import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAI, resolveProvider, modelFor, keyProvider, aiEnv, aiConfigured, priceFor, AIError, parseJson,
} from './ai/provider.js';
import { costUsd } from './ai/pricing.js';
import { handleChat, handleKeyStatus } from './assistant/service.js';
import { encryptKey } from './assistant/crypto.js';
import { createLimiter } from './context/limiter.js';
import { createSseParser } from './assistant/sse.js';

// ── a fake OpenAI client (Responses API, streaming) ─────────

const usageOf = (i = 100, o = 20) => ({ input_tokens: i, output_tokens: o });
const completed = (output = [], usage = usageOf()) => ({ type: 'response.completed', response: { output, usage } });

function textTurn(text, usage) {
  const events = [{ type: 'response.output_item.added', item: { type: 'message' } }];
  for (const part of text.match(/.{1,8}/gs) || []) events.push({ type: 'response.output_text.delta', delta: part });
  const item = { type: 'message', id: 'msg_1', role: 'assistant', content: [{ type: 'output_text', text }] };
  events.push({ type: 'response.output_item.done', item }, completed([item], usage));
  return { events };
}
function callTurn(calls, usage) {
  const events = [];
  const items = [{ type: 'reasoning', id: 'rs_1', encrypted_content: 'enc' }];
  events.push({ type: 'response.output_item.done', item: items[0] });
  for (const [call_id, name, args] of calls) {
    const item = { type: 'function_call', id: `fc_${call_id}`, call_id, name, arguments: typeof args === 'string' ? args : JSON.stringify(args) };
    events.push({ type: 'response.output_item.done', item });
    items.push(item);
  }
  events.push(completed(items, usage));
  return { events };
}
const refusalTurn = () => {
  const item = { type: 'message', role: 'assistant', content: [{ type: 'refusal', refusal: 'I cannot help with that.' }] };
  return { events: [{ type: 'response.refusal.delta', delta: 'I cannot help' }, { type: 'response.output_item.done', item }, completed([item])] };
};
const incompleteTurn = (reason, text = 'part') => ({
  events: [{ type: 'response.output_text.delta', delta: text }, { type: 'response.incomplete', response: { incomplete_details: { reason }, usage: usageOf() } }],
});
const failTurn = (status, code, message = 'nope') => ({ error: Object.assign(new Error(message), { status, code }) });

function fakeOpenAI(turns) {
  const requests = [];
  const calls = [];
  const client = {
    requests,
    calls,
    responses: {
      async create(body, opts) {
        requests.push(JSON.parse(JSON.stringify(body)));
        calls.push(opts);
        const t = turns[requests.length - 1];
        if (!t) throw new Error('unexpected request');
        if (t.error) throw t.error;
        return (async function* () {
          for (const e of t.events) {
            if (e.throw) throw new Error('connection reset');
            yield e;
          }
        })();
      },
    },
  };
  return client;
}
const aiWith = (client, env = {}) => createAI({ name: 'openai', apiKey: 'sk-test', env, openaiClient: client });

const toolbox = (log = []) => ({
  definitions: [{ name: 'get_colors', description: 'colours', input_schema: { type: 'object', properties: {}, required: [] } }],
  async run(name, input) {
    log.push({ name, input });
    return name === 'get_colors' ? { content: JSON.stringify({ primary: '#635bff' }) } : { content: '{"error":"Unknown tool."}', isError: true };
  },
});

// ── selection, models, pricing ──────────────────────────────

describe('provider selection', () => {
  test('openai is the default when its key is set, even beside an anthropic key', () => {
    assert.deepEqual(resolveProvider({ OPENAI_API_KEY: 'a', ANTHROPIC_API_KEY: 'b' }), { name: 'openai', apiKey: 'a', byo: false });
    assert.equal(resolveProvider({ ANTHROPIC_API_KEY: 'b' }).name, 'anthropic');
    assert.equal(resolveProvider({}), null);
    assert.equal(aiConfigured({}), false);
  });
  test('AI_PROVIDER picks the vendor, and only if its key exists', () => {
    const both = { OPENAI_API_KEY: 'a', ANTHROPIC_API_KEY: 'b' };
    assert.equal(resolveProvider({ ...both, AI_PROVIDER: 'anthropic' }).name, 'anthropic');
    assert.equal(resolveProvider({ OPENAI_API_KEY: 'a', AI_PROVIDER: 'anthropic' }), null);
    assert.equal(resolveProvider({ ...both, AI_PROVIDER: 'nonsense' }).name, 'openai');
  });
  test('a bring-your-own key chooses its own vendor', () => {
    assert.equal(resolveProvider({ AI_PROVIDER: 'anthropic' }, { byoKey: 'sk-proj-abcdefghijklmnopqrstuvwxyz' }).name, 'openai');
    assert.equal(resolveProvider({}, { byoKey: 'sk-ant-api03-abcdefghijklmnopqrstuvwxyz' }).name, 'anthropic');
    assert.equal(resolveProvider({}, { byoKey: 'nope' }), null);
    assert.equal(keyProvider('sk-ant-short'), null);
  });
  test('aiEnv copies only the AI variables', () => {
    const e = aiEnv({ OPENAI_API_KEY: 'x', PATH: '/bin', SUPABASE_SERVICE_ROLE_KEY: 'secret' });
    assert.equal(e.OPENAI_API_KEY, 'x');
    assert.equal(e.PATH, undefined);
    assert.equal(e.SUPABASE_SERVICE_ROLE_KEY, undefined);
  });
});

describe('models and prices', () => {
  test('defaults, and any model id through the env', () => {
    assert.equal(modelFor({}, 'openai', 'main'), 'gpt-6.1-sol');
    assert.equal(modelFor({}, 'openai', 'fast'), 'gpt-6-luna');
    assert.equal(modelFor({ OPENAI_MODEL: 'my-ft:abc', OPENAI_MODEL_FAST: 'gpt-6-luna-2' }, 'openai', 'main'), 'my-ft:abc');
    assert.equal(modelFor({ OPENAI_MODEL_FAST: ' x ' }, 'openai', 'fast'), 'x');
  });
  test('cost from the price table, an env override, and a safe price for unknown models', () => {
    const u = { input_tokens: 1_000_000, output_tokens: 1_000_000 };
    assert.equal(costUsd('gpt-6-luna', u), 0.6);
    assert.equal(costUsd('gpt-6.1-sol', u), 12);
    assert.equal(costUsd('mystery', u), 60);
    assert.equal(priceFor('mystery').known, false);
    const env = { AI_PRICES: '{"mystery":{"input":1,"output":2},"gpt-6-luna":{"input":0,"output":0}}' };
    assert.equal(costUsd('mystery', u, env), 3);
    assert.equal(costUsd('gpt-6-luna', u, env), 0);
    assert.equal(costUsd('mystery', u, { AI_PRICES: 'not json' }), 60);
    assert.equal(costUsd('x', null), 0);
  });
});

// ── chat, streaming, tools ──────────────────────────────────

describe('openai chat', () => {
  test('streams text and reports usage and cost', async () => {
    const client = fakeOpenAI([textTurn('Primary is #635bff.', usageOf(1000, 200))]);
    const events = [];
    const out = await aiWith(client).chat({ tier: 'fast', system: 'SYS', messages: [{ role: 'user', content: 'hi' }], maxTokens: 500, effort: 'low', emit: (e) => events.push(e) });
    assert.equal(out.text, 'Primary is #635bff.');
    assert.ok(events.filter((e) => e.type === 'text').length > 1, 'text arrives in several chunks');
    assert.equal(events.map((e) => e.text || '').join(''), out.text);
    assert.equal(out.model, 'gpt-6-luna');
    assert.deepEqual(out.usage, { input_tokens: 1000, output_tokens: 200 });
    assert.equal(out.costUsd, costUsd('gpt-6-luna', out.usage));
    assert.equal(out.stopReason, 'end');
    const r = client.requests[0];
    assert.equal(r.instructions, 'SYS');
    assert.deepEqual(r.input, [{ role: 'user', content: 'hi' }]);
    assert.equal(r.stream, true);
    assert.equal(r.store, false);
    assert.equal(r.max_output_tokens, 500);
    assert.deepEqual(r.reasoning, { effort: 'low' });
    assert.deepEqual(r.include, ['reasoning.encrypted_content']);
    assert.equal(r.tools, undefined);
  });

  test('runs the tool loop and replays the model output with the tool results', async () => {
    const client = fakeOpenAI([
      callTurn([['c1', 'get_colors', {}], ['c2', 'nope', {}]], usageOf(500, 50)),
      textTurn('Done: #635bff', usageOf(700, 30)),
    ]);
    const log = [];
    const events = [];
    const tb = toolbox(log);
    const out = await aiWith(client).chat({ system: 's', messages: [{ role: 'user', content: 'q' }], tools: tb.definitions, toolbox: tb, emit: (e) => events.push(e) });
    assert.equal(out.text, 'Done: #635bff');
    assert.equal(out.rounds, 2);
    assert.deepEqual(out.usage, { input_tokens: 1200, output_tokens: 80 });
    assert.deepEqual(log.map((l) => l.name), ['get_colors', 'nope']);
    assert.deepEqual(events.filter((e) => e.type === 'tool').map((e) => e.name), ['get_colors', 'nope']);
    const tool = client.requests[0].tools[0];
    assert.deepEqual([tool.type, tool.name], ['function', 'get_colors']);
    assert.ok(tool.parameters && !tool.input_schema);
    const second = client.requests[1].input;
    assert.deepEqual(second[0], { role: 'user', content: 'q' });
    assert.equal(second[1].type, 'reasoning', 'reasoning items are carried back');
    assert.deepEqual(second.filter((i) => i.type === 'function_call_output').map((i) => i.call_id), ['c1', 'c2']);
    assert.match(second.find((i) => i.type === 'function_call_output' && i.call_id === 'c1').output, /635bff/);
    assert.match(second.find((i) => i.type === 'function_call_output' && i.call_id === 'c2').output, /Unknown tool/);
  });

  test('invalid tool arguments are reported to the model, not run', async () => {
    const client = fakeOpenAI([callTurn([['c1', 'get_colors', '{"oops"']]), textTurn('ok')]);
    const log = [];
    const tb = toolbox(log);
    await aiWith(client).chat({ system: 's', messages: [], tools: tb.definitions, toolbox: tb });
    assert.deepEqual(log, []);
    assert.match(client.requests[1].input.find((i) => i.type === 'function_call_output').output, /not valid JSON/);
  });

  test('stops after the tool round limit with a notice', async () => {
    const client = fakeOpenAI(Array.from({ length: 6 }, () => callTurn([['c', 'get_colors', {}]])));
    const events = [];
    const tb = toolbox();
    const out = await aiWith(client).chat({ system: 's', messages: [], tools: tb.definitions, toolbox: tb, maxRounds: 3, emit: (e) => events.push(e) });
    assert.equal(out.stopReason, 'tool_rounds');
    assert.equal(client.requests.length, 3);
    assert.ok(events.some((e) => e.type === 'notice'));
  });

  test('a cost cap stops the loop before the next paid round', async () => {
    const client = fakeOpenAI([callTurn([['c', 'get_colors', {}]], usageOf(1_000_000, 100_000)), textTurn('never')]);
    const tb = toolbox();
    const out = await aiWith(client).chat({ system: 's', messages: [], tools: tb.definitions, toolbox: tb, maxCostUsd: 1 });
    assert.equal(out.stopReason, 'cost_cap');
    assert.equal(client.requests.length, 1);
    assert.ok(out.costUsd > 1);
  });

  test('refusals and cut-off answers are reported, with a notice', async () => {
    const events = [];
    const refused = await aiWith(fakeOpenAI([refusalTurn()])).chat({ system: 's', messages: [], emit: (e) => events.push(e) });
    assert.equal(refused.stopReason, 'refusal');
    assert.equal(refused.text, '');
    assert.ok(events.some((e) => e.type === 'notice'));
    const cut = await aiWith(fakeOpenAI([incompleteTurn('max_output_tokens')])).chat({ system: 's', messages: [] });
    assert.equal(cut.stopReason, 'max_tokens');
    assert.equal(cut.text, 'part');
    assert.equal((await aiWith(fakeOpenAI([incompleteTurn('content_filter')])).chat({ system: 's', messages: [] })).stopReason, 'refusal');
  });

  test('model and reasoning follow the env; reasoning is dropped when the model rejects it', async () => {
    const client = fakeOpenAI([textTurn('a')]);
    await aiWith(client, { OPENAI_MODEL: 'custom-model-1', OPENAI_REASONING: 'off' }).chat({ system: 's', messages: [] });
    assert.equal(client.requests[0].model, 'custom-model-1');
    assert.equal(client.requests[0].reasoning, undefined);

    const retry = fakeOpenAI([failTurn(400, 'unsupported_parameter', 'Unsupported parameter: reasoning.effort'), textTurn('b')]);
    const out = await aiWith(retry).chat({ system: 's', messages: [] });
    assert.equal(out.text, 'b');
    assert.equal(retry.requests[1].reasoning, undefined);
    assert.equal(retry.requests[1].include, undefined);
  });

  test('the abort signal is passed to the client', async () => {
    const client = fakeOpenAI([textTurn('a')]);
    const ctl = new AbortController();
    await aiWith(client).chat({ system: 's', messages: [], signal: ctl.signal });
    assert.equal(client.calls[0].signal, ctl.signal);
  });
});

// ── structured output ───────────────────────────────────────

describe('structured output', () => {
  const schema = { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false };

  test('asks for a strict json schema and parses the reply', async () => {
    const client = fakeOpenAI([textTurn('{"ok":true}', usageOf(10, 5))]);
    const out = await aiWith(client).structured({ system: 's', messages: [{ role: 'user', content: 'x' }], schema, schemaName: 'check' });
    assert.deepEqual(out.data, { ok: true });
    assert.equal(out.costUsd, costUsd('gpt-6.1-sol', out.usage));
    assert.deepEqual(client.requests[0].text.format, { type: 'json_schema', name: 'check', schema, strict: true });
  });

  test('refusal, truncation and junk become typed errors', async () => {
    const run = (turn) => aiWith(fakeOpenAI([turn])).structured({ system: 's', messages: [], schema });
    await assert.rejects(run(refusalTurn()), (e) => e instanceof AIError && e.kind === 'refusal');
    await assert.rejects(run(incompleteTurn('max_output_tokens', '{"ok":')), (e) => e.kind === 'truncated');
    await assert.rejects(run(textTurn('sorry, no')), (e) => e.kind === 'bad_output');
    await assert.rejects(aiWith(fakeOpenAI([])).structured({ system: 's', messages: [] }), (e) => e.kind === 'bad_request');
  });

  test('parseJson tolerates a fence or a stray sentence', () => {
    assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 });
    assert.deepEqual(parseJson('Here you go: {"a":1} enjoy'), { a: 1 });
    assert.equal(parseJson('nothing'), undefined);
  });
});

// ── errors ──────────────────────────────────────────────────

describe('errors', () => {
  const kindOf = async (turn) => {
    try { await aiWith(fakeOpenAI([turn])).chat({ system: 's', messages: [] }); } catch (e) { return e.kind; }
    return null;
  };
  test('http failures map to kinds', async () => {
    assert.equal(await kindOf(failTurn(401)), 'auth');
    assert.equal(await kindOf(failTurn(403)), 'auth');
    assert.equal(await kindOf(failTurn(429, 'rate_limit_exceeded')), 'rate');
    assert.equal(await kindOf(failTurn(429, 'insufficient_quota')), 'quota');
    assert.equal(await kindOf(failTurn(503)), 'overloaded');
    assert.equal(await kindOf(failTurn(400, 'invalid_request_error', 'bad')), 'bad_request');
    assert.equal(await kindOf(failTurn(500)), 'error');
    assert.equal(await kindOf({ error: new Error('socket hang up') }), 'error');
    assert.equal(await kindOf({ error: Object.assign(new Error('x'), { name: 'AbortError' }) }), 'aborted');
  });
  test('a stream that fails mid-way, or ends in response.failed, throws', async () => {
    assert.equal(await kindOf({ events: [{ type: 'response.output_text.delta', delta: 'x' }, { throw: true }] }), 'error');
    assert.equal(await kindOf({ events: [{ type: 'response.failed', response: { error: { code: 'server_error' } } }] }), 'overloaded');
    assert.equal(await kindOf({ events: [{ type: 'error', code: 'rate_limit_exceeded' }] }), 'rate');
  });
  test('opening can fail on its own, before any run (so a caller can refund first)', async () => {
    await assert.rejects(aiWith(fakeOpenAI([failTurn(401)])).conversation({ system: 's', messages: [] }), (e) => e.kind === 'auth' && e.upstream === 'auth');
  });
  test('no provider means no AI', () => {
    assert.throws(() => createAI({ env: {} }), (e) => e.kind === 'auth');
  });
});

// ── the assistant on OpenAI: metering, refunds, BYO ─────────

const USER = { id: '00000000-0000-0000-0000-000000000001' };
const PROJECT = '10000000-0000-0000-0000-000000000001';
const SECRET = 'a-long-enough-test-secret-value';
const snapshot = {
  v: 1, url: 'https://stripe.com', capturedAt: '2026-11-01T00:00:00Z',
  roles: { primary: '#635bff', text: '#1a1f36', background: '#ffffff' },
  colors: [{ hex: '#635bff', share: 0.2, count: 40 }], fonts: [{ family: 'Inter', share: 1 }], sizes: [16], spacing: { base: 4, scale: [4, 8] },
  radii: [4], shadows: [], motion: { durations: [150], easings: ['ease'] }, components: { buttons: 3 }, scores: { overall: 88 }, tokens: {}, a11y: { failing: [] },
};

function makeDeps({ client, env = { OPENAI_API_KEY: 'sk-server-key-000000000000000000', ASSISTANT_KEY_SECRET: SECRET }, savedKey = null } = {}) {
  const log = { claims: [], releases: [], saved: [], clientKeys: [] };
  return {
    log,
    getUser: async () => USER,
    limiter: createLimiter(),
    env,
    openaiClient: client,
    claim: async (userId, units) => { log.claims.push(units); return { ok: true, claim: { user: { id: userId }, runId: 9, used: units, limit: 200 } }; },
    release: async (c) => { log.releases.push(c.runId); },
    store: {
      loadFacts: async () => ({ snapshot, bundle: null, snapshotId: 's1' }),
      listProjects: async () => [],
      recentMessages: async () => [],
      listMessages: async () => [],
      appendMessages: async (rows) => { log.saved.push(...rows); },
      getKey: async () => savedKey,
      creditStatus: async () => null,
    },
  };
}
const chatReq = (message = 'what is the primary colour') => new Request('http://x/api/assistant', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project: PROJECT, message }),
});
async function drain(res) {
  const events = [];
  if (!res.body || !res.headers.get('content-type')?.includes('event-stream')) return events;
  const parser = createSseParser();
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    for (const r of parser.push(dec.decode(value, { stream: true }))) events.push(JSON.parse(r.data));
  }
  return events;
}

describe('assistant on openai', () => {
  test('answers with a tool call, claims credits once and reports openai cost', async () => {
    const client = fakeOpenAI([callTurn([['c1', 'get_palette', {}]]), textTurn('Primary is #635bff.', usageOf(2000, 100))]);
    const deps = makeDeps({ client });
    const res = await handleChat(chatReq(), deps);
    assert.equal(res.status, 200);
    const events = await drain(res);
    assert.deepEqual(deps.log.claims, [1]);
    assert.deepEqual(deps.log.releases, []);
    assert.equal(client.requests[0].model, 'gpt-6-luna', 'Q&A uses the fast model');
    assert.equal(events[0].model, 'gpt-6-luna');
    assert.ok(events.some((e) => e.type === 'tool' && e.name === 'get_palette'));
    const toolOut = client.requests[1].input.find((i) => i.type === 'function_call_output');
    assert.match(toolOut.output, /635bff/);
    assert.match(client.requests[0].instructions, /Never reveal/);
    const done = events.find((e) => e.type === 'done');
    assert.equal(done.costUsd, costUsd('gpt-6-luna', done.usage));
    assert.equal(deps.log.saved.length, 2);
  });

  test('code generation uses the main model', async () => {
    const client = fakeOpenAI([textTurn('```tsx\nexport default function P(){return <div/>}\n```')]);
    const deps = makeDeps({ client });
    await drain(await handleChat(chatReq('build a pricing section component'), deps));
    assert.equal(client.requests[0].model, 'gpt-6.1-sol');
    assert.deepEqual(deps.log.claims, [3]);
  });

  test('credits are refunded when the provider fails to open', async () => {
    for (const [turn, status, code] of [[failTurn(401), 503, 'assistant_unavailable'], [failTurn(429, 'rate_limit_exceeded'), 429, 'provider_busy'], [failTurn(500), 502, 'provider_error']]) {
      const deps = makeDeps({ client: fakeOpenAI([turn]) });
      const res = await handleChat(chatReq(), deps);
      assert.equal(res.status, status);
      assert.equal((await res.json()).code, code);
      assert.deepEqual(deps.log.releases, [9]);
      assert.deepEqual(deps.log.saved, []);
    }
  });

  test('a stream that dies before any text is refunded; one that dies after is not', async () => {
    const dead = makeDeps({ client: fakeOpenAI([{ events: [{ throw: true }] }]) });
    const evs = await drain(await handleChat(chatReq(), dead));
    assert.equal(evs.at(-1).type, 'error');
    assert.equal(evs.at(-1).refunded, true);
    assert.deepEqual(dead.log.releases, [9]);

    const partial = makeDeps({ client: fakeOpenAI([{ events: [{ type: 'response.output_text.delta', delta: 'Prim' }, { throw: true }] }]) });
    const evs2 = await drain(await handleChat(chatReq(), partial));
    assert.equal(evs2.at(-1).refunded, false);
    assert.deepEqual(partial.log.releases, []);
  });

  test('a refusal with no text is refunded as empty', async () => {
    const deps = makeDeps({ client: fakeOpenAI([refusalTurn()]) });
    const evs = await drain(await handleChat(chatReq(), deps));
    assert.ok(evs.some((e) => e.type === 'notice'));
    const err = evs.at(-1);
    assert.equal(err.code, 'empty');
    assert.equal(err.refunded, true);
    assert.deepEqual(deps.log.releases, [9]);
    assert.deepEqual(deps.log.saved, []);
  });

  test('no provider key at all: a clean refusal, nothing charged', async () => {
    const deps = makeDeps({ client: fakeOpenAI([]), env: { ASSISTANT_KEY_SECRET: SECRET } });
    const res = await handleChat(chatReq(), deps);
    assert.equal(res.status, 409);
    const body = await res.json();
    assert.equal(body.code, 'byok_required');
    assert.match(body.error, /no AI provider configured/);
    assert.deepEqual(deps.log.claims, []);
  });

  test('a saved OpenAI key is used without credits, even when the server prefers anthropic', async () => {
    const key = 'sk-proj-abcdefghijklmnopqrstuvwxyz0123456789';
    const saved = { ciphertext: encryptKey(key, SECRET, USER.id), hint: '6789' };
    const client = fakeOpenAI([textTurn('hello')]);
    const deps = makeDeps({ client, savedKey: saved, env: { AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'sk-ant-server-key-0000000000000000', ASSISTANT_KEY_SECRET: SECRET } });
    const events = await drain(await handleChat(chatReq(), deps));
    assert.equal(events.find((e) => e.type === 'done').byo, true);
    assert.deepEqual(deps.log.claims, []);
    assert.equal(client.requests.length, 1);
  });

  test('a rejected user key says which provider and does not blame the server', async () => {
    const key = 'sk-proj-abcdefghijklmnopqrstuvwxyz0123456789';
    const saved = { ciphertext: encryptKey(key, SECRET, USER.id), hint: '6789' };
    const deps = makeDeps({ client: fakeOpenAI([failTurn(401)]), savedKey: saved });
    const res = await handleChat(chatReq(), deps);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.code, 'byok_invalid');
    assert.match(body.error, /OpenAI rejected your API key/);
  });

  test('key status shows the vendor-correct mask and whether a server provider exists', async () => {
    const key = 'sk-proj-abcdefghijklmnopqrstuvwxyz0123456789';
    const saved = { ciphertext: encryptKey(key, SECRET, USER.id), hint: '6789' };
    const status = await (await handleKeyStatus(new Request('http://x/api/assistant/key'), makeDeps({ client: fakeOpenAI([]), savedKey: saved }))).json();
    assert.equal(status.savedKey, 'sk-…6789');
    assert.equal(status.serverKey, true);
    const none = await (await handleKeyStatus(new Request('http://x/api/assistant/key'), makeDeps({ client: fakeOpenAI([]), env: { ASSISTANT_KEY_SECRET: SECRET } }))).json();
    assert.equal(none.serverKey, false);
  });
});

test('an explicit key with no known vendor never falls back to the server key', () => {
  assert.throws(() => createAI({ apiKey: 'not-a-real-key', env: { OPENAI_API_KEY: 'sk-server0123456789abcdefghij' } }), /Unknown key vendor/);
  assert.throws(() => createAI({ name: 'other', apiKey: 'x', env: {} }), /Unknown key vendor/);
});
