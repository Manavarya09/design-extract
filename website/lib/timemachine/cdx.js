// Wayback CDX: build the query, parse the answer, pick which captures to read.
// Pure: no network, no clock, so cdx tests run on fixtures.
//
// CDX server API (github.com/internetarchive/wayback, wayback-cdx-server):
//   /cdx/search/cdx?url=<url>&output=json&fl=<fields>&filter=<field:regex>
//     &collapse=timestamp:6&from=<yyyy>&to=<yyyy>&limit=<n>
// With output=json the first row is the field names. An empty result is an
// empty body or []. collapse=timestamp:6 keeps one capture per month.

export const CDX_ENDPOINT = 'https://web.archive.org/cdx/search/cdx';
export const MAX_CAPTURES = 20;
export const MIN_CAPTURES = 2;
const FIELDS = ['timestamp', 'original', 'statuscode', 'mimetype', 'digest'];

// The page to look up, as { host, path, url }: https, no port, no fragment, no
// userinfo. A bare host is accepted. Returns null when it is not a web URL.
export function normalizeTarget(raw) {
  let s = String(raw || '').trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s}`;
  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || !host.includes('.')) return null;
  const path = u.pathname || '/';
  return { host, path, url: `https://${host}${path}${u.search}` };
}

export function bareHost(host) {
  return String(host || '').replace(/^www\./, '');
}

// The CDX request for a page's captures. Only status 200 HTML.
export function buildCdxUrl(target, { from, to, limit = 1500 } = {}) {
  const t = typeof target === 'string' ? normalizeTarget(target) : target;
  if (!t) throw new Error('not a web address');
  const q = new URLSearchParams();
  q.set('url', `${bareHost(t.host)}${t.path}`);
  q.set('output', 'json');
  q.set('fl', FIELDS.join(','));
  q.append('filter', 'statuscode:200');
  q.append('filter', 'mimetype:text/html');
  q.set('collapse', 'timestamp:6');
  if (from) q.set('from', String(from));
  if (to) q.set('to', String(to));
  q.set('limit', String(limit));
  return `${CDX_ENDPOINT}?${q.toString()}`;
}

// 14 digits, as the archive writes them: yyyymmddhhmmss.
export function parseTimestamp(ts) {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(String(ts || ''));
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m.map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date;
}

// A recorded address without the default port the CDX adds ("http://x.com:80/").
export function cleanOriginal(original) {
  try {
    const u = new URL(original);
    if ((u.protocol === 'http:' && u.port === '80') || (u.protocol === 'https:' && u.port === '443')) u.port = '';
    u.hash = '';
    return u.toString();
  } catch {
    return null;
  }
}

// Rows -> [{ ts, date, year, quarter, original, digest }], oldest first, only
// usable captures. Accepts the parsed JSON, or the text of the response.
export function parseCdx(input) {
  let rows = input;
  if (typeof input === 'string') {
    const text = input.trim();
    if (!text) return [];
    try { rows = JSON.parse(text); } catch { return []; }
  }
  if (!Array.isArray(rows) || rows.length < 2) return [];
  const head = rows[0];
  if (!Array.isArray(head)) return [];
  const idx = Object.fromEntries(head.map((name, i) => [name, i]));
  if (idx.timestamp == null || idx.original == null) return [];
  const out = [];
  const seen = new Set();
  for (const row of rows.slice(1)) {
    if (!Array.isArray(row)) continue;
    const ts = row[idx.timestamp];
    const status = idx.statuscode != null ? String(row[idx.statuscode]) : '200';
    const mime = idx.mimetype != null ? String(row[idx.mimetype] || '') : 'text/html';
    if (status !== '200' || !/html/i.test(mime)) continue;
    const date = parseTimestamp(ts);
    const original = cleanOriginal(row[idx.original]);
    if (!date || !original || seen.has(ts)) continue;
    seen.add(ts);
    out.push({
      ts: String(ts),
      date: date.toISOString().slice(0, 10),
      year: date.getUTCFullYear(),
      quarter: Math.floor(date.getUTCMonth() / 3),
      month: date.getUTCMonth(),
      original,
      digest: idx.digest != null ? String(row[idx.digest] || '') : '',
      at: date.getTime(),
    });
  }
  return out.sort((a, b) => a.at - b.at);
}

const BUCKETS = {
  quarter: (c) => c.year * 4 + c.quarter,
  half: (c) => c.year * 2 + (c.month < 6 ? 0 : 1),
  year: (c) => c.year,
};
const BUCKET_ORDER = ['quarter', 'half', 'year'];

// The capture nearest the middle of its bucket. Of equally near ones the one
// whose page differs from the last pick, so a run of identical pages does not
// use up a slot. `prevDigest` is the digest of the previous pick.
function pickFromBucket(items, key, prevDigest) {
  const first = items[0].at;
  const last = items[items.length - 1].at;
  const mid = (first + last) / 2;
  let best = null;
  for (const c of items) {
    const score = Math.abs(c.at - mid) + (c.digest && c.digest === prevDigest ? 1e12 : 0);
    if (!best || score < best.score) best = { c, score };
  }
  return best.c;
}

function bucketed(captures, kind) {
  const key = BUCKETS[kind];
  const map = new Map();
  for (const c of captures) {
    const k = key(c);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(c);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([k, items]) => ({ k, items }));
}

// Evenly thin a list to n, always keeping the first and the last.
function thin(list, n) {
  if (list.length <= n) return list;
  const out = [];
  for (let i = 0; i < n; i++) out.push(list[Math.round((i * (list.length - 1)) / (n - 1))]);
  return out.filter((c, i) => out.indexOf(c) === i);
}

/**
 * Choose which captures to read.
 *   cadence 'auto'     the finest of quarter, half-year, year that fits in `max`
 *   cadence 'quarter' | 'half' | 'year'   that grain, thinned evenly to `max`
 * Returns { picks, cadence, available }. Picks are oldest first, at most one
 * per bucket, and the first and last of the archive's span are kept when
 * thinning. Fewer than MIN_CAPTURES usable captures gives an empty list.
 */
export function sampleCaptures(captures, { max = 12, cadence = 'auto', from, to } = {}) {
  const limit = Math.max(MIN_CAPTURES, Math.min(MAX_CAPTURES, Math.floor(Number(max)) || 12));
  let list = (captures || []).filter((c) => c && c.at != null);
  if (from) list = list.filter((c) => c.year >= Number(from));
  if (to) list = list.filter((c) => c.year <= Number(to));
  if (list.length < MIN_CAPTURES) return { picks: [], cadence: null, available: list.length };

  const order = cadence === 'auto' || !BUCKETS[cadence] ? BUCKET_ORDER : [cadence];
  let chosen = order[order.length - 1];
  if (order.length > 1) {
    chosen = order.find((kind) => bucketed(list, kind).length <= limit) || 'year';
  } else {
    chosen = order[0];
  }

  const picks = [];
  let prevDigest = '';
  for (const { k, items } of bucketed(list, chosen)) {
    const c = pickFromBucket(items, k, prevDigest);
    picks.push(c);
    prevDigest = c.digest;
  }
  const thinned = thin(picks, limit);
  return { picks: thinned.length >= MIN_CAPTURES ? thinned : [], cadence: chosen, available: list.length };
}
