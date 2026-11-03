import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createAI, resolveProvider, modelFor, keyProvider, aiEnv, AIError } from './ai/provider.js';
import { costUsd, priceFor } from './ai/pricing.js';
import { firstSchemaError } from './ai/validate.js';

// ── a fake Chat Completions host (fetch, SSE) ───────────────

const enc = new TextEncoder();
const sse = (chunks) => chunks.map((c) => `data: ${typeof c === 'string' ? c : JSON.stringify(c)}\n\n`).join('');
const chunk = (delta, finish = null, extra = {}) => ({ choices: [{ index: 0, delta, finish_reason: finish }], ...extra });
const usage = (p = 100, c = 20) => ({ choices: [], usage: { prompt_tokens: p, completion_tokens: c } });

function textTurn(text, { u = usage(), finish = 'stop' } = {}) {
  const parts = text.match(/.{1,8}/gs) || [];
  return { chunks: [chunk({ role: 'assistant' }), ...parts.map((p) => chunk({ content: p })), chunk({}, finish), ...(u ? [u] : []), '[DONE]'] };
}
function callTurn(calls, u = usage()) {
  const deltas = calls.map(([id, name, args], index) => {
    const a = typeof args === 'string' ? args : JSON.stringify(args);
    // split name/arguments over two chunks, like real hosts
    return [chunk({ tool_calls: [{ index, id, type: 'function', function: { name, arguments: '' } }] }), chunk({ tool_calls: [{ index, function: { arguments: a } }] })];
  }).flat();
  return { chunks: [...deltas, chunk({}, 'tool_calls'), u, '[DONE]'] };
}
const failTurn = (status, error = {}) => ({ status, json: { error } });

