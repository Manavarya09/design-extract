// Where the browser keeps the Supabase session. On designlang.app and
// app.designlang.app it is a cookie scoped to .designlang.app (Secure,
// SameSite=Lax), so signing in on one host signs you in on the other. On
// localhost and previews it stays in localStorage, the Supabase default.
//
// A session (two tokens and the user record) can pass the ~4 KB a cookie may
// hold, so values are split across numbered cookies: name.0, name.1, ...
// Sessions saved in localStorage before the switch are moved into the cookie
// the first time they are read, so nobody is signed out by the change.

export const COOKIE_DOMAIN = '.designlang.app';
export const CHUNK_SIZE = 3000;          // characters of encoded value per cookie
export const MAX_AGE = 400 * 24 * 3600;  // the most a browser keeps a cookie

// '.designlang.app' for the apex and every subdomain, else null (localhost,
// *.workers.dev, an IP address).
export function cookieDomainFor(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/\.$/, '');
  if (h === 'designlang.app' || h.endsWith('.designlang.app')) return COOKIE_DOMAIN;
  return null;
}

// Split an encoded string into pieces of at most `size`, never through a %XX escape.
export function splitEncoded(encoded, size = CHUNK_SIZE) {
  const out = [];
  let i = 0;
  while (i < encoded.length) {
    let end = Math.min(i + size, encoded.length);
    if (end < encoded.length) {
      const pct = encoded.lastIndexOf('%', end - 1);
      if (pct > i && pct > end - 3) end = pct;
    }
    out.push(encoded.slice(i, end));
    i = end;
  }
  return out;
}

export function parseCookies(header) {
  const jar = new Map();
  for (const part of String(header || '').split(';')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (name && !jar.has(name)) jar.set(name, part.slice(eq + 1).trim());
  }
  return jar;
}

export function cookieAttributes({ domain, maxAge = MAX_AGE }) {
  return `; Domain=${domain}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure`;
}

/**
 * A Supabase auth storage ({ getItem, setItem, removeItem }) over cookies.
 *   doc     anything with a document.cookie-like `cookie` property
 *   legacy  the old localStorage, read once to move a session over (optional)
 */
export function createCookieStorage({ domain = COOKIE_DOMAIN, doc, legacy = null } = {}) {
  const write = (name, value, maxAge) => { doc.cookie = `${name}=${value}${cookieAttributes({ domain, maxAge })}`; };
  const chunkNames = (key, jar) => {
    const names = [];
    for (let n = 0; jar.has(`${key}.${n}`); n += 1) names.push(`${key}.${n}`);
    return names;
  };

  const readCookie = (key) => {
    const jar = parseCookies(doc.cookie);
    const names = chunkNames(key, jar);
    if (!names.length) return null;
    try { return decodeURIComponent(names.map((n) => jar.get(n)).join('')); } catch { return null; }
  };

  const store = {
    getItem(key) {
      const value = readCookie(key);
      if (value !== null) return value;
      if (!legacy) return null;
      let old = null;
      try { old = legacy.getItem(key); } catch { return null; }
      if (old === null || old === undefined) return null;
      store.setItem(key, old);
      try { legacy.removeItem(key); } catch { /* private window */ }
      return old;
    },
    setItem(key, value) {
      const before = chunkNames(key, parseCookies(doc.cookie));
      const parts = splitEncoded(encodeURIComponent(String(value)));
      parts.forEach((part, n) => write(`${key}.${n}`, part));
      for (const name of before.slice(parts.length)) write(name, '', 0);
    },
    removeItem(key) {
      for (const name of chunkNames(key, parseCookies(doc.cookie))) write(name, '', 0);
      try { legacy?.removeItem(key); } catch { /* private window */ }
    },
  };
  return store;
}

// The storage to hand Supabase in this browser, or undefined for its default
// (localStorage). Cookies need https for Secure, so http stays on localStorage.
export function browserAuthStorage(win = typeof window === 'undefined' ? null : window) {
  if (!win?.document || !win.location) return undefined;
  const domain = cookieDomainFor(win.location.hostname);
  if (!domain || win.location.protocol !== 'https:') return undefined;
  let legacy = null;
  try { legacy = win.localStorage; } catch { legacy = null; }
  return createCookieStorage({ domain, doc: win.document, legacy });
}
