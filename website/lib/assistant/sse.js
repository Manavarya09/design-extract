// Server-sent events, both directions. The server writes one JSON object per
// `data:` line; the browser (and the Anthropic stream reader) parse them back.

export function sseEvent(obj) {
  return `data: ${JSON.stringify(obj)}\n\n`;
}

// Incremental parser: feed text chunks, get complete { event?, data } records.
export function createSseParser() {
  let buffer = '';
  return {
    push(chunk) {
      buffer += chunk;
      const out = [];
      let i;
      while ((i = buffer.search(/\r?\n\r?\n/)) !== -1) {
        const block = buffer.slice(0, i);
        buffer = buffer.slice(i).replace(/^\r?\n\r?\n/, '');
        let event = null;
        const data = [];
        for (const line of block.split(/\r?\n/)) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
        }
        if (data.length) out.push({ event, data: data.join('\n') });
      }
      return out;
    },
  };
}

// Parsed JSON events from a fetch Response body.
export async function* readJsonEvents(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      for (const rec of parser.push(decoder.decode(value, { stream: true }))) {
        try { yield JSON.parse(rec.data); } catch { /* skip a malformed record */ }
      }
    }
  } finally {
    reader.releaseLock?.();
  }
}
