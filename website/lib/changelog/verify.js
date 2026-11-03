// Domain verification for listing a changelog publicly.
//
// The owner proves they control the site in one of two ways:
//   DNS TXT     _designlang.<host>  (or the host itself)  =  designlang-verify=<token>
//   .well-known https://<host>/.well-known/designlang-verify.txt  containing the token
// The check is injectable so tests need no network. The default fetcher
// refuses non-public hosts (string check plus every resolved address) and
// never follows redirects: a redirect could point at an internal address, and
// an owner can serve the file directly.

import dns from 'node:dns/promises';
import { validateTargetUrl } from '../url-safety.js';

export const VERIFY_PREFIX = 'designlang-verify=';
export const WELL_KNOWN_PATH = '/.well-known/designlang-verify.txt';

export function instructions(host, token) {
  const apex = String(host).replace(/^www\./, '');
  return {
    dns: { name: `_designlang.${apex}`, type: 'TXT', value: `${VERIFY_PREFIX}${token}` },
    wellKnown: { url: `https://${host}${WELL_KNOWN_PATH}`, body: `${VERIFY_PREFIX}${token}` },
  };
}

// Hosts to look under: the site's host, and its parent without "www.".
function candidateNames(host) {
  const bare = host.replace(/^www\./, '');
  const names = [`_designlang.${bare}`, bare];
  if (bare !== host) names.push(`_designlang.${host}`, host);
  return [...new Set(names)];
}

const flat = (records) => records.map((r) => (Array.isArray(r) ? r.join('') : String(r)));

export async function checkDns(host, token, { resolveTxt = dns.resolveTxt } = {}) {
  const want = `${VERIFY_PREFIX}${token}`;
  for (const name of candidateNames(host)) {
    let records;
    try {
      records = flat(await resolveTxt(name));
    } catch {
      continue;
    }
    if (records.some((r) => r.trim() === want)) return true;
  }
  return false;
}

export async function defaultFetchText(url, { timeoutMs = 5000, maxBytes = 2048 } = {}) {
  const check = validateTargetUrl(url);
  if (!check.ok) throw new Error(check.reason);
  const { hostname } = new URL(check.url);
  const addrs = await dns.lookup(hostname, { all: true });
  if (!addrs.length) throw new Error('no address');
  for (const { address, family } of addrs) {
    const lit = family === 6 ? `[${address}]` : address;
    if (!validateTargetUrl(`https://${lit}/`).ok) throw new Error('non-public address');
  }
  const res = await fetch(check.url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'user-agent': 'designlang-verify/1 (+https://designlang.app/bot)' },
  });
  if (res.status !== 200) return null;
  const reader = res.body.getReader();
  let text = '';
  let size = 0;
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    text += dec.decode(value, { stream: true });
    if (size >= maxBytes) { await reader.cancel(); break; }
  }
  return text;
}

export async function checkWellKnown(host, token, { fetchText = defaultFetchText } = {}) {
  let body;
  try {
    body = await fetchText(`https://${host}${WELL_KNOWN_PATH}`);
  } catch {
    return false;
  }
  if (typeof body !== 'string') return false;
  const want = `${VERIFY_PREFIX}${token}`;
  return body.split(/\r?\n/).some((l) => {
    const t = l.trim();
    return t === token || t === want;
  });
}

/** verifyDomain(host, token, deps) -> { ok, via?: 'dns'|'well-known' } */
export async function verifyDomain(host, token, deps = {}) {
  if (!host || !token) return { ok: false };
  if (await checkDns(host, token, deps)) return { ok: true, via: 'dns' };
  if (await checkWellKnown(host, token, deps)) return { ok: true, via: 'well-known' };
  return { ok: false };
}
