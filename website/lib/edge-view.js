// Pure helpers for the edge-states gallery and the provenance drawer on the
// project page: no React, no network, so they can be tested on their own.

import { cssColorToHex } from './deep-view.js';

export { cssColorToHex };

/** "stylesheet.css:42" or "page, line 42 (inline <style>)". */
export function fileLabel(file) {
  if (!file) return 'unknown location';
  let name = file.url || '';
  try {
    const u = new URL(name);
    name = file.inline ? u.host + u.pathname : (u.pathname.split('/').filter(Boolean).pop() || u.host);
  } catch { /* keep the raw text */ }
  if (file.inline) return `${name || 'page'}, line ${file.line} (inline <style>)`;
  // Minified sheets are one long line, so the line alone says nothing: add the
  // column (github.com, vercel.com: "2-ns0bfg2acnd.css:1:233752").
  return file.line === 1 && file.column > 1 ? `${name}:${file.line}:${file.column}` : `${name}:${file.line}`;
}

/**
 * What to edit to change a token, in one sentence. With a var() chain it is
 * the custom property at the end of the chain (changing it changes every use);
 * otherwise the winning declaration itself. The original source file is named
 * when a source map gave one.
 */
export function changeHint(token) {
  const w = token?.winner;
  if (!w) return '';
  const where = (src) => {
    const orig = originalLabel(src?.file);
    return orig ? `${orig} (served as ${fileLabel(src?.file)})` : fileLabel(src?.file);
  };
  const steps = token.chain?.steps || [];
  const last = steps[steps.length - 1];
  if (last && last.source) {
    return `Change ${last.name} where ${last.source.selector} sets it, in ${where(last.source)}: every rule that reads ${steps[0].name} follows.`;
  }
  return `Change ${token.prop} in ${w.selector}, in ${where(w)}. It is a literal value, so other places that use ${token.value} will not follow.`;
}

/** One line for a stylesheet the provenance capture read. */
export function sheetLine(s) {
  const name = s.inline ? 'inline <style> in the page' : fileLabel({ url: s.url, line: 0 }).replace(/:0$/, '');
  if (s.sourceMap === 'mapped') return `${name}: source map read (${s.sources || 0} source files)`;
  if (s.sourceMap === 'unavailable') return `${name}: ${s.mapProblem || 'source map declared but not readable'}`;
  if (s.sourceMap === 'declared') return `${name}: source map declared, not fetched (cap reached)`;
  return `${name}: no source map`;
}

/** "scss/_button.scss:41", or '' when there is no source map hit. */
export function originalLabel(file) {
  const o = file?.original;
  return o ? `${o.source}:${o.line}` : '';
}

/** "(0,1,0)" for a specificity triple. */
export function specificityLabel(sp) {
  return Array.isArray(sp) && sp.length === 3 ? `(${sp.join(',')})` : '';
}

/** The chain as separate nodes for display: [{ text, kind }] ending in the final value. */
export function chainNodes(chain, finalValue) {
  if (!chain || !chain.chain || !chain.chain.length) return [];
  const nodes = chain.chain.map((name) => ({ text: name, kind: 'var' }));
  nodes.push({ text: chain.value || finalValue || '', kind: 'value' });
  return nodes;
}

/** One line on what a winner is, for the drawer header. */
export function winnerSummary(token) {
  const w = token?.winner;
  if (!w) return '';
  const bits = [w.selector];
  if (w.important) bits.push('!important');
  if (w.media) bits.push(`in ${w.media}`);
  if (w.layer) bits.push(`layer ${w.layer}`);
  if (token.inherited) bits.push('inherited');
  return bits.join(' ');
}

const KIND_LABEL = { color: 'Colour', font: 'Font', radius: 'Radius', shadow: 'Shadow' };

export function kindLabel(kind) {
  return KIND_LABEL[kind] || kind;
}

const ROLE_LABEL = { background: 'Background', text: 'Text', border: 'Border', font: 'Font', radius: 'Radius', shadow: 'Shadow' };

/** "Background colour" style names for a token row. */
export function tokenTitle(token) {
  const named = String(token?.id || '');
  if (named && !named.startsWith('page.')) return named;
  return `${ROLE_LABEL[token?.role] || kindLabel(token?.kind)} ${named.split('.').pop() || ''}`.trim();
}

/** A token's swatch colour, or null when it is not a colour. */
export function swatchOf(token) {
  if (token?.kind !== 'color') return null;
  const v = String(token.value || '');
  return /^#[0-9a-f]{3,8}$/i.test(v) ? v : cssColorToHex(v);
}

