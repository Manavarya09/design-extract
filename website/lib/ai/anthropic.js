// Anthropic backend (fallback): the Messages API over plain fetch, streaming.
// Pure over an injected fetch so it is testable offline. It implements the
// small backend contract provider.js drives: initInput, open, readTurn,
// addToolRound.

import { createSseParser } from '../assistant/sse.js';
import { AIError, kindForStatus, toAIError } from './errors.js';

export const API_URL = 'https://api.anthropic.com/v1/messages';
const VERSION = '2023-06-01';

async function* streamEvents(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      for (const rec of parser.push(decoder.decode(value, { stream: true }))) {
        try { yield JSON.parse(rec.data); } catch { /* ignore a malformed record */ }
      }
    }
  } finally {
    reader.releaseLock?.();
  }
}

// Every block type is kept as the API sent it (thinking blocks included, with
// their signatures): the assistant turn must be replayed unchanged when tool
// results are sent.
async function readMessage(events, onText) {
  const blocks = [];
  const usage = { input_tokens: 0, output_tokens: 0 };
  let stopReason = null;
  for await (const ev of events) {
    if (ev.type === 'message_start') {
      usage.input_tokens += ev.message?.usage?.input_tokens || 0;
    } else if (ev.type === 'content_block_start') {
      const b = { ...ev.content_block };
      if (b.type === 'text') b.text = b.text || '';
      if (b.type === 'tool_use') { b._json = ''; b.input = {}; }
      if (b.type === 'thinking') { b.thinking = b.thinking || ''; b.signature = b.signature || ''; }
      blocks[ev.index] = b;
    } else if (ev.type === 'content_block_delta') {
      const b = blocks[ev.index];
      const d = ev.delta || {};
      if (!b) continue;
      if (d.type === 'text_delta' && b.type === 'text') { b.text += d.text; onText?.(d.text); }
      else if (d.type === 'input_json_delta' && b.type === 'tool_use') b._json += d.partial_json || '';
      else if (d.type === 'thinking_delta' && b.type === 'thinking') b.thinking += d.thinking || '';
      else if (d.type === 'signature_delta' && b.type === 'thinking') b.signature += d.signature || '';
    } else if (ev.type === 'content_block_stop') {
      const b = blocks[ev.index];
      if (b?.type === 'tool_use') {
        try { b.input = b._json ? JSON.parse(b._json) : {}; } catch { b.input = {}; b._invalid = true; }
      }
    } else if (ev.type === 'message_delta') {
      stopReason = ev.delta?.stop_reason ?? stopReason;
      usage.output_tokens = ev.usage?.output_tokens ?? usage.output_tokens;
    } else if (ev.type === 'error') {
      throw new AIError(ev.error?.type === 'overloaded_error' ? 'overloaded' : 'error', 'upstream_error');
    }
  }
  return { blocks: blocks.filter(Boolean), stopReason, usage };
}

const clean = (blocks) => blocks.map(({ _json, _invalid, ...b }) => b);

const SCHEMA_NOTE = (schema) => `\n\nReply with one JSON object that matches this JSON Schema, and nothing else (no prose, no code fence):\n${JSON.stringify(schema)}`;

export function createAnthropicBackend({ apiKey, fetch: fetchImpl = globalThis.fetch }) {
  return {
    name: 'anthropic',
    initInput: (messages) => messages.map((m) => ({ role: m.role, content: m.content })),

    // Opens one streaming request, or throws an AIError.
    async open({ model, system, input, tools, maxTokens, effort, tier, signal, schema, cacheSystem }) {
      const text = schema ? system + SCHEMA_NOTE(schema) : system;
      const body = {
        model,
        max_tokens: maxTokens,
        system: cacheSystem ? [{ type: 'text', text, cache_control: { type: 'ephemeral' } }] : text,
        messages: input,
        stream: true,
        // The main tier uses the lowest thinking setting Sonnet 5.5 accepts
        // ("disabled" is a 400); the fast tier thinks adaptively at low effort.
        ...(tier === 'fast' ? {} : { thinking: { type: 'between_tools' } }),
        output_config: { effort: effort || 'low' },
      };
      if (tools?.length) body.tools = tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.input_schema }));
      let res;
      try {
        res = await fetchImpl(API_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': VERSION },
          body: JSON.stringify(body),
          signal,
        });
      } catch (err) {
        throw toAIError(err);
      }
      if (!res.ok) {
        await res.body?.cancel?.().catch(() => {});
        throw new AIError(kindForStatus(res.status), `anthropic ${res.status}`, { status: res.status });
      }
      return streamEvents(res.body);
    },

    // { text, toolCalls: [{ id, name, input, invalid }], stopReason, usage, raw }
    async readTurn(events, onText) {
      let turn;
      try { turn = await readMessage(events, onText); } catch (err) { throw toAIError(err); }
      const stop = turn.stopReason;
      const toolCalls = turn.blocks.filter((b) => b.type === 'tool_use')
        .map((b) => ({ id: b.id, name: b.name, input: b.input, invalid: !!b._invalid }));
      return {
        text: turn.blocks.filter((b) => b.type === 'text').map((b) => b.text).join(''),
        toolCalls,
        stopReason: stop === 'tool_use' ? 'tool_use' : stop === 'refusal' ? 'refusal' : stop === 'max_tokens' ? 'max_tokens' : 'end',
        usage: turn.usage,
        raw: clean(turn.blocks),
      };
    },

    addToolRound(input, turn, results) {
      input.push({ role: 'assistant', content: turn.raw });
      input.push({
        role: 'user',
        content: results.map((r) => ({ type: 'tool_result', tool_use_id: r.id, content: r.content, ...(r.isError && { is_error: true }) })),
      });
    },
  };
}
