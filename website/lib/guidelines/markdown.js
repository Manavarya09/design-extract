// The document as Markdown. Citation chips become the measured value in code
// ticks, and each chapter ends with the facts it cites.

import { chapterNumber } from './chapters.js';
import { MARKER, plainText } from './validate.js';

const clean = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim();

export function toMarkdown(doc, { brand = null, title = null } = {}) {
  const L = doc.ledger;
  const value = (text) => plainText(text, L).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  // Wrap each substituted value in code ticks.
  const withTicks = (text) => String(text).replace(MARKER, (_, id) => {
    const f = L.facts[id.toLowerCase()];
    return f ? `\`${f.text}\`` : '';
  });
  const name = brand?.name ? clean(brand.name) : null;
  const lines = [`# ${title || `Brand guidelines${doc.host ? `: ${doc.host}` : ''}`}`, ''];
  lines.push(`> Every value in this document was measured from the live site${doc.capturedAt ? ` on ${String(doc.capturedAt).slice(0, 10)}` : ''}. Values appear in code ticks; the sources are listed under each chapter.`, '');
  lines.push('## Contents', '');
  for (const c of doc.chapters) if (c.blocks.length || c.note) lines.push(`- ${chapterNumber(doc, c.id)} ${c.title}`);
  lines.push('');

  for (const c of doc.chapters) {
    if (!c.blocks.length && !c.note) continue;
    lines.push(`## ${chapterNumber(doc, c.id)} ${c.title}`, '');
    if (!c.blocks.length) { lines.push(`_${c.note}_`, ''); continue; }
    const cited = new Set();
    let list = false;
    for (const b of c.blocks) {
      const text = withTicks(b.text);
      for (const id of b.cites || []) cited.add(id);
      if (b.kind === 'rule') { lines.push(`- ${text}`); list = true; continue; }
      if (list) { lines.push(''); list = false; }
      if (b.kind === 'lead') lines.push(`**${text}**`, '');
      else if (b.kind === 'do') lines.push(`- **Do:** ${text}`);
      else if (b.kind === 'dont') lines.push(`- **Don’t:** ${text}`);
      else lines.push(text, '');
    }
    if (list || c.status === 'rules') lines.push('');
    const sources = [...cited].filter((id) => L.facts[id]).map((id) => `\`${id}\` ${clean(L.facts[id].label)}: ${clean(value(`{{${id}}}`))}`);
    if (sources.length) lines.push('<details><summary>Sources</summary>', '', ...sources.map((s) => `- ${s}`), '', '</details>', '');
  }
  if (name || brand?.footer) lines.push('---', '', [name && `Prepared by ${name}`, brand?.footer && clean(brand.footer)].filter(Boolean).join(' · '), '');
  else lines.push('---', '', 'Made with designlang', '');
  if (brand?.show_credit && name) lines.push('Made with designlang', '');
  return lines.join('\n');
}
