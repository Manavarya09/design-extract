// Links into the free scan (app.designlang.app/scan). Slop Score's report
// points here for the full list of tells, where they are and their fixes,
// with the site already filled in.

const SCAN = 'https://app.designlang.app/scan';

export function scanHref(site) {
  const s = String(site || '').trim();
  return s ? `${SCAN}?url=${encodeURIComponent(s)}` : SCAN;
}

// The site to fill in from the page's query string. A shared result (?id=)
// takes priority, so a link to a report never starts a new scan's form.
export function prefillFrom(search) {
  let q;
  try { q = new URLSearchParams(search || ''); } catch { return ''; }
  if (q.get('id')) return '';
  return (q.get('url') || '').trim().slice(0, 200);
}
