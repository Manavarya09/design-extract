// Stack X-ray: detection engine.
//
// Pure functions over a signals object, driven by signatures.json. No network,
// no browser. The crawler collects the signals (collect.js); tests build them
// from HTML and JS fixtures with signalsFromHtml().
//
//   detectStack(signals)  -> { schema, signaturesVersion, detections: [...] }
//
// Each detection: { id, name, group, logo, version, versionKind, confidence,
// evidence: [{ type, detail, weight }], extras }.  versionKind says how far to
// trust the version: 'exact' (read from a banner, attribute or URL), 'floor'
// ("3.4+", inferred from features only newer releases have), 'major' ("3.x"),
// or 'build' (an opaque build id, not a release number).

import signatureData from './signatures.json' with { type: 'json' };
import { analyzeTailwind, TAILWIND_CSS_PROBES } from './tailwind.js';

export const SCHEMA = 1;
export const MIN_CONFIDENCE = 0.5;
const MAX_EVIDENCE = 8;
const DETAIL_MAX = 110;
const IMPLIED_FACTOR = 0.6;

// Imported rather than read from disk so bundlers (the website build) include it.
export function getSignatures() {
  return signatureData;
}

const ANALYZERS = { tailwind: analyzeTailwind };

// ----------------------------------------------------------------- signals

const asArray = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
const str = (v) => (typeof v === 'string' ? v : '');

/** Make any partial or hand-built signals object safe to use. */
export function normalizeSignals(raw = {}) {
  const scripts = asArray(raw.scripts).map(str).filter(Boolean);
  const styles = asArray(raw.styles).map(str).filter(Boolean);
  const links = asArray(raw.links).map(str).filter(Boolean);
  const assets = [...new Set([...scripts, ...styles, ...links, ...asArray(raw.assets).map(str).filter(Boolean)])];
  const tokens = new Set();
  for (const c of [...asArray(raw.classes), ...asArray(raw.tokens)]) for (const t of str(c).split(/\s+/)) if (t) tokens.add(t);
  const headers = {};
  for (const [k, v] of Object.entries(raw.headers || {})) headers[k.toLowerCase()] = String(v);
  const globals = raw.globals && typeof raw.globals === 'object' ? raw.globals : {};
  return {
    url: str(raw.url),
    html: str(raw.html),
    scripts, styles, assets,
    metas: asArray(raw.metas).filter((m) => m && typeof m === 'object').map((m) => ({ name: String(m.name || '').toLowerCase(), content: String(m.content ?? '') })),
    globals,
    tokens: [...tokens],
    css: str(raw.css),
    js: str(raw.js),
    headers,
  };
}

/**
 * Signals from a page's HTML, for tests, fixtures and offline use. `extra` can
 * add what HTML alone cannot say: css (stylesheet text), js (script text),
 * headers, globals and url.
 */
export function signalsFromHtml(html, extra = {}) {
  html = str(html);
  const scripts = [], styles = [], links = [], metas = [], classes = [];
  const inlineCss = [];
  for (const m of html.matchAll(/<script\b[^>]*\ssrc=["']([^"']+)["']/gi)) scripts.push(m[1]);
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const href = /\shref=["']([^"']+)["']/i.exec(m[0])?.[1];
    if (!href) continue;
    if (/\srel=["'][^"']*stylesheet/i.test(m[0])) styles.push(href); else links.push(href);
  }
  for (const m of html.matchAll(/<(?:img|source|iframe)\b[^>]*\ssrc=["']([^"']+)["']/gi)) links.push(m[1]);
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const name = /\s(?:name|property)=["']([^"']+)["']/i.exec(m[0])?.[1];
    const content = /\scontent=["']([^"']*)["']/i.exec(m[0])?.[1];
    if (name) metas.push({ name, content: content ?? '' });
  }
  for (const m of html.matchAll(/\sclass=["']([^"']*)["']/gi)) classes.push(m[1]);
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) inlineCss.push(m[1]);
  return normalizeSignals({
    url: extra.url,
    html,
    scripts: [...scripts, ...asArray(extra.scripts)],
    styles: [...styles, ...asArray(extra.styles)],
    links: [...links, ...asArray(extra.links)],
    metas: [...metas, ...asArray(extra.metas)],
    classes: [...classes, ...asArray(extra.classes)],
    css: [...inlineCss, extra.css || ''].join('\n'),
    js: str(extra.js),
    headers: extra.headers,
    globals: extra.globals,
  });
}

// -------------------------------------------------------------- rule engine

const reCache = new WeakMap();
function compile(rule) {
  let re = reCache.get(rule);
  if (!re) { re = new RegExp(rule.re, rule.flags || ''); reCache.set(rule, re); }
  return re;
}

const clip = (s) => String(s).replace(/\s+/g, ' ').slice(0, DETAIL_MAX);
const firstGroup = (m) => m.slice(1).find((g) => g !== undefined && g !== '');

