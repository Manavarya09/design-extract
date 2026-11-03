// Browser helpers for the public changelog pages. The pages are static; the
// log's ref (a token or a listed slug) is read here, in the browser, from the
// path (/log/<ref>, which Cloudflare serves from /log/view) or from ?r=.

import { API_BASE } from '../api.js';
import { parseRef } from './refs.js';

export function refFromLocation() {
  if (typeof window === 'undefined') return null;
  const m = window.location.pathname.match(/^\/log\/([^/]+)\/?$/);
  const fromPath = m && parseRef(decodeURIComponent(m[1]));
  if (fromPath) return fromPath.value;
  const q = new URLSearchParams(window.location.search).get('r');
  return q && parseRef(q) ? q : null;
}

export const apiUrl = (path) => `${API_BASE}${path}`;
export const feedUrl = (ref, kind = 'feed') =>
  `${API_BASE || window.location.origin}/api/log/${ref}/${kind === 'rss' ? 'rss.xml' : 'feed.xml'}`;
export const badgeUrl = (ref) => `${API_BASE || window.location.origin}/api/log/${ref}/badge.svg`;
export const pageUrlFor = (ref) => `${window.location.origin}/log/${ref}`;

// { status: 'ok', data } | { status: 'missing' } | { status: 'error' }
export async function fetchLog(ref, { before, limit = 30 } = {}) {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (before) qs.set('before', before);
  try {
    const res = await fetch(apiUrl(`/api/log/${ref}?${qs}`));
    if (res.status === 404) return { status: 'missing' };
    if (!res.ok) return { status: 'error' };
    return { status: 'ok', data: await res.json() };
  } catch {
    return { status: 'error' };
  }
}

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setLink(rel, attrs) {
  const sel = `link[rel="${rel}"]${attrs.type ? `[type="${attrs.type}"]` : ''}`;
  let el = document.head.querySelector(sel);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
}

// Title, description, canonical, robots, feed discovery and JSON-LD for the
// loaded log. Googlebot renders JavaScript and reads all of these.
export function applyHead(seo, ref) {
  document.title = seo.title;
  setMeta('name', 'description', seo.description);
  setMeta('name', 'robots', seo.robots);
  setMeta('property', 'og:title', seo.title);
  setMeta('property', 'og:description', seo.description);
  setMeta('property', 'og:url', seo.canonical);
  setMeta('property', 'og:type', 'website');
  setMeta('name', 'twitter:card', 'summary');
  setLink('canonical', { href: seo.canonical });
  setLink('alternate', { type: 'application/atom+xml', title: `${seo.title} (Atom)`, href: feedUrl(ref) });
  setLink('alternate', { type: 'application/rss+xml', title: `${seo.title} (RSS)`, href: feedUrl(ref, 'rss') });
  let ld = document.getElementById('log-jsonld');
  if (!ld) {
    ld = document.createElement('script');
    ld.id = 'log-jsonld';
    ld.type = 'application/ld+json';
    document.head.appendChild(ld);
  }
  ld.textContent = JSON.stringify(seo.jsonLd).replace(/</g, '\\u003c');
}

const DAY = 86400000;
export function ago(date, now = Date.now()) {
  const d = Math.floor((now - new Date(date).getTime()) / DAY);
  if (d < 1) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 60) return `${d} days ago`;
  const m = Math.floor(d / 30.4);
  return m < 24 ? `${m} months ago` : `${Math.floor(d / 365)} years ago`;
}

export const fullDate = (date) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// Bars for the last 12 months: the biggest drift score in each month.
export function monthlyScores(entries, now = new Date()) {
  const months = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`, label: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }), score: 0, n: 0 });
  }
  for (const e of entries) {
    const d = new Date(e.occurred_at);
    const m = months.find((x) => x.key === `${d.getUTCFullYear()}-${d.getUTCMonth()}`);
    if (!m) continue;
    m.n += 1;
    m.score = Math.max(m.score, Number(e.score) || 1);
  }
  return months;
}
