// Domain verification for listing a changelog publicly.
//
// The owner proves they control the site in one of two ways:
//   DNS TXT     _designlang.<host>  (or the host itself)  =  designlang-verify=<token>
//   .well-known https://<host>/.well-known/designlang-verify.txt  containing the token
// The check is injectable so tests need no network. The default fetcher
// refuses non-public hosts (string check plus every resolved address) and
// never follows redirects. It resolves the name once, requires every answer to
// be public, and pins the socket to that address (see pinnedLookup), so the
// connection cannot be rebound to an internal IP after the check. Responses
// are capped at 2 KB and the whole request at 5 s.

import https from 'node:https';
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

const isPublicIp = (address, family) =>
  validateTargetUrl(`https://${family === 6 ? `[${address}]` : address}/`).ok;

/**
 * Resolve once and return a validated address. Every address the name
 * resolves to must be public (a mixed answer is refused), so a hostile
 * resolver can't slip a private one in beside a public one.
 */
export async function resolvePublic(hostname, { lookup = dns.lookup } = {}) {
  const addrs = await lookup(hostname, { all: true });
  if (!addrs?.length) throw new Error('no address');
  for (const { address, family } of addrs) {
    if (!isPublicIp(address, family)) throw new Error('non-public address');
  }
  return addrs[0];
}

/**
 * A `lookup` for https.request that only ever answers with the pinned,
 * pre-validated address, and checks it again at connect time. The socket
 * therefore cannot be rebound to another IP between our check and the connect.
 */
export function pinnedLookup({ address, family }) {
  return (_hostname, options, cb) => {
    const done = typeof options === 'function' ? options : cb;
    const wantAll = typeof options === 'object' && options?.all;
    if (!isPublicIp(address, family)) return done(new Error('non-public address'));
    return wantAll ? done(null, [{ address, family }]) : done(null, address, family);
  };
}

// `info`, when given, receives the response status as info.status.
export async function defaultFetchText(url, { timeoutMs = 5000, maxBytes = 2048, lookup, info } = {}) {
  const check = validateTargetUrl(url);
  if (!check.ok) throw new Error(check.reason);
  const target = new URL(check.url);
  if (target.protocol !== 'https:') throw new Error('https only');
  const pinned = await resolvePublic(target.hostname, { lookup });

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: target.hostname,
        servername: target.hostname,
        port: 443,
        path: `${target.pathname}${target.search}`,
        method: 'GET',
        lookup: pinnedLookup(pinned),
        headers: { 'user-agent': 'designlang-verify/1 (+https://designlang.app/bot)', accept: 'text/plain' },
      },
      (res) => {
        if (info) info.status = res.statusCode;
        // Never follow a redirect: it could point anywhere.
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(null);
        }
        let text = '';
        let size = 0;
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          size += Buffer.byteLength(chunk);
          text += chunk;
          if (size >= maxBytes) {
            res.destroy();
            resolve(text.slice(0, maxBytes));
          }
        });
        res.on('end', () => resolve(text));
        res.on('error', reject);
      },
    );
    const timer = setTimeout(() => req.destroy(new Error('timeout')), timeoutMs);
    req.on('error', reject);
    req.on('close', () => clearTimeout(timer));
    req.end();
  });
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