function fakeHost(turns) {
  const requests = [];
  const headers = [];
  const signals = [];
  const fetch = async (url, init) => {
    requests.push({ url, body: JSON.parse(init.body) });
    headers.push(init.headers);
    signals.push(init.signal);
    const t = turns[requests.length - 1];
    if (!t) throw new Error('unexpected request');
    if (t.throws) throw t.throws;
    if (t.status) return new Response(JSON.stringify(t.json), { status: t.status, headers: { 'content-type': 'application/json' } });
    if (t.json200) return new Response(JSON.stringify(t.json200), { status: 200, headers: { 'content-type': 'application/json' } });
    const body = new ReadableStream({
      start(c) {
        c.enqueue(enc.encode(sse(t.chunks)));
        if (t.dies) c.error(new Error('connection reset'));
        else c.close();
      },
    });
    return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  return { fetch, requests, headers, signals };
}
const atlas = (host, env = {}) => createAI({ name: 'atlas', apiKey: 'atlas-test-key', env, fetch: host.fetch });

const toolbox = (log = []) => ({
  definitions: [{ name: 'get_colors', description: 'colours', input_schema: { type: 'object', properties: {}, required: [] } }],
  async run(name, input) {
    log.push({ name, input });
    return name === 'get_colors' ? { content: JSON.stringify({ primary: '#635bff' }) } : { content: '{"error":"Unknown tool."}', isError: true };
  },
});

// ── selection, models, prices ───────────────────────────────

describe('atlas provider selection', () => {
  test('atlas, then openai, then anthropic', () => {
    const all = { ATLAS_API_KEY: 'a', OPENAI_API_KEY: 'o', ANTHROPIC_API_KEY: 'n' };
    assert.deepEqual(resolveProvider(all), { name: 'atlas', apiKey: 'a', byo: false });
    assert.equal(resolveProvider({ OPENAI_API_KEY: 'o', ANTHROPIC_API_KEY: 'n' }).name, 'openai');
    assert.equal(resolveProvider({ ANTHROPIC_API_KEY: 'n' }).name, 'anthropic');
    assert.equal(resolveProvider({}), null);
  });
  test('AI_PROVIDER overrides the order, but only if that key exists', () => {
    const all = { ATLAS_API_KEY: 'a', OPENAI_API_KEY: 'o', ANTHROPIC_API_KEY: 'n' };
    assert.equal(resolveProvider({ ...all, AI_PROVIDER: 'openai' }).name, 'openai');
    assert.equal(resolveProvider({ ...all, AI_PROVIDER: 'anthropic' }).name, 'anthropic');
    assert.equal(resolveProvider({ ...all, AI_PROVIDER: 'ATLAS' }).name, 'atlas');
    assert.equal(resolveProvider({ OPENAI_API_KEY: 'o', AI_PROVIDER: 'atlas' }), null);
    assert.equal(resolveProvider({ ...all, AI_PROVIDER: 'nonsense' }).name, 'atlas');
  });
  test('bring-your-own keys stay OpenAI and Anthropic; an atlas server key is never a BYO vendor', () => {
    assert.equal(keyProvider('sk-proj-abcdefghijklmnopqrstuvwxyz'), 'openai');
    assert.equal(keyProvider('sk-ant-api03-abcdefghijklmnopqrstuvwxyz'), 'anthropic');
    assert.equal(keyProvider('atlas-abcdefghijklmnopqrstuvwxyz'), null);
    assert.equal(resolveProvider({ ATLAS_API_KEY: 'a' }, { byoKey: 'sk-proj-abcdefghijklmnopqrstuvwxyz' }).name, 'openai');
    assert.equal(resolveProvider({ ATLAS_API_KEY: 'a' }, { byoKey: 'unknown-format-key' }), null);
  });
  test('an explicit key with an unknown vendor never falls back to the atlas server key', () => {
    assert.throws(() => createAI({ name: 'mystery', apiKey: 'x', env: { ATLAS_API_KEY: 'a' } }), (e) => e.kind === 'auth');
  });
  test('aiEnv passes the atlas variables', () => {
    const e = aiEnv({ ATLAS_API_KEY: 'k', ATLAS_BASE_URL: 'u', ATLAS_MODEL: 'm', ATLAS_MODEL_FAST: 'f', PATH: '/bin' });
    assert.deepEqual([e.ATLAS_API_KEY, e.ATLAS_BASE_URL, e.ATLAS_MODEL, e.ATLAS_MODEL_FAST, e.PATH], ['k', 'u', 'm', 'f', undefined]);
  });
});

describe('atlas models and prices', () => {
  test('defaults and env overrides', () => {
    assert.equal(modelFor({}, 'atlas', 'main'), 'moonshotai/kimi-k3.1-pro');
    assert.equal(modelFor({}, 'atlas', 'fast'), 'zai-org/glm-5.3-flash');
    assert.equal(modelFor({ ATLAS_MODEL: ' deepseek-ai/deepseek-v4.1-flash ' }, 'atlas', 'main'), 'deepseek-ai/deepseek-v4.1-flash');
    assert.equal(modelFor({ ATLAS_MODEL_FAST: 'x/y' }, 'atlas', 'fast'), 'x/y');
  });
  test('both defaults have known prices', () => {
    assert.deepEqual(priceFor('moonshotai/kimi-k3.1-pro'), { input: 2, output: 10, known: true });
    assert.deepEqual(priceFor('zai-org/glm-5.3-flash'), { input: 0.15, output: 0.5, known: true });
    assert.equal(costUsd('moonshotai/kimi-k3.1-pro', { input_tokens: 1e6, output_tokens: 1e6 }), 12);
  });
});

// ── chat ────────────────────────────────────────────────────

describe('chat completions chat', () => {
  test('streams text, sends a bearer key to the /v1 base, and reports usage and cost', async () => {
    const host = fakeHost([textTurn('Primary is #635bff.', { u: usage(1000, 200) })]);
    const events = [];
    const out = await atlas(host).chat({ tier: 'fast', system: 'SYS', messages: [{ role: 'user', content: 'hi' }], maxTokens: 500, effort: 'high', emit: (e) => events.push(e) });
    assert.equal(out.text, 'Primary is #635bff.');
    assert.ok(events.filter((e) => e.type === 'text').length > 1);
    assert.equal(events.map((e) => e.text || '').join(''), out.text);
    assert.equal(out.model, 'zai-org/glm-5.3-flash');
    assert.deepEqual(out.usage, { input_tokens: 1000, output_tokens: 200 });
    assert.equal(out.costUsd, costUsd('zai-org/glm-5.3-flash', out.usage));
    assert.equal(out.stopReason, 'end');
    const r = host.requests[0];
    assert.equal(r.url, 'https://api.atlascloud.ai/v1/chat/completions');
    assert.equal(host.headers[0].authorization, 'Bearer atlas-test-key');
    assert.deepEqual(r.body.messages, [{ role: 'system', content: 'SYS' }, { role: 'user', content: 'hi' }]);
    assert.equal(r.body.stream, true);
    assert.equal(r.body.max_tokens, 500 + 1024); // the limit plus thinking headroom
    assert.deepEqual(r.body.stream_options, { include_usage: true });
    for (const k of ['reasoning', 'reasoning_effort', 'tools', 'response_format', 'store', 'max_output_tokens']) assert.equal(r.body[k], undefined, k);
  });

  test('ATLAS_BASE_URL is used (trailing slash trimmed); a non-http value falls back to the default', async () => {
    const a = fakeHost([textTurn('x')]);
    await atlas(a, { ATLAS_BASE_URL: 'https://proxy.example.com/v1/' }).chat({ messages: [] });
    assert.equal(a.requests[0].url, 'https://proxy.example.com/v1/chat/completions');
    const b = fakeHost([textTurn('x')]);
    await atlas(b, { ATLAS_BASE_URL: 'file:///etc' }).chat({ messages: [] });
    assert.equal(b.requests[0].url, 'https://api.atlascloud.ai/v1/chat/completions');
  });

  test('runs the tool loop and replays the assistant turn with the tool results', async () => {
    const host = fakeHost([
      callTurn([['c1', 'get_colors', {}], ['c2', 'nope', {}]], usage(500, 50)),
      textTurn('Done: #635bff', { u: usage(700, 30) }),
    ]);
    const log = [];
    const events = [];
    const tb = toolbox(log);
    const out = await atlas(host).chat({ system: 's', messages: [{ role: 'user', content: 'q' }], tools: tb.definitions, toolbox: tb, emit: (e) => events.push(e) });
    assert.equal(out.text, 'Done: #635bff');
    assert.equal(out.rounds, 2);
    assert.deepEqual(out.usage, { input_tokens: 1200, output_tokens: 80 });
    assert.deepEqual(log.map((l) => l.name), ['get_colors', 'nope']);
    assert.deepEqual(events.filter((e) => e.type === 'tool').map((e) => e.name), ['get_colors', 'nope']);
    const tool = host.requests[0].body.tools[0];
    assert.deepEqual([tool.type, tool.function.name], ['function', 'get_colors']);
    assert.ok(tool.function.parameters && !tool.function.input_schema);
    const second = host.requests[1].body.messages;
    assert.deepEqual(second.slice(0, 2).map((m) => m.role), ['system', 'user']);
    const assistant = second[2];
    assert.equal(assistant.role, 'assistant');
    assert.deepEqual(assistant.tool_calls.map((c) => [c.id, c.type, c.function.name]), [['c1', 'function', 'get_colors'], ['c2', 'function', 'nope']]);
    const tools = second.filter((m) => m.role === 'tool');
    assert.deepEqual(tools.map((m) => m.tool_call_id), ['c1', 'c2']);
    assert.match(tools[0].content, /635bff/);
    assert.match(tools[1].content, /Unknown tool/);
  });

  test('invalid tool arguments are reported to the model, not run, and not replayed', async () => {
    const host = fakeHost([callTurn([['c1', 'get_colors', '{"oops"']]), textTurn('ok')]);
    const log = [];
    const tb = toolbox(log);
    await atlas(host).chat({ system: 's', messages: [], tools: tb.definitions, toolbox: tb });
    assert.deepEqual(log, []);
    const second = host.requests[1].body.messages;
    assert.match(second.find((m) => m.role === 'tool').content, /not valid JSON/);
    assert.equal(second.find((m) => m.role === 'assistant').tool_calls[0].function.arguments, '{}');
  });

  test('reasoning_content is carried back with tool rounds but never shown', async () => {
    const t1 = { chunks: [chunk({ reasoning_content: 'hmm ' }), chunk({ tool_calls: [{ index: 0, id: 'c1', function: { name: 'get_colors', arguments: '{}' } }] }), chunk({}, 'tool_calls'), usage(), '[DONE]'] };
    const host = fakeHost([t1, textTurn('fine')]);
    const events = [];
    const tb = toolbox();
    const out = await atlas(host).chat({ system: 's', messages: [], tools: tb.definitions, toolbox: tb, emit: (e) => events.push(e) });
    assert.equal(out.text, 'fine');
    assert.ok(events.every((e) => !/hmm/.test(e.text || '')));
    assert.equal(host.requests[1].body.messages.find((m) => m.role === 'assistant').reasoning_content, 'hmm ');
  });

  test('stops after the tool round limit with a notice', async () => {
    const host = fakeHost(Array.from({ length: 6 }, () => callTurn([['c', 'get_colors', {}]])));
    const events = [];
    const tb = toolbox();
    const out = await atlas(host).chat({ system: 's', messages: [], tools: tb.definitions, toolbox: tb, maxRounds: 3, emit: (e) => events.push(e) });
    assert.equal(out.stopReason, 'tool_rounds');
    assert.equal(host.requests.length, 3);
    assert.ok(events.some((e) => e.type === 'notice'));
  });

  test('a cost cap stops the loop before the next paid round', async () => {
    const host = fakeHost([callTurn([['c', 'get_colors', {}]], usage(1_000_000, 100_000)), textTurn('never')]);
    const tb = toolbox();
    const events = [];
    const out = await atlas(host).chat({ system: 's', messages: [], tools: tb.definitions, toolbox: tb, maxCostUsd: 0.5, emit: (e) => events.push(e) });
    assert.equal(out.stopReason, 'cost_cap');
    assert.equal(host.requests.length, 1);
    assert.ok(out.costUsd >= 0.5);
    assert.ok(events.some((e) => e.type === 'notice'));
  });

  test('refusal and length finishes are reported, with a notice', async () => {
    const run = async (turn) => {
      const events = [];
      const out = await atlas(fakeHost([turn])).chat({ system: 's', messages: [], emit: (e) => events.push(e) });
      return { out, events };
    };
    const refused = await run({ chunks: [chunk({ refusal: 'I cannot help' }), chunk({}, 'stop'), usage(), '[DONE]'] });
    assert.equal(refused.out.stopReason, 'refusal');
    assert.ok(refused.events.some((e) => e.type === 'notice'));
    assert.equal((await run(textTurn('x', { finish: 'content_filter' }))).out.stopReason, 'refusal');
    const cut = await run(textTurn('part', { finish: 'length' }));
    assert.equal(cut.out.stopReason, 'max_tokens');
    assert.equal(cut.out.text, 'part');
    assert.ok(cut.events.some((e) => e.type === 'notice'));
  });

  test('a host with no stream usage gets an estimate, so cost still moves', async () => {
    const out = await atlas(fakeHost([textTurn('a'.repeat(400), { u: null })])).chat({ system: 's', messages: [] });
    assert.equal(out.usage.output_tokens, 100);
    assert.ok(out.costUsd > 0);
  });

  test('stream_options is dropped when the host rejects it', async () => {
    const host = fakeHost([failTurn(400, { message: 'Unknown parameter: stream_options' }), textTurn('ok')]);
    const out = await atlas(host).chat({ system: 's', messages: [] });
    assert.equal(out.text, 'ok');
    assert.ok(host.requests[0].body.stream_options);
    assert.equal(host.requests[1].body.stream_options, undefined);
  });

  test('a host that ignores stream:true and answers with one JSON completion still works', async () => {
    const host = fakeHost([{ json200: { choices: [{ message: { role: 'assistant', content: 'whole' }, finish_reason: 'stop' }], usage: { prompt_tokens: 5, completion_tokens: 2 } } }]);
    const out = await atlas(host).chat({ system: 's', messages: [] });
    assert.equal(out.text, 'whole');
    assert.deepEqual(out.usage, { input_tokens: 5, output_tokens: 2 });
  });

  test('the abort signal is passed to fetch', async () => {
    const host = fakeHost([textTurn('x')]);
    const ctl = new AbortController();
    await atlas(host).chat({ system: 's', messages: [], signal: ctl.signal });
    assert.equal(host.signals[0], ctl.signal);
  });
});

// ── structured output ───────────────────────────────────────

describe('chat completions structured output', () => {
  const schema = { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false };
  const run = (host, env = {}) => atlas(host, env).structured({ system: 'S', messages: [{ role: 'user', content: 'x' }], schema, schemaName: 'check' });

  test('json_object by default: schema goes in the prompt and the reply is validated', async () => {
    const host = fakeHost([textTurn('{"ok":true}', { u: usage(10, 5) })]);
    const out = await run(host);
    assert.deepEqual(out.data, { ok: true });
    const b = host.requests[0].body;
    assert.deepEqual(b.response_format, { type: 'json_object' });
    assert.match(b.messages[0].content, /JSON Schema/);
    assert.match(b.messages[0].content, /"ok"/);
    assert.equal(out.costUsd, costUsd('moonshotai/kimi-k3.1-pro', out.usage));
  });

  test('ATLAS_STRUCTURED=json_schema sends a strict json_schema and trusts the host', async () => {
    const host = fakeHost([textTurn('{"ok":true}')]);
    const out = await run(host, { ATLAS_STRUCTURED: 'json_schema' });
    assert.deepEqual(out.data, { ok: true });
    assert.deepEqual(host.requests[0].body.response_format, { type: 'json_schema', json_schema: { name: 'check', schema, strict: true } });
    assert.doesNotMatch(host.requests[0].body.messages[0].content, /JSON Schema/);
  });

  test('ATLAS_STRUCTURED=prompt sends no response_format', async () => {
    const host = fakeHost([textTurn('```json\n{"ok":false}\n```')]);
    const out = await run(host, { ATLAS_STRUCTURED: 'prompt' });
    assert.deepEqual(out.data, { ok: false });
    assert.equal(host.requests[0].body.response_format, undefined);
  });

  test('steps down json_schema -> json_object -> prompt when the host rejects response_format', async () => {
    const reject = failTurn(400, { message: "response_format 'json_schema' is not supported by this model" });
    const host = fakeHost([reject, reject, textTurn('{"ok":true}')]);
    const out = await run(host, { ATLAS_STRUCTURED: 'json_schema' });
    assert.deepEqual(out.data, { ok: true });
    assert.equal(host.requests[0].body.response_format.type, 'json_schema');
    assert.equal(host.requests[1].body.response_format.type, 'json_object');
    assert.equal(host.requests[2].body.response_format, undefined);
    assert.match(host.requests[2].body.messages[0].content, /JSON Schema/);
  });

  test('a reply that breaks the schema gets one repair retry, and the costs add up', async () => {
    const host = fakeHost([textTurn('{"ok":"yes"}', { u: usage(100, 10) }), textTurn('{"ok":true}', { u: usage(200, 20) })]);
    const out = await run(host);
    assert.deepEqual(out.data, { ok: true });
    assert.equal(host.requests.length, 2);
    const repair = host.requests[1].body.messages;
    assert.equal(repair.at(-2).role, 'assistant');
    assert.match(repair.at(-1).content, /\$\.ok must be boolean/);
    assert.deepEqual(out.usage, { input_tokens: 300, output_tokens: 30 });
    assert.equal(out.costUsd, costUsd('moonshotai/kimi-k3.1-pro', out.usage));
  });

  test('junk twice is bad_output; the retry is not repeated', async () => {
    const host = fakeHost([textTurn('sorry, no'), textTurn('still no'), textTurn('{"ok":true}')]);
    await assert.rejects(run(host), (e) => e instanceof AIError && e.kind === 'bad_output');
    assert.equal(host.requests.length, 2);
  });

  test('refusal and truncation are typed errors, with no retry', async () => {
    const refusal = fakeHost([{ chunks: [chunk({ refusal: 'no' }), chunk({}, 'stop'), usage(), '[DONE]'] }]);
    await assert.rejects(run(refusal), (e) => e.kind === 'refusal');
    const cut = fakeHost([textTurn('{"ok":', { finish: 'length' })]);
    await assert.rejects(run(cut), (e) => e.kind === 'truncated');
    assert.equal(cut.requests.length, 1);
  });
});

describe('schema checker', () => {
  test('finds the first problem', () => {
    const s = { type: 'object', required: ['a'], additionalProperties: false, properties: { a: { type: 'array', items: { type: 'integer', minimum: 1 } }, k: { enum: ['x', 'y'] } } };
    assert.equal(firstSchemaError(s, { a: [1, 2] }), null);
    assert.match(firstSchemaError(s, {}), /\$\.a is required/);
    assert.match(firstSchemaError(s, { a: [1, 'z'] }), /\$\.a\[1\]/);
    assert.match(firstSchemaError(s, { a: [0] }), /at least 1/);
    assert.match(firstSchemaError(s, { a: [], extra: 1 }), /not allowed/);
    assert.match(firstSchemaError(s, { a: [], k: 'z' }), /one of/);
    assert.match(firstSchemaError({ anyOf: [{ type: 'string' }, { type: 'null' }] }, 3), /none of/);
  });
});

// ── errors ──────────────────────────────────────────────────

describe('chat completions errors', () => {
  const kindOf = async (turn) => {
    try { await atlas(fakeHost([turn])).chat({ system: 's', messages: [] }); } catch (e) { return e.kind; }
    return null;
  };
  test('http statuses map to kinds', async () => {
    assert.equal(await kindOf(failTurn(401, { message: 'bad key' })), 'auth');
    assert.equal(await kindOf(failTurn(403)), 'auth');
    assert.equal(await kindOf(failTurn(402, { message: 'balance' })), 'quota');
    assert.equal(await kindOf(failTurn(429, { code: 'insufficient_quota' })), 'quota');
    assert.equal(await kindOf(failTurn(429, { message: 'Your account balance is too low' })), 'quota');
    assert.equal(await kindOf(failTurn(429, { message: 'slow down' })), 'rate');
    assert.equal(await kindOf(failTurn(503)), 'overloaded');
    assert.equal(await kindOf(failTurn(502)), 'overloaded');
    assert.equal(await kindOf(failTurn(504)), 'overloaded');
    assert.equal(await kindOf(failTurn(400, { message: 'bad' })), 'bad_request');
    assert.equal(await kindOf(failTurn(413)), 'bad_request');
    assert.equal(await kindOf(failTurn(422)), 'bad_request');
    assert.equal(await kindOf(failTurn(500)), 'error');
    assert.equal(await kindOf({ throws: new Error('socket hang up') }), 'error');
    assert.equal(await kindOf({ throws: Object.assign(new Error('x'), { name: 'AbortError' }) }), 'aborted');
  });
  test('a stream that dies mid-way, or carries an error event, throws', async () => {
    assert.equal(await kindOf({ chunks: [chunk({ content: 'x' })], dies: true }), 'error');
    assert.equal(await kindOf({ chunks: [{ error: { message: 'busy', code: 'insufficient_quota' } }] }), 'quota');
    assert.equal(await kindOf({ chunks: [{ error: { message: 'x', status: 429 } }] }), 'rate');
  });
  test('opening fails on its own, before any run, with the error body not leaked', async () => {
    await assert.rejects(atlas(fakeHost([failTurn(401, { message: 'secret detail' })])).conversation({ system: 's', messages: [] }),
      (e) => e.kind === 'auth' && e.upstream === 'auth' && !/secret/.test(e.message));
  });
});

test('every Atlas request gets thinking headroom on top of max_tokens', async () => {
  const bodies = [];
  const fetchImpl = async (url, init) => {
    bodies.push(JSON.parse(init.body));
    const sse = 'data: ' + JSON.stringify({ choices: [{ delta: { content: 'ok' }, finish_reason: 'stop' }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) + '\n\ndata: [DONE]\n\n';
    return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  const ai = createAI({ name: 'atlas', apiKey: 'k', env: {}, fetch: fetchImpl });
  await ai.chat({ tier: 'fast', messages: [{ role: 'user', content: 'hi' }], maxTokens: 400 });
  assert.equal(bodies[0].max_tokens, 1424);
  const off = createAI({ name: 'atlas', apiKey: 'k', env: { ATLAS_THINK_TOKENS: '0' }, fetch: fetchImpl });
  await off.chat({ tier: 'fast', messages: [{ role: 'user', content: 'hi' }], maxTokens: 400 });
  assert.equal(bodies[1].max_tokens, 400);
});
