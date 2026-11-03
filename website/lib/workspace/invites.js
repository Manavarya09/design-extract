// Invite tokens, seat arithmetic and @mentions. Pure functions; the SQL
// (create_invite, accept_invite) is the authority on seats, this is for the
// API's wording and the UI's "3 of 5 seats" line.

import { createHash, randomBytes } from 'node:crypto';

export const INVITE_TTL_DAYS = 7;

export function newInviteToken() {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

export function inviteExpiry(now = new Date(), days = INVITE_TTL_DAYS) {
  return new Date(now.getTime() + days * 86_400_000);
}

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

// A normalised address, or null when it can't be one.
export function normalizeEmail(raw) {
  const e = String(raw ?? '').trim().toLowerCase();
  return e.length <= 254 && EMAIL.test(e) ? e : null;
}

// Token shape check, so junk never reaches the database.
export function isToken(t) {
  return typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t);
}

// m***@example.com, for telling someone which address an invite is for.
export function maskEmail(email) {
  const [name, host] = String(email).split('@');
  if (!host) return '';
  return `${name.slice(0, 1)}***@${host}`;
}

// { used, seats, left, full } from the overview's numbers.
export function seatSummary(seatsUsed, seats) {
  const used = Number(seatsUsed) || 0;
  const total = Math.max(Number(seats) || 0, 0);
  const left = Math.max(total - used, 0);
  return { used, seats: total, left, full: left === 0 };
}

export function inviteLink(siteUrl, token) {
  return `${siteUrl.replace(/\/$/, '')}/workspace/join?token=${encodeURIComponent(token)}`;
}

// The handle other members type to mention someone: the part of their email
// before the @, lowercased, with anything but letters, digits, dots, dashes
// and underscores removed.
export function handleOf(email) {
  return String(email || '').split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, '');
}

// Which members does a comment body mention? `members` is
// [{ user_id, email }]. Ambiguous handles (two people share one) mention
// nobody, so nobody is emailed by mistake. At most 10; the author is skipped.
export function parseMentions(body, members, authorId = null) {
  const byHandle = new Map();
  for (const m of members) {
    const h = handleOf(m.email);
    if (!h) continue;
    byHandle.set(h, byHandle.has(h) ? null : m.user_id);
  }
  const found = new Set();
  for (const match of String(body).matchAll(/(?:^|[^a-z0-9._-])@([a-z0-9][a-z0-9._-]*)/gi)) {
    let handle = match[1].toLowerCase().replace(/[._-]+$/, '');
    // "@sam." at the end of a sentence still means sam.
    while (handle && !byHandle.has(handle) && /[._-]/.test(handle)) handle = handle.replace(/[._-][^._-]*$/, '');
    const id = byHandle.get(handle);
    if (id && id !== authorId) found.add(id);
    if (found.size >= 10) break;
  }
  return [...found];
}
