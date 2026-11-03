// The Pro "deep options" on a Vault re-run: Responsive Extraction and
// Interaction Capture. Pure, so the API route and the project page agree on
// what they cost and what is allowed. The credit costs are shown up front on
// the page and charged by the route from the same numbers.

export const DEEP_COSTS = Object.freeze({ responsive: 2, interactions: 2 });

export const DEEP_OPTIONS = [
  {
    key: 'responsive',
    label: 'Responsive extraction',
    cost: DEEP_COSTS.responsive,
    blurb: 'Read the site at 390, 834 and 1440 with device emulation. Type, spacing and layout per width, what changes between them, a screenshot of each, tokens as DTCG modes and Tailwind.',
  },
  {
    key: 'interactions',
    label: 'Interaction capture',
    cost: DEEP_COSTS.interactions,
    blurb: 'Open menus, modals, tabs, accordions and tooltips safely. Hover, focus, active and disabled styles. Scroll animations as a short video, with Framer Motion and CSS keyframes.',
  },
];

// How long what a deep run stores is kept on the server disk.
export const VIDEO_TTL_DAYS = 14;
export const DEEP_TTL_DAYS = 90;

/** { responsive, interactions } booleans from a request body; anything else is off. */
export function parseDeep(body) {
  const d = body && typeof body === 'object' ? body.deep : null;
  return { responsive: d?.responsive === true, interactions: d?.interactions === true };
}

export function anyDeep(deep) {
  return !!(deep?.responsive || deep?.interactions);
}

/** Extra credits the chosen deep options cost (on top of the 1 for the read). */
export function deepUnits(deep) {
  return (deep?.responsive ? DEEP_COSTS.responsive : 0) + (deep?.interactions ? DEEP_COSTS.interactions : 0);
}

/** Total credits for a re-run with these options. */
export function rerunUnits(deep) {
  return 1 + deepUnits(deep);
}

/** "Read again (5 credits)". */
export function rerunLabel(deep) {
  const n = rerunUnits(deep);
  return `Read again (${n} ${n === 1 ? 'credit' : 'credits'})`;
}

/** Pro (or legacy Pro) plans may use the deep options. */
export function deepAllowed(limits) {
  const plan = limits?.plan;
  return !!plan && plan !== 'free';
}

const DAY = 24 * 3600 * 1000;

/** When a video stored at `at` stops being kept. */
export function videoExpiry(at = Date.now(), days = VIDEO_TTL_DAYS) {
  return new Date(new Date(at).getTime() + days * DAY).toISOString();
}
