// Fakes shared by the kit tests: solid-colour images, a renderer that paints a
// component's background colour, and a streamed Anthropic reply.

import sharp from 'sharp';

export const png = (color, w = 60, h = 30) => sharp({ create: { width: w, height: h, channels: 3, background: color } }).png().toBuffer();

// Draws the component's root background colour, resolving var(--color-x) from the kit's variables.
export function fakeRenderer(vars, { fail = false } = {}) {
  const calls = [];
  return {
    calls,
    async render(job) {
      calls.push(job);
      if (fail) throw new Error('boom');
      const raw = job.defs[job.kind]?.style?.['background-color'] || '#ffffff';
      const m = /^var\((--[a-z0-9-]+)\)$/.exec(raw);
      const hex = m ? vars.find((v) => v.name === m[1])?.value : raw;
      return png(/^#[0-9a-f]{6}/.test(hex) ? hex.slice(0, 7) : '#ffffff', job.box?.w || 60, job.box?.h || 30);
    },
    async close() { this.closed = true; },
  };
}

function sseResponse(events) {
  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    start(c) { for (const e of events) c.enqueue(enc.encode(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`)); c.close(); },
  }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
}

export function textEvents(text, { stop = 'end_turn', usage = { input_tokens: 3000, output_tokens: 1500 } } = {}) {
  const ev = [{ type: 'message_start', message: { usage: { input_tokens: usage.input_tokens, output_tokens: 0 } } }, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }];
  for (const part of text.match(/.{1,40}/gs) || []) ev.push({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: part } });
  ev.push({ type: 'content_block_stop', index: 0 }, { type: 'message_delta', delta: { stop_reason: stop }, usage: { output_tokens: usage.output_tokens } }, { type: 'message_stop' });
  return ev;
}

/** A fetch that answers each Anthropic call with reply(body, n) -> text | { status } | { text, stop, usage }. */
export function fakeAnthropic(reply) {
  const bodies = [];
  const headers = [];
  const fn = async (url, init) => {
    if (url !== 'https://api.anthropic.com/v1/messages') throw new Error(`unexpected request to ${url}`);
    const body = JSON.parse(init.body);
    bodies.push(body);
    headers.push(init.headers);
    const r = await reply(body, bodies.length - 1);
    if (r && typeof r === 'object' && r.status) return new Response('{}', { status: r.status });
    const o = typeof r === 'string' ? { text: r } : r;
    return sseResponse(textEvents(o.text, o));
  };
  fn.bodies = bodies;
  fn.headers = headers;
  return fn;
}
