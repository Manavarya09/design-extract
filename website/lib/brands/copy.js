// Copy for the /design-system/<brand> pages, built only from measured data:
// titles, descriptions, the quick answers, a CSS snippet and the markdown
// alternate. Pure, so it is tested.

import { pageMeta } from '../seo/meta.js';
import { brandSummary } from './brands.js';

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : null);

// Cut at a word boundary to at most max characters.
export function clip(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '')}.`;
}

export function brandTitle(b) {
  return `${b.name} design system: colors, fonts and tokens`;
}

export function brandDescription(b) {
  const font = b.fonts[0]?.family;
  const bits = [];
  if (b.colors.primary) bits.push(`${b.colors.primary} primary`);
  if (font) bits.push(`${font} type`);
  if (b.typeScale.length) bits.push(`${b.typeScale.length} font sizes`);
  if (b.spacing.length) bits.push('spacing and radii');
  const head = `${b.name}'s design system measured from ${b.host}: ${bits.join(', ')}.`;
  return clip(`${head} Download DTCG, Tailwind and CSS tokens.`, 160);
}

export function brandMeta(b) {
  return pageMeta({
    title: brandTitle(b),
    description: brandDescription(b),
    path: `/design-system/${b.page}`,
    image: `/design-system/${b.page}/opengraph-image`,
    imageAlt: `${b.name} design system: its colors and fonts as measured by designlang.`,
    markdown: `/design-system/${b.page}.md`,
  });
}

const list = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

// Questions people search for, answered from the capture.
export function brandFaq(b) {
  const date = fmtDate(b.generatedAt);
  const when = date ? ` on ${date}` : '';
  const out = [];
  if (b.fonts.length) {
    const [main, ...rest] = b.fonts;
    out.push([
      `What font does ${b.name} use?`,
      `${b.host} sets most of its text in ${main.family} (${main.count.toLocaleString('en-US')} elements)${rest.length ? `, with ${list(rest.slice(0, 3).map((f) => f.family))} alongside it` : ''}. designlang read this from the computed styles of the live page${when}.`,
    ]);
  }
  if (b.colors.roles.length) {
    out.push([
      `What are ${b.name}'s brand colors?`,
      `The brand roles on ${b.host} are ${list(b.colors.roles.map((r) => `${r.role.toLowerCase()} ${r.hex}`))}${b.colors.bg ? `, on a ${b.colors.bg} background` : ''}. The neutrals used most are ${list(b.colors.neutrals.slice(0, 3).map((x) => x.hex))}.`,
    ]);
  }
  out.push([
    `How do I use the ${b.name} design system in my own app?`,
    `Download the DTCG tokens, Tailwind config or CSS variables on this page, or run npx designlang ${b.host} for a fresh read. To theme an existing app, add the shadcn theme or the Tailwind config to it, or run npx designlang ${b.host} --framework shadcn.`,
  ]);
  out.push([
    'Is this the official design system?',
    `No. It is measured from ${b.host}'s public pages${when}, so it shows what the site renders, not ${b.name}'s internal source files. ${b.name} is a trademark of its owner and is not affiliated with designlang.`,
  ]);
  return out;
}

// The core values as CSS custom properties.
export function cssSnippet(b) {
  const lines = [':root {'];
  for (const r of b.colors.roles) lines.push(`  --color-${r.role.toLowerCase()}: ${r.hex};`);
  if (b.colors.bg) lines.push(`  --color-background: ${b.colors.bg};`);
  if (b.colors.text[0]) lines.push(`  --color-text: ${b.colors.text[0]};`);
  b.colors.neutrals.slice(0, 4).forEach((x, i) => lines.push(`  --color-neutral-${i + 1}: ${x.hex};`));
  b.fonts.slice(0, 2).forEach((f, i) => lines.push(`  --font-${i ? 'secondary' : 'primary'}: "${f.family}", ${f.kind === 'mono' ? 'monospace' : f.kind === 'serif' ? 'serif' : 'sans-serif'};`));
  b.radii.filter((r) => r.value < 999).slice(0, 3).forEach((r, i) => lines.push(`  --radius-${['sm', 'md', 'lg'][i]}: ${r.value}px;`));
  lines.push('}');
  return lines.join('\n');
}

// The page as markdown, for /design-system/<brand>.md.
export function brandMarkdown(b, site = 'https://designlang.app') {
  const date = fmtDate(b.generatedAt);
  const md = [];
  md.push(`# ${brandTitle(b)}`, '');
  md.push(`> ${brandSummary(b)}`, '');
  md.push(`Source: https://${b.host}${date ? `, captured ${date}` : ''}. Page: ${site}/design-system/${b.page}`, '');
  if (b.colors.roles.length) {
    md.push('## Colors', '', '| Role | Hex | Uses |', '|---|---|---|');
    for (const r of b.colors.roles) md.push(`| ${r.role} | \`${r.hex}\` | ${r.count ?? ''} |`);
    md.push('');
  }
  if (b.colors.neutrals.length) md.push(`Neutrals: ${b.colors.neutrals.slice(0, 10).map((x) => `\`${x.hex}\``).join(', ')}`, '');
  if (b.colors.backgrounds.length) md.push(`Backgrounds: ${b.colors.backgrounds.slice(0, 8).map((x) => `\`${x}\``).join(', ')}`, '');
  if (b.fonts.length) {
    md.push('## Fonts', '');
    for (const f of b.fonts) md.push(`- ${f.family} (${f.kind}), ${f.count} elements`);
    md.push('');
  }
  if (b.typeScale.length) {
    md.push('## Type scale', '', '| Size | Weight | Line height | Tracking | Used on |', '|---|---|---|---|---|');
    for (const t of b.typeScale) md.push(`| ${t.px}px | ${t.weight} | ${t.lineHeight} | ${t.letterSpacing} | ${t.usedOn} |`);
    md.push('');
  }
  if (b.spacing.length) md.push('## Spacing', '', b.spacing.map((v) => `${v}px`).join(', '), '');
  if (b.radii.length) md.push('## Radii', '', b.radii.map((r) => (r.value >= 999 ? 'pill' : `${r.value}px`)).join(', '), '');
  if (b.motion.durations.length) md.push('## Motion', '', `Feel: ${b.motion.feel || 'n/a'}. Durations: ${b.motion.durations.map((d) => `${d.ms}ms`).join(', ')}.`, '');
  if (b.score) {
    md.push('## Audit', '', `Overall ${b.score.overall}/100 (grade ${b.score.grade}).`, '');
    for (const c of b.score.categories) md.push(`- ${c.name}: ${c.score}/100`);
    md.push('');
  }
  md.push('## CSS variables', '', '```css', cssSnippet(b), '```', '');
  md.push('## Downloads', '');
  for (const d of b.downloads) md.push(`- [${d.label}](${site}${d.href})`);
  md.push('', `Regenerate: \`npx designlang ${b.host}\``, '');
  return md.join('\n');
}
