// The public site talks about the open-source CLI only. These helpers drop any
// paragraph, list item, table row or FAQ that mentions the hosted product,
// and any heading left with nothing under it. Everything is free; the name
// PAID is historical and means "hosted".

export const PAID = /designlang Cloud|\bCloud\b|\bPro\b|\bTeam plan|\bAgency\b|pricing|\bcredits?\b|\$\d|\bmonitor|Brand Guard|[Rr]e-theme|\b[Rr]etheme|sign in|signed in|sign-in|\baccounts?\b|dlk_|dla_|dlx_|\bVault\b|Time Machine|Deep Crawl|Competitor Watch|Competitor intel|\/watch|\/connect|\/intel|(?<!app\.designlang\.app)\/guard|(?<!app\.designlang\.app)\/projects|\/dashboard|designlang\.app\/(api|account)/;

const mentions = (v) => PAID.test(typeof v === 'string' ? v : JSON.stringify(v));

// Help-center style blocks: ['p', text], ['h2', text], ['ul', [text...]] ...
export function publicBlocks(blocks = []) {
  const kept = [];
  for (const b of blocks) {
    if (!Array.isArray(b)) { if (!mentions(b)) kept.push(b); continue; }
    const [kind, body, ...rest] = b;
    if ((kind === 'ul' || kind === 'ol') && Array.isArray(body)) {
      const items = body.filter((t) => !mentions(t));
      if (items.length) kept.push([kind, items, ...rest]);
    } else if (kind === 'table' && Array.isArray(rest[0])) {
      const rows = rest[0].filter((r) => !mentions(r));
      if (rows.length && !mentions(body)) kept.push([kind, body, rows]);
    } else if (!mentions(b)) {
      kept.push(b);
    }
  }
  // A heading followed by another heading, or by nothing, has lost its section.
  return kept.filter((b, i) => {
    if (!Array.isArray(b) || !/^h[23]$/.test(b[0])) return true;
    const next = kept[i + 1];
    return next && !(Array.isArray(next) && /^h[23]$/.test(next[0]) && next[0] <= b[0]);
  });
}

export const publicRows = (rows = []) => rows.filter((r) => !mentions(r));
export const publicFaq = (faq = []) => faq.filter((f) => !mentions(f));
export const isPublicText = (t) => !mentions(t);
