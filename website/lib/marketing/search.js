// Client-side search over the help center, the feature pages and the CLI
// reference. The index is built on the server at build time and shipped as
// JSON; matching runs in the browser. Pure, so it is tested.

const strip = (s) => String(s || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, '');

function blockText(blocks) {
  const out = [];
  for (const [type, a, b] of blocks) {
    if (type === 'ul' || type === 'ol') out.push(...a);
    else if (type === 'table') out.push(...a, ...b.flat());
    else if (type === 'code') out.push(a);
    else out.push(a);
  }
  return strip(out.join(' '));
}

/**
 * @param {{docs: object[], features: object[], comparisons: object[], cli: object, external?: object[]}} src
 * @returns {{title: string, href: string, group: string, summary: string, text: string}[]}
 */
export function buildIndex({ docs, features, comparisons = [], cli, external = [] }) {
  const index = [];
  for (const d of docs) {
    index.push({ title: d.title, href: `/docs/${d.slug}`, group: 'Docs', summary: d.summary, text: blockText(d.blocks) });
  }
  for (const e of external) index.push({ title: e.title, href: e.href, group: 'Docs', summary: e.summary, text: '' });
  if (cli) {
    for (const c of [cli.root, ...cli.commands]) {
      const root = c === cli.root;
      const name = root ? 'designlang <url>' : `designlang ${c.name}`;
      index.push({
        title: name,
        href: `/docs/cli-reference#${root ? 'extract' : c.name}`,
        group: 'CLI',
        summary: c.description,
        text: c.options.map((o) => `${o.flags} ${o.description}`).join(' '),
      });
    }
  }
  for (const f of features) {
    index.push({
      title: f.name, href: `/features/${f.slug}`, group: 'Features', summary: f.summary,
      text: [f.lede, ...f.how.flat(), ...f.uses.flat(), ...f.faq.flat()].join(' '),
    });
  }
  for (const c of comparisons) {
    index.push({ title: `designlang vs ${c.name}`, href: `/compare/${c.slug}`, group: 'Compare', summary: c.description, text: c.rows.flat().join(' ') });
  }
  return index;
}

const tokens = (q) => String(q || '').toLowerCase().split(/[^a-z0-9.#_-]+/).filter(Boolean);

function score(entry, words) {
  const title = entry.title.toLowerCase();
  const summary = entry.summary.toLowerCase();
  const text = entry.text.toLowerCase();
  let total = 0;
  for (const w of words) {
    let s = 0;
    if (title.includes(w)) s += 10 + (title.startsWith(w) || title.includes(` ${w}`) ? 5 : 0);
    if (summary.includes(w)) s += 4;
    if (text.includes(w)) s += 1;
    if (!s) return 0;            // every word has to match somewhere
    total += s;
  }
  return total;
}

export function search(index, query, limit = 8) {
  const words = tokens(query);
  if (!words.length) return [];
  return index
    .map((e) => ({ e, s: score(e, words) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.e.title.localeCompare(b.e.title))
    .slice(0, limit)
    .map((x) => x.e);
}