function firstMatch(re, list) {
  for (const item of list) {
    const m = re.exec(item);
    if (m) return m;
  }
  return null;
}

function evalRule(rule, sig) {
  const re = rule.re ? compile(rule) : null;
  let m = null;
  let detail = rule.label || rule.type;
  switch (rule.type) {
    case 'html': m = re.exec(sig.html); break;
    case 'css': m = re.exec(sig.css); break;
    case 'js': m = re.exec(sig.js) || re.exec(sig.html); break;
    case 'script': m = firstMatch(re, sig.scripts); break;
    case 'style': m = firstMatch(re, sig.styles); break;
    case 'asset': m = firstMatch(re, sig.assets); break;
    case 'url': m = re.exec(hostOf(sig.url)); break;
    case 'meta': {
      const wanted = rule.name.toLowerCase();
      for (const meta of sig.metas) {
        if (meta.name !== wanted) continue;
        m = re.exec(meta.content);
        if (m) break;
      }
      break;
    }
    case 'header': {
      const v = sig.headers[rule.name.toLowerCase()];
      m = v === undefined ? null : re.exec(v);
      break;
    }
    case 'global': {
      const v = sig.globals[rule.name];
      if (v === undefined || v === false || v === null) return null;
      const hit = { type: 'global', detail: `window.${rule.name}${typeof v === 'string' ? ` = ${clip(v)}` : ''}`, weight: rule.weight };
      if (rule.version === true && typeof v === 'string' && v) hit.version = { value: v, kind: 'exact' };
      else if (typeof rule.version === 'string') hit.version = { value: rule.version, kind: rule.versionKind || 'major' };
      return hit;
    }
    case 'class': {
      const matched = sig.tokens.filter((t) => re.test(t));
      if (matched.length < (rule.min || 1)) return null;
      return {
        type: 'class',
        detail: `${matched.length} class${matched.length === 1 ? '' : 'es'}: ${clip(matched.slice(0, 3).join(', '))}`,
        weight: rule.weight,
        ...(rule.version ? { version: { value: rule.version, kind: rule.versionKind || 'major' } } : {}),
        ...(rule.extra && rule.extraValue ? { extra: { name: rule.extra, value: String(rule.extraValue).slice(0, 80) } } : {}),
      };
    }
    default: return null;
  }
  if (!m) return null;
  const hit = { type: rule.type, detail: `${detail}: ${clip(m[0])}`, weight: rule.weight };
  if (rule.version === true) {
    const v = firstGroup(m);
    if (v) hit.version = { value: v, kind: rule.versionKind || 'exact' };
  } else if (typeof rule.version === 'string') {
    hit.version = { value: rule.version, kind: rule.versionKind || 'major' };
  }
  if (rule.extra) {
    const value = rule.extraValue ?? firstGroup(m);
    if (value) hit.extra = { name: rule.extra, value: String(value).slice(0, 80) };
  }
  return hit;
}

function hostOf(url) {
  try { return new URL(url).hostname; } catch { return ''; }
}

const KIND_RANK = { exact: 4, build: 3, floor: 2, major: 1 };

function pickVersion(candidates) {
  if (!candidates.length) return null;
  const sorted = [...candidates].sort((a, b) => (KIND_RANK[b.kind] - KIND_RANK[a.kind]) || (b.weight - a.weight));
  const best = sorted[0];
  const others = [...new Set(sorted.filter((c) => c.kind === 'exact' && c.value !== best.value).map((c) => c.value))];
  return { value: best.value, kind: best.kind, others };
}

/** 1 - product(1 - w): independent pieces of evidence add up but never reach 1. */
export function combine(weights) {
  const miss = weights.reduce((p, w) => p * (1 - Math.min(Math.max(w, 0), 0.99)), 1);
  return Math.min(0.99, Math.round((1 - miss) * 100) / 100);
}

function detectOne(def, sig, ctx) {
  // A signature can rule out hosts it would misread: github.com sends the same
  // `server: GitHub.com` header as a GitHub Pages site.
  if (def.excludeUrl && new RegExp(def.excludeUrl, 'i').test(hostOf(sig.url))) return null;
  const hits = [];
  for (const rule of def.rules) {
    const hit = evalRule(rule, sig);
    if (hit) hits.push(hit);
  }
  let analysis = null;
  if (def.analyzer && ANALYZERS[def.analyzer]) {
    analysis = ANALYZERS[def.analyzer](sig, hits);
    hits.push(...analysis.hits);
  }
  if (!hits.length) return null;
  const confidence = combine(hits.map((h) => h.weight));
  if (confidence < (def.minConfidence ?? MIN_CONFIDENCE)) return null;

  const candidates = hits.filter((h) => h.version).map((h) => ({ ...h.version, weight: h.weight }));
  if (analysis?.version) candidates.push({ ...analysis.version, weight: analysis.version.weight ?? 0.6 });
  const version = pickVersion(candidates);

  const extras = {};
  for (const h of hits) if (h.extra && !(h.extra.name in extras)) extras[h.extra.name] = h.extra.value;
  if (analysis?.extras) Object.assign(extras, analysis.extras);
  if (version?.others?.length) extras.otherVersions = version.others;

  const evidence = [...hits]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, MAX_EVIDENCE)
    .map((h) => ({ type: h.type, detail: h.detail, weight: h.weight }));

  void ctx;
  return {
    id: def.id, name: def.name, group: def.group, logo: def.logo || null,
    version: version ? version.value : null,
    versionKind: version ? version.kind : null,
    confidence,
    evidence,
    ...(Object.keys(extras).length ? { extras } : {}),
  };
}

