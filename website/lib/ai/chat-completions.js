// Chat Completions backend, for any OpenAI-compatible host (Atlas Cloud, and
// others): plain fetch to `${baseUrl}/chat/completions`, streaming, function
// tools, and structured output that degrades gracefully. It implements the
// backend contract provider.js drives: initInput, open, readTurn, addToolRound.
//
// Structured output has three modes, best first:
//   json_schema  response_format { type: 'json_schema' }, host enforces the schema
//   json_object  response_format { type: 'json_object' }, schema goes in the prompt
//   prompt       no response_format, schema goes in the prompt
// The mode starts at `structured` (from config) and steps down by itself if the
// host answers 400 about response_format. In the last two modes the caller
// (provider.structured) validates the reply and retries once (`validates`).
//
// Reasoning parameters are never sent. Models that think on their own stream
// `reasoning_content`; it is not shown, only replayed with tool rounds, which
// some of them require.

import { createSseParser } from '../assistant/sse.js';
import { AIError, kindForStatus, toAIError } from './errors.js';

export const MODES = ['json_schema', 'json_object', 'prompt'];

const SCHEMA_NOTE = (schema) => `\n\nReply with one JSON object that matches this JSON Schema, and nothing else (no prose, no code fence):\n${JSON.stringify(schema)}`;

// HTTP status plus the provider's error body -> AIError kind.
export function kindForHttp(status, body) {
  const code = String(body?.error?.code ?? body?.code ?? '').toLowerCase();
  const type = String(body?.error?.type ?? body?.type ?? '').toLowerCase();
  const msg = String(body?.error?.message ?? body?.message ?? '').toLowerCase();
  if (/insufficient|quota|billing|balance|credit/.test(`${code} ${type}`) || status === 402) return 'quota';
  if (status === 429 && /insufficient|exceeded your current|out of (credit|balance)|balance|billing/.test(msg)) return 'quota';
  if (status === 502 || status === 504 || (status === 500 && /overload|busy/.test(msg))) return 'overloaded';
  return kindForStatus(status, code);
}

async function* streamChunks(res) {
  const type = res.headers?.get?.('content-type') || '';
  if (/application\/json/i.test(type)) {
    // The host ignored stream:true and sent one completion.
    let json;
    try { json = await res.json(); } catch { throw new AIError('error', 'The AI provider sent an unreadable reply.'); }
    yield json;
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      for (const rec of parser.push(decoder.decode(value, { stream: true }))) {
        if (rec.data.trim() === '[DONE]') return;
        try { yield JSON.parse(rec.data); } catch { /* ignore a malformed record */ }
      }
    }
  } finally {
    reader.releaseLock?.();
  }
}

/**
 * @param {{ apiKey: string, baseUrl: string, fetch?: Function, structured?: 'json_schema'|'json_object'|'prompt', name?: string, headers?: object, usageInStream?: boolean, thinkTokens?: number }} cfg
 * thinkTokens is added to every max_tokens: hosted reasoning models spend their hidden
 * thinking from the same budget, so a small limit would end before the answer.
 */
