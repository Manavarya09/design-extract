// A small, safe markdown reader for assistant messages. It returns plain data
// (blocks and inline runs) that React renders as elements; nothing is ever
// turned into HTML, so message text cannot inject markup.

// Blocks: { type: 'code', lang, code } | { type: 'p' | 'h', inline } | { type: 'ul' | 'ol', items: inline[] }
// inline: [{ t: 'text' | 'code' | 'b', v }]
export function parseInline(text) {
  const out = [];
  const re = /`([^`\n]+)`|\*\*([^*\n]+)\*\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    out.push(m[1] != null ? { t: 'code', v: m[1] } : { t: 'b', v: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

function parseProse(text) {
  const blocks = [];
  let list = null;
  let para = [];
  const flushPara = () => { if (para.length) blocks.push({ type: 'p', inline: parseInline(para.join(' ')) }); para = []; };
  const flushList = () => { if (list) blocks.push(list); list = null; };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    const num = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const head = /^#{1,4}\s+(.*)$/.exec(line);
    if (bullet || num) {
      flushPara();
      const type = bullet ? 'ul' : 'ol';
      if (!list || list.type !== type) { flushList(); list = { type, items: [] }; }
      list.items.push(parseInline((bullet || num)[1]));
    } else if (head) {
      flushPara(); flushList();
      blocks.push({ type: 'h', inline: parseInline(head[1]) });
    } else if (!line.trim()) {
      flushPara(); flushList();
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara(); flushList();
  return blocks;
}

// An unclosed fence (the answer is still streaming) is treated as code so far.
export function parseBlocks(text) {
  const src = String(text || '');
  const blocks = [];
  const re = /```([A-Za-z0-9_+-]*)[^\n]*\n([\s\S]*?)(?:```|$)/g;
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    blocks.push(...parseProse(src.slice(last, m.index)));
    blocks.push({ type: 'code', lang: m[1].toLowerCase(), code: m[2].replace(/\n$/, '') });
    last = m.index + m[0].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  blocks.push(...parseProse(src.slice(last)));
  return blocks;
}