/** Detect the stack. Returns detections sorted by group, then confidence. */
export function detectStack(rawSignals, { signatures = getSignatures() } = {}) {
  const sig = normalizeSignals(rawSignals);
  const found = new Map();
  for (const def of signatures.signatures) {
    const d = detectOne(def, sig);
    if (d) found.set(def.id, d);
  }

  // Supersedes: a technology that reuses another's markers takes its place.
  // vinext (Next.js on Vite) sets window.next and builds into /_next/, so a
  // vinext page also matches Next.js; window.next.version is vinext's own.
  for (const def of signatures.signatures) {
    const d = found.get(def.id);
    if (!d) continue;
    for (const sup of def.supersedes || []) {
      const other = found.get(sup.id);
      if (!other) continue;
      found.delete(sup.id);
      if (sup.inheritVersion && !d.version && other.version) {
        d.version = other.version;
        d.versionKind = other.versionKind;
        d.evidence = [...d.evidence, { type: 'superseded', detail: clip(`${other.name} markers present; ${sup.note || `their version belongs to ${def.name}`}`), weight: 0.1 }].slice(0, MAX_EVIDENCE);
      }
      if (other.extras) d.extras = { ...other.extras, ...(d.extras || {}) };
    }
  }

  // Implied technologies: Next.js runs on React, shadcn/ui on Radix and Tailwind.
  // `impliesFactor` says how hard the dependency is: Next.js cannot run without
  // React (0.95); shadcn/ui is usually, not always, on Radix (the default 0.6).
  const byId = new Map(signatures.signatures.map((s) => [s.id, s]));
  for (const def of signatures.signatures) {
    const parent = found.get(def.id);
    if (!parent || parent.implied) continue;
    for (const id of def.implies || []) {
      if (found.has(id)) continue;
      const target = byId.get(id);
      if (!target) continue;
      const confidence = Math.round(parent.confidence * (def.impliesFactor ?? IMPLIED_FACTOR) * 100) / 100;
      if (confidence < MIN_CONFIDENCE) continue;
      found.set(id, {
        id, name: target.name, group: target.group, logo: target.logo || null,
        version: null, versionKind: null, confidence, implied: true,
        evidence: [{ type: 'implied', detail: `${parent.name} is built on ${target.name}`, weight: confidence }],
      });
    }
  }

  const order = new Map(signatures.groups.map((g, i) => [g.id, i]));
  const detections = [...found.values()].sort((a, b) =>
    (order.get(a.group) - order.get(b.group)) || (b.confidence - a.confidence) || (a.id < b.id ? -1 : 1));
  return { schema: SCHEMA, signaturesVersion: signatures.version, detections };
}

// ---------------------------------------------------------- free-tier view

/** The free CLI's list: names and groups only, no versions, confidence or evidence. */
export function basicList(result) {
  return (result?.detections || []).map((d) => ({ id: d.id, name: d.name, group: d.group }));
}

export function nameOf(id, signatures = getSignatures()) {
  return signatures.signatures.find((s) => s.id === id)?.name || id;
}

// ------------------------------------------------- text scanning (crawler side)

let probeCache;
function jsAndCssProbes(signatures) {
  if (probeCache?.v === signatures) return probeCache;
  const js = [], css = [];
  for (const def of signatures.signatures) {
    for (const rule of def.rules) {
      if (rule.type === 'js') js.push(compile(rule));
      else if (rule.type === 'css') css.push(compile(rule));
    }
  }
  css.push(...TAILWIND_CSS_PROBES);
  probeCache = { v: signatures, js, css };
  return probeCache;
}

function scan(text, regexes) {
  const out = [];
  for (const re of regexes) {
    const m = re.exec(text);
    if (m) out.push(m[0].slice(0, 220));
  }
  return out;
}

/**
 * Reduce a script or stylesheet body to the few snippets the signatures look
 * for. The crawler calls this per response, so it never has to keep the bundles.
 */
export function scanScript(text, signatures = getSignatures()) {
  return scan(String(text || ''), jsAndCssProbes(signatures).js);
}
export function scanStylesheet(text, signatures = getSignatures()) {
  return scan(String(text || ''), jsAndCssProbes(signatures).css);
}
