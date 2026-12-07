// Market Intel noise rules. Three layers, each with its own tests:
//
//   1. Regions that are never read: cookie and consent banners, ads,
//      testimonial walls, carousels, logo tickers, chat widgets. They are
//      skipped before any text is taken from the page.
//   2. Text normalisation: dates, relative times, counters ("10,000+ teams"),
//      years and whitespace are folded so "Trusted by 9,800 teams" and
//      "Trusted by 10,100 teams" are the same headline.
//   3. Memory: a change key that flipped in several recent captures is
//      volatile (an A/B test, a rotating hero) and is held back; and every
//      change must be seen again on CONFIRM_RUNS separate runs before it is
//      reported (confirm.js).

import { attrText, isEl, lineOf } from './tree.js';

const NOISE_ATTR = [
  /cookie|consent|gdpr|ccpa|onetrust|truste|cookiebot|osano|didomi|usercentrics|cmp-|privacy-banner/,
  /(^|[\s_-])(ad|ads|advert|advertisement|sponsor|sponsored|promo-banner|dfp|gpt-ad)([\s_-]|$)/,
  /testimonial|quote-?card|review-?card|customer-?quote|tweet|social-?proof/,
  /carousel|slider|swiper|slick|marquee|ticker|splide|glide|embla|flickity/,
  /logo-?(wall|cloud|grid|strip|ticker|marquee|garden)|customer-?logos|trusted-?by/,
  /intercom|drift-|crisp|hubspot-messages|zendesk|chat-?widget|launcher/,
];
const NOISE_TEXT = /\b(we use cookies|cookie (policy|settings|preferences)|accept (all )?cookies|manage (cookies|preferences)|this (site|website) uses cookies)\b/i;

/** True when a subtree is a region intel never reads. */
export function isNoiseRegion(n) {
  if (!isEl(n)) return false;
  if (n.tag === 'blockquote' || n.tag === 'dialog') return true;
  const at = attrText(n);
  if (at.trim() && NOISE_ATTR.some((re) => re.test(at))) return true;
  if ((n.attrs?.role === 'dialog' || n.attrs?.role === 'alertdialog' || n.attrs?.['aria-modal'] === 'true')) return true;
  // A small fixed region whose text talks about cookies.
  if (n.children?.length && n.children.length < 30) {
    const t = lineOf(n);
    if (t.length < 600 && NOISE_TEXT.test(t)) return true;
  }
  return false;
}

const MONTHS = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const DATE_RES = [
  new RegExp(`\\b${MONTHS}\\s+\\d{1,2}(st|nd|rd|th)?,?\\s+\\d{4}\\b`, 'gi'),
  new RegExp(`\\b\\d{1,2}(st|nd|rd|th)?\\s+${MONTHS},?\\s+\\d{4}\\b`, 'gi'),
  new RegExp(`\\b${MONTHS}\\s+\\d{4}\\b`, 'gi'),
  /\b\d{4}-\d{2}-\d{2}(t[\d:.]+z?)?\b/gi,
  /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
  /\b(\d+|a|an)\s+(second|minute|hour|day|week|month|year)s?\s+ago\b/gi,
  /\b(today|yesterday|just now)\b/gi,
];

/**
 * Fold the parts of a sentence that change without anyone rewriting it.
 * Prices are NOT folded here (pricing.js reads them); this is for headlines,
 * subheads, CTAs and nav labels.
 */
export function normalizeText(s) {
  let t = String(s ?? '').normalize('NFKC');
  for (const re of DATE_RES) t = t.replace(re, ' <date> ');
  t = t
    .replace(/\b(19|20)\d{2}\b/g, '<year>')
    .replace(/(?<![$€£¥\d])\d[\d,.]*\s*(k|m|bn|b|million|billion|thousand)?\+?(?=\s|$|[^\w])/gi, '<n>')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[“”«»"]/g, '"').replace(/[‘’`]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return t;
}

/** Same sentence after normalisation? */
export const sameText = (a, b) => normalizeText(a) === normalizeText(b);

// Word-level Jaccard distance (0 same, 1 nothing shared). Below MINOR_EDIT a
// rewrite is a punctuation or one-word edit and is not worth a line.
export const MINOR_EDIT = 0.25;
export function textDistance(a, b) {
  const wa = new Set(normalizeText(a).split(/[^a-z0-9<>']+/).filter(Boolean));
  const wb = new Set(normalizeText(b).split(/[^a-z0-9<>']+/).filter(Boolean));
  if (!wa.size && !wb.size) return 0;
  let inter = 0;
  for (const w of wa) if (wb.has(w)) inter++;
  return 1 - inter / (wa.size + wb.size - inter);
}

// ---- volatility ---------------------------------------------------------

export const VOLATILE_WINDOW = 6;   // captures looked at
export const VOLATILE_FLIPS = 2;    // a value that changed this often in the window is volatile

/**
 * Keys whose value flipped VOLATILE_FLIPS or more times across the last
 * VOLATILE_WINDOW captures. `history` is [{ key: value }] newest last (the
 * flattened "watch values" of each capture, see detect.js watchValues()).
 */
export function volatileKeys(history) {
  const recent = (history || []).slice(-VOLATILE_WINDOW);
  const flips = new Map();
  for (let i = 1; i < recent.length; i++) {
    const a = recent[i - 1] || {}, b = recent[i] || {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (a[k] !== undefined && b[k] !== undefined && a[k] !== b[k]) flips.set(k, (flips.get(k) || 0) + 1);
    }
  }
  return [...flips].filter(([, n]) => n >= VOLATILE_FLIPS).map(([k]) => k).sort();
}

/**
 * Two captures of a page are A/B buckets of the same page when a value seen
 * in the older one comes back after a different one (A -> B -> A).
 */
export function isAbFlap(values) {
  const v = (values || []).filter((x) => x !== undefined && x !== null);
  for (let i = 2; i < v.length; i++) if (v[i] === v[i - 2] && v[i] !== v[i - 1]) return true;
  return false;
}
