// Which page controls are safe to open, and how many of them to open.
//
// Interaction capture clicks on a live third-party page. It must never submit a
// form, follow a link off the site, download a file, or press anything that
// reads as a purchase, a deletion or a sign-out. This module is the pure
// decision: it gets a plain description of a control (collected in the page by
// interaction-capture.js) and says yes or no with a reason. The capture step
// also blocks navigations at the network layer, so this is the first of two
// layers, not the only one.

export const KINDS = ['menu', 'modal', 'tab', 'accordion', 'tooltip'];

export const DEFAULT_CAPS = Object.freeze({
  total: 24,        // actions of any kind (clicks and hovers)
  perKind: 5,       // per trigger kind
  perTablist: 3,    // tabs opened per tablist
});

// Words that make a control unsafe to press whatever it looks like.
const DENY_TEXT = new RegExp(
  '\\b(' + [
    'delete', 'remove', 'erase', 'destroy', 'discard', 'deactivate', 'terminate',
    'sign ?out', 'log ?out', 'logout', 'sign ?off',
    'buy', 'purchase', 'checkout', 'check ?out', 'pay', 'payment', 'place order', 'order now',
    'add to (cart|bag|basket)', 'donate', 'upgrade', 'subscribe', 'unsubscribe', 'cancel (my )?(plan|subscription|account|order)',
    'submit', 'send', 'confirm', 'publish', 'post', 'reply', 'comment', 'save changes', 'reset',
    'download', 'install', 'accept', 'agree', 'allow', 'consent', 'reject',
  ].join('|') + ')\\b',
  'i',
);

const DENY_TYPES = new Set(['submit', 'reset', 'image', 'file', 'password', 'email', 'tel', 'text', 'search', 'url', 'number']);

const text = (d) => `${d.text || ''} ${d.ariaLabel || ''} ${d.title || ''}`.trim();

function sameDocument(href, pageUrl) {
  try {
    const u = new URL(href, pageUrl);
    const p = new URL(pageUrl);
    return u.origin === p.origin && u.pathname === p.pathname && u.search === p.search;
  } catch { return false; }
}

/**
 * Decide whether a control may be acted on.
 * @param d      { tag, role, type, href, target, download, text, ariaLabel, title,
 *                 disabled, inForm, hasFormAction, editable }
 * @param opts   { pageUrl, action: 'click' | 'hover' }
 * @returns {{ ok: boolean, reason?: string }}
 */
export function isSafeTrigger(d, { pageUrl, action = 'click' } = {}) {
  if (!d || typeof d !== 'object') return { ok: false, reason: 'no description' };
  const tag = String(d.tag || '').toLowerCase();
  if (d.disabled) return { ok: false, reason: 'disabled' };
  if (action === 'hover') {
    // Hovering cannot submit or navigate. Still skip editable fields.
    if (d.editable) return { ok: false, reason: 'editable field' };
    return { ok: true };
  }
  if (['input', 'textarea', 'select', 'option'].includes(tag) || d.editable) {
    // Checkboxes and radios are inputs too; nothing here needs them.
    return { ok: false, reason: 'form field' };
  }
  if (d.type && DENY_TYPES.has(String(d.type).toLowerCase())) return { ok: false, reason: `button type ${d.type}` };
  if (d.hasFormAction) return { ok: false, reason: 'has formaction' };
  if (d.inForm) return { ok: false, reason: 'inside a form' };
  if (d.download !== undefined && d.download !== null && d.download !== false) return { ok: false, reason: 'download link' };

  if (d.href) {
    let u;
    try { u = new URL(d.href, pageUrl); } catch { return { ok: false, reason: 'bad href' }; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return { ok: false, reason: `${u.protocol} link` };
    if (pageUrl) {
      let origin;
      try { origin = new URL(pageUrl).origin; } catch { origin = null; }
      if (origin && u.origin !== origin) return { ok: false, reason: 'off-origin link' };
    }
    if (String(d.target || '').toLowerCase() === '_blank') return { ok: false, reason: 'opens a new tab' };
    if (!sameDocument(d.href, pageUrl)) return { ok: false, reason: 'navigates to another page' };
  }

  const label = text(d);
  if (label.length > 80) return { ok: false, reason: 'label too long to be a control' };
  const hit = label.match(DENY_TEXT);
  if (hit) return { ok: false, reason: `label says "${hit[0].toLowerCase()}"` };
  return { ok: true };
}

/**
 * Filter candidates with isSafeTrigger and cap them. Candidates look like
 * { kind, action, group?, sig?, ...description }. Returns { chosen, skipped }.
 * Duplicates (same sig) are dropped; per-kind, per-group and total caps apply
 * in the order the page lists them.
 */
export function planTriggers(candidates, { pageUrl, caps = {} } = {}) {
  const c = { ...DEFAULT_CAPS, ...caps };
  const chosen = [];
  const skipped = [];
  const perKind = {};
  const perGroup = {};
  const seen = new Set();
  for (const cand of Array.isArray(candidates) ? candidates : []) {
    const kind = KINDS.includes(cand?.kind) ? cand.kind : null;
    if (!kind) { skipped.push({ label: text(cand || {}), reason: 'unknown kind' }); continue; }
    const verdict = isSafeTrigger(cand, { pageUrl, action: cand.action === 'hover' ? 'hover' : 'click' });
    if (!verdict.ok) { skipped.push({ kind, label: text(cand).slice(0, 60), reason: verdict.reason }); continue; }
    const sig = cand.sig || `${kind}|${text(cand)}|${cand.group || ''}`;
    if (seen.has(sig)) continue;
    if (chosen.length >= c.total) { skipped.push({ kind, label: text(cand).slice(0, 60), reason: 'action cap' }); continue; }
    if ((perKind[kind] || 0) >= c.perKind) { skipped.push({ kind, label: text(cand).slice(0, 60), reason: `${kind} cap` }); continue; }
    if (kind === 'tab' && cand.group && (perGroup[cand.group] || 0) >= c.perTablist) {
      skipped.push({ kind, label: text(cand).slice(0, 60), reason: 'tablist cap' });
      continue;
    }
    seen.add(sig);
    perKind[kind] = (perKind[kind] || 0) + 1;
    if (cand.group) perGroup[cand.group] = (perGroup[cand.group] || 0) + 1;
    chosen.push(cand);
  }
  return { chosen, skipped };
}

/** True when a navigation request should be aborted during capture. */
export function isBlockedNavigation(requestUrl, startUrl) {
  try {
    const u = new URL(requestUrl);
    const s = new URL(startUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return true;
    return !(u.origin === s.origin && u.pathname === s.pathname && u.search === s.search);
  } catch { return true; }
}
