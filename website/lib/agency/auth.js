// Authenticated crawling for client staging sites. One credential per
// project: basic auth, a cookie string, or one request header. It is stored
// encrypted (crypto.js), decrypted only in the process that runs the read, and
// turned into engine options that are scoped to the project's host:
//
//   * basic auth  -> Playwright httpCredentials with an `origin`
//   * cookies     -> added with the host's URL, so the browser keeps them to it
//   * header      -> added by a route handler only on requests to that host
//
// The credential never goes into a log, an error message or an API response.
// Anything that must name it says the kind ("basic auth") and nothing else.

export const AUTH_KINDS = ['basic', 'cookie', 'header'];

// Headers the browser or the network layer owns, or that would let a stored
// header redirect the request somewhere else.
const FORBIDDEN_HEADERS = new Set([
  'host', 'content-length', 'connection', 'transfer-encoding', 'upgrade', 'te', 'trailer',
  'proxy-authorization', 'proxy-connection', 'keep-alive', 'cookie', 'origin', 'referer',
]);
const TOKEN = /^[!#$%&'*+.^_`|~0-9A-Za-z-]{1,60}$/;
const COOKIE_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]{1,100}$/;

export function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase(); } catch { return null; }
}

// { ok, secret } or { ok: false, error }. `secret` is the object that gets
// encrypted, always JSON-shaped by kind.
export function parseAuthInput(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Send the credential as JSON.' };
  const kind = body.kind;
  if (!AUTH_KINDS.includes(kind)) return { ok: false, error: 'Pick basic auth, a cookie, or a header.' };
  if (kind === 'basic') {
    const username = String(body.username ?? '');
    const password = String(body.password ?? '');
    if (!username || username.length > 200 || password.length > 500 || /[\r\n\0:]/.test(username)) {
      return { ok: false, error: 'Enter the username and password for the staging site.' };
    }
    return { ok: true, kind, secret: { username, password } };
  }
  if (kind === 'cookie') {
    const cookies = [];
    for (const part of String(body.cookie ?? '').split(';')) {
      const s = part.trim();
      if (!s) continue;
      const i = s.indexOf('=');
      const name = i > 0 ? s.slice(0, i).trim() : '';
      const value = i > 0 ? s.slice(i + 1).trim() : '';
      if (!COOKIE_NAME.test(name) || /[\r\n\0;]/.test(value) || value.length > 4000) {
        return { ok: false, error: 'Write the cookie as name=value, with more than one separated by semicolons.' };
      }
      cookies.push({ name, value });
    }
    if (!cookies.length || cookies.length > 10) return { ok: false, error: 'Add between 1 and 10 cookies.' };
    return { ok: true, kind, secret: { cookies } };
  }
  const name = String(body.header_name ?? '').trim();
  const value = String(body.header_value ?? '');
  if (!TOKEN.test(name) || FORBIDDEN_HEADERS.has(name.toLowerCase())) {
    return { ok: false, error: 'That header name cannot be used.' };
  }
  if (!value || value.length > 4000 || /[\r\n\0]/.test(value)) return { ok: false, error: 'Enter the header value.' };
  return { ok: true, kind, secret: { name, value } };
}

// The AAD that binds a stored credential to its project and host.
export const authAad = (projectId, host) => `project_auth:${projectId}:${host}`;

// Engine options for reading `url` with a stored credential, or null when the
// credential is not for this URL's host. A page on any other host, including a
// subdomain, gets nothing.
export function engineAuthFor(url, record) {
  if (!record || !record.secret) return null;
  const host = hostOf(url);
  if (!host || host !== String(record.host).toLowerCase()) return null;
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') return null;   // a credential is never sent over http
  const origin = parsed.origin;
  if (record.kind === 'basic') {
    return { hostAuth: { host, origin, basic: { username: record.secret.username, password: record.secret.password } } };
  }
  if (record.kind === 'cookie') {
    return { hostAuth: { host, origin, cookies: record.secret.cookies.map((c) => ({ name: c.name, value: c.value })) } };
  }
  return { hostAuth: { host, origin, headers: { [record.secret.name]: record.secret.value } } };
}

// What the UI and logs may say about a credential: never the value.
export function describeAuth(record) {
  if (!record) return null;
  const label = { basic: 'Basic auth', cookie: 'Cookie', header: 'Header' }[record.kind] || 'Credential';
  return { kind: record.kind, label, host: record.host, updated_at: record.updated_at || null };
}
