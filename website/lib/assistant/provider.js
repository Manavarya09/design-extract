// Anthropic Messages API over plain fetch, streaming, with a server-side tool
// loop. Pure over an injected fetch so it is testable offline.

import { createSseParser } from './sse.js';
import { MAX_TOOL_ROUNDS } from './config.js';

export const API_URL = 'https://api.anthropic.com/v1/messages';
const VERSION = '2023-06-01';

// Opens one streaming request. { ok: true, events } or { ok: false, status, kind }.
// kind: 'auth' (key rejected), 'rate' (provider 429), 'overloaded', 'bad_request', 'error'.
export async function openUpstream({ fetchImpl, apiKey, body, signal }) {
  let res;
  try {
    res = await fetchImpl(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': VERSION },
      body: JSON.stringify({ ...body, stream: true }),
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') return { ok: false, status: 499, kind: 'aborted' };
    return { ok: false, status: 0, kind: 'error' };
  }
  if (!res.ok) {
    await res.body?.cancel?.().catch(() => {});
    const kind = res.status === 401 || res.status === 403 ? 'auth'
      : res.status === 429 ? 'rate'
        : res.status === 529 || res.status === 503 ? 'overloaded'
          : res.status === 400 || res.status === 413 || res.status === 422 ? 'bad_request' : 'error';
    return { ok: false, status: res.status, kind };
  }
  return { ok: true, events: streamEvents(res.body) };
}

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

// Read one streamed message into content blocks. Every block type is kept as
// the API sent it (thinking blocks included, with their signatures), because
// the assistant turn must be replayed unchanged when tool results are sent.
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
      const e = new Error('upstream_error');
      e.upstream = ev.error?.type || 'error';
      throw e;
    }
  }
  return { blocks: blocks.filter(Boolean), stopReason, usage };
}

const clean = (blocks) => blocks.map(({ _json, _invalid, ...b }) => b);

// Run the conversation to a final answer. `first` is an already-opened stream
// for the first request. emit() receives { type: 'text' | 'tool' | 'notice', ... }.
export async function runConversation({ fetchImpl, apiKey, body, first, toolbox, signal, emit }) {
  const messages = [...body.messages];
  const totals = { input_tokens: 0, output_tokens: 0 };
  let text = '';
  let current = first;
  let stopReason = null;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    if (!current) {
      current = await openUpstream({ fetchImpl, apiKey, body: { ...body, messages }, signal });
      if (!current.ok) {
        const e = new Error('upstream_failed');
        e.upstream = current.kind;
        throw e;
      }
    }
    const turn = await readMessage(current.events, (t) => { text += t; emit({ type: 'text', text: t }); });
    current = null;
    totals.input_tokens += turn.usage.input_tokens;
    totals.output_tokens += turn.usage.output_tokens;
    stopReason = turn.stopReason;

    const uses = turn.blocks.filter((b) => b.type === 'tool_use');
    if (stopReason !== 'tool_use' || !uses.length) break;
    messages.push({ role: 'assistant', content: clean(turn.blocks) });
    const results = [];
    for (const u of uses) {
      emit({ type: 'tool', name: String(u.name).slice(0, 40) });
      const r = u._invalid
        ? { content: JSON.stringify({ error: 'The tool input was not valid JSON.' }), isError: true }
        : await toolbox.run(u.name, u.input);
      results.push({ type: 'tool_result', tool_use_id: u.id, content: r.content, ...(r.isError && { is_error: true }) });
    }
    messages.push({ role: 'user', content: results });
    if (round === MAX_TOOL_ROUNDS - 1) stopReason = 'tool_rounds';
  }

  if (stopReason === 'refusal') emit({ type: 'notice', text: 'The model declined to answer that. Try rephrasing the question.' });
  else if (stopReason === 'max_tokens') emit({ type: 'notice', text: 'The answer was cut off. Ask me to continue.' });
  else if (stopReason === 'tool_rounds') emit({ type: 'notice', text: 'That took too many lookups. Try a narrower question.' });
  return { text, usage: totals, stopReason };
}
