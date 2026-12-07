// Manifest probes: the pure half.
//
// Some versions are not on the page but in a small file next to it: the
// WordPress feed names its release, Next.js's client chunk names its own. A
// signature can list `probes`. planProbes() turns the detections into a short
// list of same-origin GET requests, and applyProbe() folds a response body back
// into the result. The network half lives in website/lib/stack-xray/probe.js,
// which sends every request through the SSRF guard. The CLI never probes.

import { getSignatures, normalizeSignals } from './engine.js';

const MAX_PROBES = 6;
const KIND_RANK = { exact: 4, build: 3, floor: 2, major: 1 };

function originOf(url) {
  try { return new URL(url).origin; } catch { return null; }
}

/** [{ id, url, re, field }] for detections whose version a probe could settle. */
export function planProbes(result, rawSignals, { signatures = getSignatures(), max = MAX_PROBES } = {}) {
  const sig = normalizeSignals(rawSignals);
  const origin = originOf(sig.url);
  if (!origin) return [];
  const plan = [];
  for (const d of result?.detections || []) {
    const def = signatures.signatures.find((s) => s.id === d.id);
    for (const p of def?.probes || []) {
      if (p.field === 'version' && d.versionKind === 'exact') continue;
      if (p.field.startsWith('extra:') && d.extras?.[p.field.slice(6)]) continue;
      let url = null;
      if (p.kind === 'path') url = origin + p.path;
      else if (p.kind === 'asset') {
        const re = new RegExp(p.assetRe);
        const hit = sig.assets.map((a) => { try { return new URL(a, sig.url).href; } catch { return null; } })
          .find((a) => a && a.startsWith(origin) && re.test(a));
        url = hit || null;
      }
      if (url) plan.push({ id: d.id, url, re: p.re, field: p.field });
      if (plan.length >= max) return plan;
    }
  }
  return plan;
}

/** The result with one probe response folded in. Returns the same object when nothing matched. */
export function applyProbe(result, probe, body) {
  let m;
  try { m = new RegExp(probe.re).exec(String(body || '').slice(0, 300000)); } catch { return result; }
  if (!m || !m[1]) return result;
  const detections = result.detections.map((d) => {
    if (d.id !== probe.id) return d;
    const evidence = [...d.evidence, { type: 'probe', detail: `${probe.url.replace(/^https?:\/\/[^/]+/, '')}: ${m[0].slice(0, 80)}`, weight: 0.9 }].slice(0, 8);
    if (probe.field === 'version') {
      if ((KIND_RANK[d.versionKind] || 0) >= KIND_RANK.exact) return { ...d, evidence };
      return { ...d, version: m[1], versionKind: 'exact', evidence };
    }
    const name = probe.field.slice(6);
    return { ...d, extras: { ...(d.extras || {}), [name]: m[1].slice(0, 80) }, evidence };
  });
  return { ...result, detections };
}
