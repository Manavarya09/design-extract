// OpenAI backend (default): the official `openai` package, Responses API,
// streaming, function tools, strict JSON-schema output. Requests are
// stateless (store: false) and the output items of a tool turn are replayed
// as input, with encrypted reasoning carried along for reasoning models.
//
// `client` can be injected (tests pass a fake with responses.create).

import OpenAI from 'openai';
import { AIError, toAIError } from './errors.js';

const REASONING_MODEL = /^(gpt-5|gpt-6|o\d)/i;

export function createOpenAIBackend({ apiKey, client, fetch: fetchImpl, env = {} }) {
  const sdk = client || new OpenAI({ apiKey, maxRetries: 1, ...(fetchImpl && { fetch: fetchImpl }) });
  const reasoningOn = (model) => REASONING_MODEL.test(model) && String(env.OPENAI_REASONING || '').toLowerCase() !== 'off';

  return {
    name: 'openai',
    initInput: (messages) => messages.map((m) => ({ role: m.role, content: m.content })),

    // Opens one streaming request, or throws an AIError.
    async open({ model, system, input, tools, maxTokens, effort, signal, schema, schemaName, strict }) {
      const body = {
        model,
        instructions: system,
        input,
        max_output_tokens: maxTokens,
        stream: true,
        store: false,
      };
      if (tools?.length) {
        body.tools = tools.map((t) => ({ type: 'function', name: t.name, description: t.description, parameters: t.input_schema, strict: false }));
      }
      if (schema) body.text = { format: { type: 'json_schema', name: schemaName || 'result', schema, strict: strict !== false } };
      const withReasoning = reasoningOn(model);
      if (withReasoning) {
        body.reasoning = { effort: effort || 'low' };
        body.include = ['reasoning.encrypted_content'];
      }
      try {
        return await sdk.responses.create(body, { signal });
      } catch (err) {
        // A model that does not take reasoning parameters: retry once without them.
        if (withReasoning && err?.status === 400 && /reasoning|include/i.test(String(err?.message))) {
          const { reasoning, include, ...plain } = body;
          try { return await sdk.responses.create(plain, { signal }); } catch (err2) { throw toAIError(err2); }
        }
        throw toAIError(err);
      }
    },

    // { text, toolCalls, stopReason, usage, raw }
    async readTurn(stream, onText) {
      let text = '';
      let refusal = '';
      let usage = { input_tokens: 0, output_tokens: 0 };
      let incomplete = null;
      const items = [];
      try {
        for await (const ev of stream) {
          if (ev.type === 'response.output_text.delta') {
            text += ev.delta || '';
            if (ev.delta) onText?.(ev.delta);
          } else if (ev.type === 'response.refusal.delta') {
            refusal += ev.delta || '';
          } else if (ev.type === 'response.output_item.done') {
            if (ev.item) items.push(ev.item);
          } else if (ev.type === 'response.completed' || ev.type === 'response.incomplete') {
            const r = ev.response || {};
            usage = { input_tokens: r.usage?.input_tokens || 0, output_tokens: r.usage?.output_tokens || 0 };
            incomplete = r.incomplete_details?.reason || (ev.type === 'response.incomplete' ? 'unknown' : null);
          } else if (ev.type === 'response.failed') {
            const code = ev.response?.error?.code;
            throw new AIError(code === 'rate_limit_exceeded' ? 'rate' : code === 'insufficient_quota' ? 'quota' : code === 'server_error' ? 'overloaded' : 'error', 'response_failed');
          } else if (ev.type === 'error') {
            throw new AIError(ev.code === 'rate_limit_exceeded' ? 'rate' : 'error', 'stream_error');
          }
        }
      } catch (err) {
        throw toAIError(err);
      }
      // A refusal can also arrive only as a content part of the finished message.
      for (const it of items) {
        if (it.type !== 'message') continue;
        for (const part of it.content || []) if (part.type === 'refusal' && !refusal) refusal = part.refusal || 'refused';
      }
      const toolCalls = items.filter((it) => it.type === 'function_call').map((it) => {
        let input = {};
        let invalid = false;
        try { input = it.arguments ? JSON.parse(it.arguments) : {}; } catch { invalid = true; }
        return { id: it.call_id, name: it.name, input, invalid };
      });
      const stopReason = refusal || incomplete === 'content_filter' ? 'refusal'
        : incomplete === 'max_output_tokens' ? 'max_tokens'
          : toolCalls.length ? 'tool_use' : 'end';
      return { text, toolCalls, stopReason, usage, raw: items };
    },

    addToolRound(input, turn, results) {
      input.push(...turn.raw);
      for (const r of results) input.push({ type: 'function_call_output', call_id: r.id, output: r.content });
    },
  };
}
