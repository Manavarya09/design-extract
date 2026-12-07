// One engine read for the agency features (bulk jobs, the API, authenticated
// projects). The credential, when there is one, is handed to the crawler as a
// scope: one https origin, never anything else (see hostAuth in src/crawler.js).
// Errors leave here with every secret value scrubbed out of them.

import { assertPublicUrl, createRequestGuard, hostedGuardEnabled, hostedEngineOptions } from '../net-guard.js';
import { getLocalBrowserOptions } from '../browser.js';
import { engineAuthFor } from './auth.js';

// Every string in a credential that must never appear in a message or log.
export function secretsOf(record) {
  const s = record?.secret;
  if (!s) return [];
  const out = [];
  if (s.password) out.push(s.password, `${s.username || ''}:${s.password}`, Buffer.from(`${s.username || ''}:${s.password}`).toString('base64'));
  if (s.username) out.push(s.username);
  if (s.value) out.push(s.value);
  for (const c of s.cookies || []) if (c?.value) out.push(c.value);
  return out.filter((v) => typeof v === 'string' && v.length >= 3);
}

export function scrubSecrets(message, secrets) {
  let m = String(message ?? '');
  for (const v of [...secrets].sort((a, b) => b.length - a.length)) m = m.split(v).join('[redacted]');
  return m;
}

// { design } or { error, code }. Never throws, never returns a secret.
export async function readPage({ url, record = null, userAgent, timeoutMs = 90_000, extractor }) {
  const check = await assertPublicUrl(url);
  if (!check.ok) return { error: check.reason || 'That address cannot be read.', code: 'blocked' };
  const auth = engineAuthFor(check.url, record);
  const secrets = secretsOf(record);
  try {
    const run = extractor || (await import('../../../src/index.js')).extractDesignLanguage;
    // A credentialled read always uses a local browser: a remote one cannot sit behind the guard.
    const browser = await getLocalBrowserOptions();
    const read = run(check.url, {
      ...browser,
      ...(userAgent && { userAgent }),
      ...(hostedGuardEnabled() ? await hostedEngineOptions() : { requestGuard: createRequestGuard({ cacheMs: 60_000 }) }),
      viewportScreenshot: true,
      ...(auth || {}),
    });
    read.catch(() => {});
    let timer;
    const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('The read took too long.')), timeoutMs); });
    try {
      return { design: await Promise.race([read, timeout]), url: check.url, authUsed: !!auth };
    } finally { clearTimeout(timer); }
  } catch (err) {
    const msg = scrubSecrets(err?.message || 'The read failed.', secrets).slice(0, 300);
    const code = /401|403|unauthori[sz]ed|forbidden/i.test(msg) ? 'auth_failed' : /took too long|timeout/i.test(msg) ? 'timeout' : 'read_failed';
    return { error: msg, code };
  }
}
