// Markdown versions of the docs and guides, for the per-page .md alternates
// and llms-full.txt. Blocks are the tuples from lib/marketing/docs.js.

const abs = (text, site) => String(text).replace(/\]\((\/[^)]*)\)/g, `](${site}$1)`);

export function blocksToMarkdown(blocks, site = 'https://designlang.app') {
  const out = [];
  for (const [type, a, c] of blocks) {
    switch (type) {
      case 'p': out.push(abs(a, site), ''); break;
      case 'h2': out.push(`## ${a}`, ''); break;
      case 'h3': out.push(`### ${a}`, ''); break;
      case 'ul': out.push(...a.map((t) => `- ${abs(t, site)}`), ''); break;
      case 'ol': out.push(...a.map((t, i) => `${i + 1}. ${abs(t, site)}`), ''); break;
      case 'code': out.push('```', a, '```', ''); break;
      case 'callout': out.push(`> ${abs(a, site)}`, ''); break;
      case 'table':
        out.push(`| ${a.join(' | ')} |`, `|${a.map(() => '---').join('|')}|`, ...c.map((row) => `| ${row.map((x) => abs(x, site).replace(/\|/g, '\\|')).join(' | ')} |`), '');
        break;
      default: break;
    }
  }
  return out.join('\n');
}

export function guideMarkdown(g, site = 'https://designlang.app') {
  return [
    `# ${g.title}`,
    '',
    `> ${g.definition}`,
    '',
    `Updated ${g.updated}. Page: ${site}/guides/${g.slug}`,
    '',
    '## Steps',
    '',
    ...g.steps.map((s, i) => `${i + 1}. **${s.name}.** ${s.text}`),
    '',
    blocksToMarkdown(g.blocks, site),
    ...(g.faq?.length ? ['## Questions', '', ...g.faq.flatMap(([q, a]) => [`### ${q}`, '', abs(a, site), ''])] : []),
    '## Related',
    '',
    ...g.related.map((r) => `- [${r.label}](${site}${r.href})`),
    '',
  ].join('\n');
}

export function docMarkdown(d, site = 'https://designlang.app') {
  return [`# ${d.title}`, '', `> ${d.summary}`, '', `Page: ${site}/docs/${d.slug}`, '', blocksToMarkdown(d.blocks, site)].join('\n');
}
