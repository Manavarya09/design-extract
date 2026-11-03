// Keeping secrets out of logs. Three layers:
//   1. keys that look sensitive (token, authorization, email, ...) are replaced
//      whatever their value;
//   2. strings are scrubbed for JWTs, bearer tokens, API-key shapes, e-mail
//      addresses, URL credentials and secret query parameters;
//   3. the exact values of secret environment variables are removed wherever
//      they appear (createRedactor({ env })).
// User ids are never logged raw: hashId() gives a stable short fingerprint.

import { createHmac } from 'node:crypto';

const SENSITIVE_KEY = /(pass(word|wd)?|secret|token|authorization|auth_header|cookie|api[-_]?key|apikey|bearer|credential|signature|hmac|service[-_]?role|private|session|e-?mail|^key$|_key$|dsn)/i;
// Env names whose values are secrets (matched against process.env keys).
const SECRET_ENV = /(SECRET|TOKEN|PASSWORD|API_KEY|SERVICE_ROLE|DATABASE_URL|_KEY$|HMAC|ACCESS_KEY)/i;

const PATTERNS = [
  [/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g, '[jwt]'],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '$1 [redacted]'],
  [/\b(?:sk|pk|rk|re|whsec|sbp|sb_secret|sb_publishable|dk|dodo)_[A-Za-z0-9_-]{10,}/g, '[key]'],
  // GitHub tokens (fine-grained and classic) and designlang's own key prefixes.
  [/\b(?:github_pat|gh[pousr]|dlk|dla|dlx)_[A-Za-z0-9_-]{10,}/g, '[key]'],
  [/(https?:\/\/|postgres(?:ql)?:\/\/)([^\s/:@]+):([^\s/@]+)@/gi, '$1[redacted]@'],
  [/([?&;](?:token|access_token|refresh_token|key|apikey|api_key|secret|password|code|sig|signature)=)[^&\s"']+/gi, '$1[redacted]'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g, '[email]'],
];

const MAX_STRING = 2000;
const MAX_DEPTH = 6;

export function secretValues(env = process.env) {
  const out = new Set();
  for (const [k, v] of Object.entries(env)) {
    if (SECRET_ENV.test(k) && typeof v === 'string' && v.length >= 8) out.add(v);
  }
  // longest first, so a secret that contains another is removed whole
  return [...out].sort((a, b) => b.length - a.length);
}

export function createRedactor({ env = process.env, secrets } = {}) {
  const exact = secrets || secretValues(env);

  function scrub(str) {
    let s = String(str);
    for (const v of exact) if (s.includes(v)) s = s.split(v).join('[secret]');
    for (const [re, to] of PATTERNS) s = s.replace(re, to);
    return s.length > MAX_STRING ? `${s.slice(0, MAX_STRING)}...[truncated]` : s;
  }

  function walk(value, depth, seen) {
    if (value == null || typeof value === 'number' || typeof value === 'boolean') return value;
    if (typeof value === 'string') return scrub(value);
    if (typeof value === 'bigint') return String(value);
    if (typeof value === 'function' || typeof value === 'symbol') return undefined;
    if (value instanceof Error) {
      return {
        name: value.name,
        message: scrub(value.message),
        ...(value.code && { code: String(value.code) }),
        stack: scrub(String(value.stack || '').split('\n').slice(0, 6).join('\n')),
      };
    }
    if (Buffer.isBuffer(value) || value instanceof Uint8Array) return `[binary ${value.length} bytes]`;
    if (depth >= MAX_DEPTH) return '[depth]';
    if (seen.has(value)) return '[circular]';
    seen.add(value);
    if (Array.isArray(value)) return value.slice(0, 50).map((v) => walk(v, depth + 1, seen));
    if (value instanceof Date) return value.toISOString();
    const out = {};
    for (const [k, v] of Object.entries(value).slice(0, 80)) {
      out[k] = SENSITIVE_KEY.test(k) && v != null && v !== '' ? '[redacted]' : walk(v, depth + 1, seen);
    }
    return out;
  }

  const redact = (value) => walk(value, 0, new WeakSet());
  redact.scrub = scrub;
  return redact;
}

// A short stable fingerprint for correlating one user's log lines without
// recording who they are. HMAC with LOG_HASH_SALT when set.
export function hashId(id, salt = process.env.LOG_HASH_SALT || 'designlang') {
  if (id == null || id === '') return null;
  return createHmac('sha256', salt).update(String(id)).digest('hex').slice(0, 12);
}

// The user id inside a Supabase access token, read without verifying it: this
// is for log correlation only and is hashed straight away. Returns null for
// anything that is not a JWT with a sub claim.
export function userHashFromAuthHeader(header, salt) {
  const m = /^Bearer\s+([\w-]+)\.([\w-]+)\.[\w-]*$/i.exec(String(header || '').trim());
  if (!m) return null;
  try {
    const payload = JSON.parse(Buffer.from(m[2], 'base64url').toString('utf8'));
    return payload?.sub ? hashId(payload.sub, salt) : null;
  } catch {
    return null;
  }
}
