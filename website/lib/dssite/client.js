// Browser helpers for the public docs pages. The pages are static; the site's
// ref (a token or a slug under a verified domain) is read here, in the
// browser, from the path (/ds/<ref>/<page>, which Cloudflare serves from
// /ds/view) or from ?r= and ?p=.

import { API_BASE } from '../api.js';
import { isPageId, parseRef } from './refs.js';

export function locate() {
  if (typeof window === 'undefined') return { ref: null, page: 'overview', v: null };
  const q = new URLSearchParams(window.location.search);
  const m = window.location.pathname.match(/^\/ds\/([^/]+)(?:\/([^/]+))?\/?$/);
  const fromPath = m && m[1] !== 'view' && parseRef(decodeURIComponent(m[1]));
  const ref = fromPath ? fromPath.value : (q.get('r') && parseRef(q.get('r')) ? q.get('r') : null);
  const rawPage = fromPath ? m[2] : q.get('p');
  const v = Number(q.get('v'));
  return { ref, page: rawPage && isPageId(rawPage) ? rawPage : 'overview', v: Number.isInteger(v) && v > 0 ? v : null };
}

// The address of a page of this site. Keeps the chosen version unless told not to.
export function pageHref(ref, page, v) {
  return `/ds/${ref}${page === 'overview' ? '' : `/${page}`}${v ? `?v=${v}` : ''}`;
}

const keyFor = (ref) => `ds-access:${ref}`;
export function savedAccess(ref) {
  try { return window.sessionStorage.getItem(keyFor(ref)); } catch { return null; }
}
export function saveAccess(ref, token) {
  try {
    if (token) window.sessionStorage.setItem(keyFor(ref), token); else window.sessionStorage.removeItem(keyFor(ref));
  } catch { /* storage can be blocked */ }
}

const headers = (ref) => {
  const t = savedAccess(ref);
  return t ? { 'x-ds-access': t } : {};
};

// { status: 'ok', data } | { status: 'missing' } | { status: 'error' }
export async function fetchSite(ref, v) {
  try {
    const res = await fetch(`${API_BASE}/api/ds/${ref}${v ? `?v=${v}` : ''}`, { headers: headers(ref) });
    if (res.status === 404) return { status: 'missing' };
    if (!res.ok) return { status: 'error' };
    return { status: 'ok', data: await res.json() };
  } catch {
    return { status: 'error' };
  }
}

// { ok: true } or { ok: false, error, locked }
export async function submitPassword(ref, password) {
  try {
    const res = await fetch(`${API_BASE}/api/ds/${ref}/unlock`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.access) { saveAccess(ref, body.access); return { ok: true }; }
    return { ok: false, error: body.error || 'That did not work. Try again.', locked: res.status === 429 };
  } catch {
    return { ok: false, error: 'Could not reach designlang. Check your connection and try again.' };
  }
}

export async function fetchFiles(ref, v) {
  const res = await fetch(`${API_BASE}/api/ds/${ref}/files${v ? `?v=${v}` : ''}`, { headers: headers(ref) });
  if (!res.ok) throw new Error('files');
  return (await res.json()).files;
}

function setMeta(name, content) {
  let el = document.head.querySelector(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

// Title, description and robots from the API. Anything not listed and verified
// stays noindex, and a missing page is never indexed.
export function applyHead({ title, description, robots, canonical }) {
  document.title = title;
  setMeta('description', description);
  setMeta('robots', robots);
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', canonical);
}
