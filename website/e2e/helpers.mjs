// Shared helpers for the e2e suite. Everything here talks to the LOCAL stack
// only: the Next server on BASE_URL and the local Supabase from .env.local.

import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createHmac, randomBytes } from 'node:crypto';
import { expect } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, '..');

export function loadEnv() {
  const env = {};
  const file = join(ROOT, '.env.local');
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2];
    }
  }
  return { ...env, ...process.env };
}

export const ENV = loadEnv();
export const BASE = ENV.E2E_BASE_URL || 'http://127.0.0.1:3002';
export const SUPABASE_URL = ENV.NEXT_PUBLIC_SUPABASE_URL || ENV.SUPABASE_URL;
export const ANON = ENV.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const SERVICE = ENV.SUPABASE_SERVICE_ROLE_KEY;
export const USERS = JSON.parse(readFileSync(join(here, 'fixtures/users.json'), 'utf8'));
export const SHOTS = ENV.E2E_SCREENS_DIR || join(ROOT, 'test-results/screens');
mkdirSync(SHOTS, { recursive: true });

{
  const host = new URL(SUPABASE_URL).hostname;
  if (host !== '127.0.0.1' && host !== 'localhost') throw new Error(`e2e: Supabase must be local, got ${SUPABASE_URL}`);
}

// ---- auth -------------------------------------------------------------------

const sessions = new Map();

// Email + password against the local Supabase auth (the same GoTrue the app's
// OAuth buttons end at), returning the session the browser client stores.
export async function passwordSession(who) {
  if (sessions.has(who)) {
    const s = sessions.get(who);
    if (s.expires_at * 1000 > Date.now() + 60_000) return s;
  }
  const u = USERS[who];
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: ANON, 'content-type': 'application/json' },
    body: JSON.stringify({ email: u.email, password: u.password }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`sign-in failed for ${who}: ${body.error_description || body.msg || res.status}`);
  sessions.set(who, body);
  return body;
}

export const storageKey = () => `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;

// Signs `who` in on the page: the session goes where supabase-js keeps it, so
// every page then loads as that user, exactly as after the OAuth redirect.
// The first-run welcome dialog is skipped (as after "Not now") unless
// { welcome: true }, so it doesn't land on top of a flow under test.
export async function signIn(page, who, { welcome = false } = {}) {
  const session = await passwordSession(who);
  await page.goto(`${BASE}/robots.txt`);
  await page.evaluate(([k, v, id, skip]) => {
    localStorage.setItem(k, v);
    if (skip) localStorage.setItem(`dl-onboarding:${id}`, 'done');
  }, [storageKey(), JSON.stringify(session), session.user.id, !welcome]);
  return session;
}

// ---- API --------------------------------------------------------------------

export async function api(who, path, init = {}) {
  const headers = { ...(init.headers || {}) };
  if (who) headers.authorization = `Bearer ${(await passwordSession(who)).access_token}`;
  if (init.json !== undefined) { headers['content-type'] = 'application/json'; init.body = JSON.stringify(init.json); }
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  const type = res.headers.get('content-type') || '';
  let body = null;
  if (type.includes('json')) body = await res.json().catch(() => null);
  else if (init.raw) body = Buffer.from(await res.arrayBuffer());
  else body = await res.text();
  return { status: res.status, body, headers: res.headers };
}

// Service-role REST read of the local database (for asserting side effects).
export async function db(path, init = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: SERVICE, authorization: `Bearer ${SERVICE}`, 'content-type': 'application/json', ...(init.headers || {}) },
  });
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function userId(who) {
  return (await passwordSession(who)).user.id;
}

// Credits used this period, straight from the credit_status view.
export async function credits(who) {
  const id = await userId(who);
  const [row] = await db(`credit_status?user_id=eq.${id}&select=credits_used,credits_limit,plan`);
  return row;
}

export async function workspaceCredits(wsId) {
  const rows = await db(`rpc/workspace_overview`, { method: 'POST', body: JSON.stringify({}) }).catch(() => null);
  return rows;
}

// ---- billing ----------------------------------------------------------------

// A Standard Webhooks delivery signed with the local DODO_WEBHOOK_SECRET.
export async function sendWebhook(event, { id = `msg_${randomBytes(8).toString('hex')}`, secret = ENV.DODO_WEBHOOK_SECRET } = {}) {
  const raw = JSON.stringify(event);
  const ts = Math.floor(Date.now() / 1000);
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const sig = createHmac('sha256', key).update(`${id}.${ts}.${raw}`).digest('base64');
  const res = await fetch(`${BASE}/api/billing/webhook`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'webhook-id': id, 'webhook-timestamp': String(ts), 'webhook-signature': `v1,${sig}` },
    body: raw,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

// ---- page helpers -------------------------------------------------------------

export async function shot(page, name) {
  await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true });
}

// Fails on uncaught page errors (React crashes) for the rest of the test.
export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  return {
    errors,
    check: () => expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([]),
  };
}

// Reads a site into a new project for `who` and returns { project, snapshot }.
export async function projectFor(who, url, name) {
  const made = await api(who, '/api/vault/projects', { method: 'POST', json: { name: name || new URL(url).hostname, root_url: url } });
  if (made.status >= 300) throw new Error(`create project ${made.status} ${JSON.stringify(made.body)}`);
  return made.body;
}
