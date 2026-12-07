// Atom and RSS for a public changelog. Pure string builders.

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// XML 1.0 can't carry most control characters.
function clean(s) {
  return String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
}

const iso = (d) => new Date(d).toISOString();

// Plain-text body for a feed entry: the sentences, then a line per group.
export function entryText(entry) {
  const p = entry.payload || {};
  const lines = (p.sentences || []).map((s) => `- ${s}`);
  if (p.score != null) lines.push(`Drift score ${p.score} of 100, severity ${entry.severity}.`);
  return lines.join('\n');
}

// Small HTML body: swatch pairs rendered as inline-styled boxes, which feed
// readers keep, plus the sentence list.
export function entryHtml(entry) {
  const p = entry.payload || {};
  const sw = (hex) =>
    /^#[0-9a-f]{6}$/.test(hex || '')
      ? `<span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${hex};border:1px solid #ccc;vertical-align:middle"></span> ${hex}`
      : '';
  const colors = (p.color || [])
    .filter((c) => c.from || c.to)
    .slice(0, 8)
    .map((c) => `<p>${esc(c.label)}: ${sw(c.from)}${c.from && c.to ? ' &rarr; ' : ''}${sw(c.to)}</p>`)
    .join('');
  const list = (p.sentences || []).slice(0, 12).map((s) => `<li>${esc(s)}</li>`).join('');
  return `${colors}<ul>${list}</ul>`;
}

function context(log, entries, urls) {
  const sorted = [...entries].sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at));
  const updated = sorted[0]?.occurred_at || log.created_at;
  const entryUrl = (e) => `${urls.page}#e-${e.id}`;
  return { sorted, updated, entryUrl };
}

export function atomFeed(log, entries, urls) {
  const { sorted, updated, entryUrl } = context(log, entries, urls);
  const items = sorted
    .map(
      (e) => `  <entry>
    <id>tag:designlang.app,2026:log/${esc(log.id)}/${esc(e.id)}</id>
    <title>${esc(clean(e.headline))}</title>
    <link rel="alternate" type="text/html" href="${esc(entryUrl(e))}"/>
    <published>${iso(e.occurred_at)}</published>
    <updated>${iso(e.occurred_at)}</updated>
    <category term="${esc(e.severity)}"/>
    <summary type="text">${esc(clean(entryText(e)))}</summary>
    <content type="html">${esc(clean(entryHtml(e)))}</content>
  </entry>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>tag:designlang.app,2026:log/${esc(log.id)}</id>
  <title>${esc(clean(log.title))} design changelog</title>
  <subtitle>Confirmed design changes on ${esc(log.host)}, observed by designlang.</subtitle>
  <link rel="self" type="application/atom+xml" href="${esc(urls.self)}"/>
  <link rel="alternate" type="text/html" href="${esc(urls.page)}"/>
  <updated>${iso(updated)}</updated>
  <generator uri="https://designlang.app">designlang</generator>
${items}
</feed>
`;
}

export function rssFeed(log, entries, urls) {
  const { sorted, updated, entryUrl } = context(log, entries, urls);
  const items = sorted
    .map(
      (e) => `    <item>
      <title>${esc(clean(e.headline))}</title>
      <link>${esc(entryUrl(e))}</link>
      <guid isPermaLink="false">${esc(log.id)}/${esc(e.id)}</guid>
      <pubDate>${new Date(e.occurred_at).toUTCString()}</pubDate>
      <category>${esc(e.severity)}</category>
      <description>${esc(clean(entryHtml(e)))}</description>
    </item>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(clean(log.title))} design changelog</title>
    <link>${esc(urls.page)}</link>
    <description>Confirmed design changes on ${esc(log.host)}, observed by designlang.</description>
    <lastBuildDate>${new Date(updated).toUTCString()}</lastBuildDate>
    <atom:link href="${esc(urls.self)}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}