const NOT_FOUND_KIND = { 'http-404': 'Real 404 status', 'soft-404': 'Says not found, but answers 200', 'error-page': 'Error status' };

export function notFoundKind(nf) {
  return NOT_FOUND_KIND[nf?.kind] || '';
}

/** Hex colours of a tokens reading, in a fixed order: [{ role, hex }]. */
export function colorChips(tokens) {
  const out = [];
  for (const role of ['text', 'background', 'border', 'outline']) {
    const hex = cssColorToHex(tokens?.colors?.[role]);
    if (hex) out.push({ role, hex });
  }
  return out;
}

/** "Inter 13px / 600" for a tokens reading. */
export function typeLine(tokens) {
  const t = tokens?.type;
  if (!t) return '';
  return [t.family, t.size, t.weight && `/ ${t.weight}`].filter(Boolean).join(' ').replace(' /', ' /');
}

/** "12px radius, shadow" for a tokens reading. */
export function shapeLine(tokens) {
  const s = tokens?.shape;
  if (!s) return '';
  const bits = [];
  if (s.radius && s.radius !== '0px') bits.push(`${s.radius} radius`);
  if (s.shadow && s.shadow !== 'none') bits.push('shadow');
  if (s.borderWidth && s.borderWidth !== '0px') bits.push(`${s.borderWidth} border`);
  return bits.join(', ');
}

/** Human labels for a changed token path: "colors.background" -> "Background". */
const PATH_LABEL = {
  'colors.text': 'Text', 'colors.background': 'Background', 'colors.border': 'Border', 'colors.outline': 'Outline',
  'shape.opacity': 'Opacity', 'shape.cursor': 'Cursor', 'shape.radius': 'Radius', 'shape.shadow': 'Shadow',
  'type.size': 'Size', 'type.weight': 'Weight', 'type.family': 'Family',
};

export function changeRows(changes = []) {
  return changes.map((c) => ({
    ...c, label: PATH_LABEL[c.path] || c.path,
    fromHex: c.path.startsWith('colors.') ? (cssColorToHex(c.from) || (/^#/.test(c.from || '') ? c.from : null)) : null,
    toHex: c.path.startsWith('colors.') ? (cssColorToHex(c.to) || (/^#/.test(c.to || '') ? c.to : null)) : null,
  }));
}

/** The cards the gallery shows, in order, with a count each: [{ id, label, count }]. */
export function edgeSections(edge) {
  const c = edge?.counts || {};
  return [
    { id: 'notFound', label: '404 page', count: c.notFound || 0 },
    { id: 'validation', label: 'Validation', count: c.validation || 0 },
    { id: 'loading', label: 'Loading', count: c.loading || 0 },
    { id: 'empty', label: 'Empty', count: c.empty || 0 },
    { id: 'toasts', label: 'Toasts', count: c.toasts || 0 },
    { id: 'controls', label: 'Disabled and read-only', count: (c.disabled || 0) + (c.readonly || 0) },
  ];
}

const pathOf = (u) => { try { const x = new URL(u); return x.pathname + x.search; } catch { return String(u || ''); } };

/**
 * Where the 404 page came from, or why none was found, in one line:
 * "Found at /docs/designlang-404-x (404)." or "Tried 4 addresses: / shows a
 * sign-in page; /docs/… redirects to the home page…".
 */
export function notFoundNote(nf) {
  if (!nf) return 'No 404 page was captured.';
  if (nf.captured) {
    const at = pathOf(nf.finalUrl || nf.url);
    const tried = nf.probes?.length ? ` after ${nf.probes.length} ${nf.probes.length === 1 ? 'address' : 'addresses'} that ${nf.probes.length === 1 ? 'was' : 'were'} not a 404 page` : '';
    return `Found at ${at}${nf.status ? ` (${nf.status})` : ''}${tried}.`;
  }
  const probes = nf.probes || [];
  if (!probes.length) return nf.reason ? `Not captured: ${nf.reason}.` : 'No 404 page was captured.';
  return `Not captured. Tried ${probes.length} ${probes.length === 1 ? 'address' : 'addresses'}: ${probes.map((p) => `${pathOf(p.url)} (${p.reason})`).join('; ')}.`;
}

/** "Read on /company/contact-sales, the home page has no form with rules." or ''. */
export function validationSource(validation, pageUrl) {
  const at = validation?.page;
  if (!at) return '';
  if (pageUrl && pathOf(at) === pathOf(pageUrl)) return '';
  return `Read on ${pathOf(at)}: the page itself has no form with rules.`;
}