export function createChatCompletionsBackend({
  apiKey, baseUrl, fetch: fetchImpl = globalThis.fetch, structured = 'json_object', name = 'chat-completions', headers = {}, usageInStream = true, thinkTokens = 0,
}) {
  const headroom = Math.max(0, Math.min(Number(thinkTokens) || 0, 8192));
  const url = `${String(baseUrl || '').replace(/\/+$/, '')}/chat/completions`;
  let mode = MODES.includes(structured) ? structured : 'json_object';
  let wantUsage = usageInStream;

  async function post(body, signal) {
    let res;
    try {
      res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}`, ...headers },
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      throw toAIError(err);
    }
    if (res.ok) return res;
    let detail = null;
    try { detail = await res.json(); } catch { await res.body?.cancel?.().catch(() => {}); }
    const message = String(detail?.error?.message ?? detail?.message ?? '');
    throw new AIError(kindForHttp(res.status, detail), `${name} ${res.status}`, { status: res.status, detail: message.slice(0, 300) });
  }

  return {
    name,
    validates: true,
    get structuredMode() { return mode; },
    initInput: (messages) => messages.map((m) => ({ role: m.role, content: m.content })),

    // Opens one streaming request, or throws an AIError.
    async open({ model, system, input, tools, maxTokens, signal, schema, schemaName, strict }) {
      for (;;) {
        const wantsSchema = !!schema;
        const note = wantsSchema && mode !== 'json_schema' ? SCHEMA_NOTE(schema) : '';
        const messages = [];
        if (system || note) messages.push({ role: 'system', content: (system || '') + note });
        messages.push(...input);
        const body = { model, messages, max_tokens: maxTokens + headroom, stream: true };
        if (wantUsage) body.stream_options = { include_usage: true };
        if (tools?.length) body.tools = tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } }));
        if (wantsSchema && mode === 'json_schema') {
          body.response_format = { type: 'json_schema', json_schema: { name: schemaName || 'result', schema, strict: strict !== false } };
        } else if (wantsSchema && mode === 'json_object') {
          body.response_format = { type: 'json_object' };
        }
        try {
          return streamChunks(await post(body, signal));
        } catch (err) {
          if (err.kind !== 'bad_request') throw err;
          const why = String(err.detail || '');
          // A host that rejects one optional feature: step down and ask again.
          if (wantUsage && /stream_options|include_usage/i.test(why)) { wantUsage = false; continue; }
          if (body.response_format && /response_format|json_schema|json_object|json mode|structured/i.test(why)) {
            mode = mode === 'json_schema' ? 'json_object' : 'prompt';
            continue;
          }
          throw err;
        }
      }
    },

    // { text, toolCalls, stopReason, usage, raw }
    async readTurn(stream, onText) {
      let text = '';
      let reasoning = '';
      let refusal = '';
      let finish = null;
      let usage = null;
      const calls = [];
      try {
        for await (const chunk of stream) {
          if (chunk?.error) {
            throw new AIError(kindForHttp(Number(chunk.error.status || chunk.error.http_status) || 0, chunk), 'stream_error');
          }
          if (chunk?.usage) usage = chunk.usage;
          const choice = chunk?.choices?.[0];
          if (!choice) continue;
          const d = choice.delta || choice.message || {};
          if (typeof d.content === 'string' && d.content) { text += d.content; onText?.(d.content); }
          if (typeof d.reasoning_content === 'string') reasoning += d.reasoning_content;
          if (typeof d.refusal === 'string') refusal += d.refusal;
          for (const [i, tc] of (d.tool_calls || []).entries()) {
            const idx = Number.isInteger(tc.index) ? tc.index : i;
            const c = calls[idx] || (calls[idx] = { id: '', name: '', args: '' });
            if (tc.id) c.id = tc.id;
            if (tc.function?.name) c.name += tc.function.name;
            if (typeof tc.function?.arguments === 'string') c.args += tc.function.arguments;
          }
          if (choice.finish_reason) finish = choice.finish_reason;
        }
      } catch (err) {
        throw toAIError(err);
      }
      const toolCalls = calls.filter((c) => c && c.name).map((c, i) => {
        let input = {};
        let invalid = false;
        try { input = c.args.trim() ? JSON.parse(c.args) : {}; } catch { invalid = true; }
        if (!input || typeof input !== 'object' || Array.isArray(input)) { input = {}; invalid = true; }
        return { id: c.id || `call_${i}`, name: c.name, input, invalid, args: c.args };
      });
      const stopReason = refusal || finish === 'content_filter' ? 'refusal'
        : finish === 'length' ? 'max_tokens'
          : toolCalls.length ? 'tool_use' : 'end';
      // No usage from the host: estimate (about 4 characters a token) so cost caps still work.
      const turnUsage = usage
        ? { input_tokens: usage.prompt_tokens || 0, output_tokens: usage.completion_tokens || 0 }
        : { input_tokens: 0, output_tokens: Math.ceil((text.length + reasoning.length + toolCalls.reduce((n, c) => n + c.args.length, 0)) / 4) };
      return {
        text, toolCalls, stopReason, usage: turnUsage, estimated: !usage,
        raw: {
          role: 'assistant',
          content: text || null,
          ...(reasoning && { reasoning_content: reasoning }),
          ...(toolCalls.length && { tool_calls: toolCalls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: c.args || '{}' } })) }),
        },
      };
    },

    addToolRound(input, turn, results) {
      // An unparseable argument string must not be replayed as-is.
      const raw = turn.raw.tool_calls
        ? { ...turn.raw, tool_calls: turn.raw.tool_calls.map((c, i) => (turn.toolCalls[i]?.invalid ? { ...c, function: { ...c.function, arguments: '{}' } } : c)) }
        : turn.raw;
      input.push(raw);
      for (const r of results) input.push({ role: 'tool', tool_call_id: r.id, content: r.content });
    },
  };
}
