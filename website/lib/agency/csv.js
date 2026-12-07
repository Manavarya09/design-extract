// URLs for a bulk run: pasted one per line, or a CSV file. A header row is
// skipped, a column named url/website/site/domain/link is used when there is
// one (else the first column), and quoted fields work. Pure, so it is tested
// on its own; the network checks happen later in the route.

export const MAX_BULK_URLS = 100;

export function parseCsvRows(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  const s = String(text || '').replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === ',' || ch === ';' || ch === '\t') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== '')) rows.push(row);
  return rows;
}

const URL_HEADERS = /^(url|urls|website|site|domain|link|page|address)$/i;

// { urls, duplicates, truncated, errors } where errors name the row.
export function parseUrlList(text, { max = MAX_BULK_URLS } = {}) {
  const rows = parseCsvRows(text);
  let col = 0;
  if (rows.length) {
    const idx = rows[0].findIndex((f) => URL_HEADERS.test(f.trim()));
    if (idx >= 0) { col = idx; rows.shift(); }
  }
  const urls = [], errors = [];
  const seen = new Set();
  let duplicates = 0, truncated = false;
  rows.forEach((r, i) => {
    const raw = (r[col] ?? '').trim();
    if (!raw) return;
    if (/\s/.test(raw) || raw.length > 2048) { errors.push({ row: i + 1, value: raw.slice(0, 80), error: 'Not a URL.' }); return; }
    const key = raw.toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (seen.has(key)) { duplicates++; return; }
    seen.add(key);
    if (urls.length >= max) { truncated = true; return; }
    urls.push(raw);
  });
  return { urls, duplicates, truncated, errors };
}
