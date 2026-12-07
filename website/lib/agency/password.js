// Passwords for report links (scrypt, salted, constant-time compare), the
// signed access cookie that follows a correct password, and the attempt
// rules. The attempt counter itself lives in Postgres (report_link_begin) so
// it holds across instances; this file holds the pure parts.

import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const N = 16384, R = 8, P = 1, KEYLEN = 32;

export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const ACCESS_SECONDS = 60 * 60;
export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 128;

export function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < MIN_PASSWORD) return `Use a password of at least ${MIN_PASSWORD} characters.`;
  if (pw.length > MAX_PASSWORD) return `Passwords are ${MAX_PASSWORD} characters at most.`;
  return null;
}

// "scrypt$N$r$p$salt$hash" with base64url parts.
export async function hashPassword(pw, salt = randomBytes(16)) {
  const dk = await scryptAsync(String(pw), salt, KEYLEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64url')}$${dk.toString('base64url')}`;
}

export async function verifyPassword(pw, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, salt, hash] = parts;
  try {
    const want = Buffer.from(hash, 'base64url');
    const got = await scryptAsync(String(pw).slice(0, MAX_PASSWORD), Buffer.from(salt, 'base64url'), want.length, { N: Number(n), r: Number(r), p: Number(p) });
    return want.length === got.length && timingSafeEqual(want, got);
  } catch {
    return false;
  }
}

// A cookie proving the password was entered: "<expiry>.<hmac>", bound to the
// link's hash so it opens that one report only.
export function signAccess(linkHash, secret, now = Date.now(), seconds = ACCESS_SECONDS) {
  const exp = Math.floor(now / 1000) + seconds;
  return `${exp}.${createHmac('sha256', secret).update(`${linkHash}.${exp}`).digest('base64url')}`;
}

export function verifyAccess(cookie, linkHash, secret, now = Date.now()) {
  const m = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(String(cookie || ''));
  if (!m || Number(m[1]) * 1000 <= now) return false;
  const want = createHmac('sha256', secret).update(`${linkHash}.${m[1]}`).digest();
  const got = Buffer.from(m[2], 'base64url');
  return want.length === got.length && timingSafeEqual(want, got);
}

// Expiry must be 1 to 90 days away. Returns a Date or null.
export function expiryFromDays(days, now = Date.now()) {
  const d = Number(days);
  if (!Number.isInteger(d) || d < 1 || d > 90) return null;
  return new Date(now + d * 86400e3);
}

// Cookie name for a link: short and cookie-safe.
export const accessCookieName = (linkHash) => `dlr_${linkHash.slice(0, 12)}`;

export function readCookie(header, name) {
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
