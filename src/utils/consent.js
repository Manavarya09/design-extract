// Cookie / consent banner dismissal.
//
// An open consent overlay is read as part of the page: its buttons, its
// palette and its type end up in the tokens. Dembrandt sweeps child frames and
// open shadow roots for known CMP controls and clicks affirmative ones; this
// is the same idea written independently: a known-selector pass first (cheap,
// precise), then a label pass limited to affirmative-only text inside a
// container that looks like a consent surface. Never clicks "reject" or
// "manage" (which open a second overlay), never follows a link off-origin.
//
// Cost when no banner exists: one page.evaluate per frame (single-digit ms).

const ACCEPT_SELECTORS = [
  '#onetrust-accept-btn-handler', '.optanon-allow-all',
  '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll', '#CybotCookiebotDialogBodyButtonAccept',
  '#truste-consent-button', '.trustarc-agree-btn',
  '.qc-cmp2-summary-buttons button[mode="primary"]',
  '.sp_choice_type_11', '.sp-message-open .message-button', '#sp-cc-accept',
  '#uc-btn-accept-banner', '[data-testid="uc-accept-all-button"]',
  '.osano-cm-accept-all', '.cky-btn-accept', '.cc-btn.cc-allow', '.cc-accept',
  '[data-cookiebanner="accept_button"]', '[data-testid="cookie-policy-manage-dialog-accept-button"]',
  'button[id*="accept" i][id*="cookie" i]', 'button[id*="accept" i][id*="all" i]',
  'button[class*="accept" i][class*="cookie" i]',
];

const ACCEPT_TEXT = /^(accept( all)?( cookies)?|allow( all)?( cookies)?|agree|i agree|got it|ok|okay|understood|continue|yes,? i agree)$/i;
const REJECT_TEXT = /\b(reject|decline|deny|manage|settings|preferences|customi[sz]e|options|necessary only|more info|learn more|policy)\b/i;
const CONSENT_CONTAINER = /cookie|consent|gdpr|privacy|cmp|onetrust|cookiebot|usercentrics|osano|truste/i;

export function isAcceptLabel(text) {
  const t = String(text || '').trim().replace(/\s+/g, ' ');
  if (!t || t.length > 30) return false;
  if (REJECT_TEXT.test(t)) return false;
  return ACCEPT_TEXT.test(t);
}

// Runs inside a frame. Must stay self-contained (serialised by Playwright).
function findAndClick({ selectors, acceptSrc, rejectSrc, containerSrc }) {
  const accept = new RegExp(acceptSrc, 'i');
  const reject = new RegExp(rejectSrc, 'i');
  const container = new RegExp(containerSrc, 'i');
  const roots = [document];
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) { roots.push(el.shadowRoot); walk(el.shadowRoot); }
    }
  };
  walk(document);
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const safe = (el) => {
    const a = el.closest('a[href]');
    if (!a) return true;
    try { return new URL(a.href, location.href).origin === location.origin || a.getAttribute('href') === '#'; } catch { return false; }
  };
  for (const root of roots) {
    for (const sel of selectors) {
      let el = null;
      try { el = root.querySelector(sel); } catch { /* bad selector in this engine */ }
      if (el && visible(el) && safe(el)) { el.click(); return { clicked: true, via: 'selector', selector: sel }; }
    }
  }
  for (const root of roots) {
    for (const el of root.querySelectorAll('button, [role="button"], a[role="button"], input[type="button"], input[type="submit"]')) {
      const label = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      if (!label || label.length > 30 || reject.test(label) || !accept.test(label)) continue;
      if (!visible(el) || !safe(el)) continue;
      // Only inside something that looks like a consent surface.
      let p = el;
      let inside = false;
      for (let i = 0; i < 8 && p; i++, p = p.parentElement || p.getRootNode()?.host) {
        if (p.nodeType === 1 && container.test(`${p.id || ''} ${typeof p.className === 'string' ? p.className : ''} ${p.getAttribute('aria-label') || ''}`)) { inside = true; break; }
      }
      if (!inside && location.hostname === '') continue;
      if (!inside && !/consent|cookie|cmp|privacy|sp_message|gdpr/i.test(location.href)) continue;
      el.click();
      return { clicked: true, via: 'label', label };
    }
  }
  return { clicked: false };
}

/**
 * Best-effort: returns { dismissed, via } and never throws.
 * `settleMs` lets the page remove the overlay and reflow.
 */
export async function dismissConsent(page, { settleMs = 350, deadlineMs = 1500 } = {}) {
  const started = Date.now();
  const args = {
    selectors: ACCEPT_SELECTORS,
    acceptSrc: ACCEPT_TEXT.source,
    rejectSrc: REJECT_TEXT.source,
    containerSrc: CONSENT_CONTAINER.source,
  };
  try {
    for (const frame of page.frames()) {
      if (Date.now() - started > deadlineMs) break;
      let res = null;
      try {
        res = await Promise.race([
          frame.evaluate(findAndClick, args),
          new Promise((resolve) => setTimeout(() => resolve(null), 500)), // a frame that never answers must not hang the run
        ]);
      } catch { /* detached or cross-process frame */ }
      if (res?.clicked) {
        await page.waitForTimeout(settleMs);
        return { dismissed: true, via: res.via, ...(res.selector ? { selector: res.selector } : {}), ...(res.label ? { label: res.label } : {}) };
      }
    }
  } catch { /* best effort */ }
  return { dismissed: false };
}

export const _internals = { ACCEPT_SELECTORS };
