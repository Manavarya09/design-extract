// Confirm before reporting. A change found on a scheduled run is only
// "pending": it is reported once CONFIRM_RUNS later runs see the same new
// value, in fresh browser contexts with no cookies, spaced apart. An A/B
// test serves each fresh visitor a bucket at random, so a variant rarely
// survives two re-checks; a rotating hero or a timed banner does not either.
// A change that disappears on a re-check is dropped and its key counts as a
// flip in the volatility memory (noise.js).
//
// Pure. The worker keeps `pending` on the competitor row:
//   { since, base, runs, items: [{ sig, key, seen, first, change }], reported: [sig] }
// and moves the baseline capture (`base`) only once nothing is pending.

import { changeSignature } from './detect.js';

export const CONFIRM_RUNS = 2;                  // re-checks that must agree after the run that found it
export const CONFIRM_DELAYS_MIN = [30, 120];    // minutes before the 1st and 2nd re-check
export const MAX_CONFIRM_ATTEMPTS = 4;          // then give up on what is still unconfirmed

/**
 * Fold one run's detected changes into the pending state.
 *   pending   the row's pending state, or null
 *   detected  changes from detectChanges(baseline, thisCapture)
 *   captureId this run's capture
 *   now       ms
 * -> { pending, confirmed: [change], dropped: [{ key, sig, reason }], moveBaseline: bool, nextRunInMin: number | null }
 */
export function reconcile({ pending = null, detected = [], captureId = null, now = Date.now() }) {
  const confirmed = [];
  const dropped = [];
  const bySig = new Map(detected.map((c) => [changeSignature(c), c]));

  if (!pending || !pending.items?.length) {
    if (!detected.length) return { pending: null, confirmed, dropped, moveBaseline: true, nextRunInMin: null };
    return {
      pending: {
        since: new Date(now).toISOString(), runs: 0, reported: [],
        items: [...bySig].map(([sig, c]) => ({ sig, key: c.key, seen: 1, first: captureId, change: c })),
      },
      confirmed, dropped, moveBaseline: false, nextRunInMin: CONFIRM_DELAYS_MIN[0],
    };
  }

  const runs = (pending.runs || 0) + 1;
  const reported = new Set(pending.reported || []);
  const items = [];
  for (const it of pending.items) {
    const again = bySig.get(it.sig);
    if (!again) {
      // Gone, or back to the old value, or a different new value: not stable.
      const sameKey = detected.find((c) => c.key === it.key);
      dropped.push({ key: it.key, sig: it.sig, reason: sameKey ? 'value_changed_again' : 'not_seen_again' });
      continue;
    }
    bySig.delete(it.sig);
    const seen = it.seen + 1;
    // Keep the newest reading of the change (fresher region and confidence).
    const change = { ...again, confidence: Math.min(0.98, Math.max(again.confidence, it.change.confidence) + 0.03 * (seen - 1)) };
    if (seen >= CONFIRM_RUNS + 1 && !reported.has(it.sig)) {
      confirmed.push({ ...change, first_capture: it.first, confirmations: seen - 1 });
      reported.add(it.sig);
    }
    items.push({ ...it, seen, change });
  }
  // New changes that showed up while others were waiting start their own count.
  for (const [sig, c] of bySig) if (!reported.has(sig)) items.push({ sig, key: c.key, seen: 1, first: captureId, change: c });

  const open = items.filter((it) => !reported.has(it.sig));
  if (!open.length || runs >= MAX_CONFIRM_ATTEMPTS) {
    for (const it of open) dropped.push({ key: it.key, sig: it.sig, reason: 'gave_up' });
    return { pending: null, confirmed, dropped, moveBaseline: true, nextRunInMin: null };
  }
  const lowest = Math.min(...open.map((it) => it.seen));
  return {
    pending: { ...pending, runs, reported: [...reported], items },
    confirmed, dropped, moveBaseline: false,
    nextRunInMin: CONFIRM_DELAYS_MIN[Math.min(lowest - 1, CONFIRM_DELAYS_MIN.length - 1)],
  };
}

/** The pages a re-check needs: only those where something is waiting. */
export function pagesToRecheck(pending) {
  const pages = new Set(['home']);
  for (const it of pending?.items || []) {
    const p = it.change?.page;
    if (p && p !== 'sitemap') pages.add(p);
  }
  return [...pages];
}

/** Does a re-check need the full design extraction (colours, type, stack)? */
export function needsDesign(pending) {
  return (pending?.items || []).some((it) => ['design', 'tech'].includes(it.change?.category) && it.change?.kind !== 'new_hero' && it.change?.kind !== 'hero_theme' && it.change?.kind !== 'layout_change');
}
