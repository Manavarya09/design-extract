// The two Pro capture options that sit beside the deep options on a Vault
// re-run: Edge-state capture (+1 credit) and Provenance (+1 credit). Pure, so
// the API route and the project page agree on what they cost and what is
// allowed. They are kept apart from lib/deep.js so the responsive and
// interaction options keep their shape.

import { anyDeep, deepAllowed, deepUnits } from './deep.js';

export const PRO_COSTS = Object.freeze({ edge: 1, provenance: 1 });

export const PRO_OPTIONS = [
  {
    key: 'edge',
    label: 'Edge-state capture',
    cost: PRO_COSTS.edge,
    blurb: 'The 404 page, form validation messages (fields are focused and typed into, never submitted), empty and loading states, error toasts, and disabled and read-only controls, with their colours, type and icons.',
  },
  {
    key: 'provenance',
    label: 'Provenance',
    cost: PRO_COSTS.provenance,
    blurb: 'For each top token, the CSS rule that wins: selector, file and line, the var() chain it resolves through, the rules it beat, and the original source line when a source map is public.',
  },
];

export const PRO_KEYS = PRO_OPTIONS.map((o) => o.key);

/** { edge, provenance } booleans from a request body; anything but true is off. */
export function parsePro(body) {
  const d = body && typeof body === 'object' ? body.deep : null;
  return { edge: d?.edge === true, provenance: d?.provenance === true };
}

export function anyPro(pro) {
  return !!(pro?.edge || pro?.provenance);
}

/** Any capture beyond the plain read: a deep option or a Pro option. */
export function anyCapture(opts) {
  return anyDeep(opts) || anyPro(opts);
}

/** Extra credits the Pro options cost. */
export function proUnits(pro) {
  return (pro?.edge ? PRO_COSTS.edge : 0) + (pro?.provenance ? PRO_COSTS.provenance : 0);
}

/** Total credits for a re-run with these options: 1 for the read plus every option chosen. */
export function totalUnits(opts) {
  return 1 + deepUnits(opts) + proUnits(opts);
}

/** "Read again (6 credits)". */
export function totalLabel(opts) {
  const n = totalUnits(opts);
  return `Read again (${n} ${n === 1 ? 'credit' : 'credits'})`;
}

/** Same plan rule as the deep options: any paid plan. */
export function proAllowed(limits) {
  return deepAllowed(limits);
}

/**
 * Did an edge or provenance result deliver anything worth the credit? Used to
 * hand the credit back when a part found nothing at all.
 */
export function proDelivered(key, result) {
  if (!result) return false;
  if (key === 'provenance') return Array.isArray(result.tokens) && result.tokens.length > 0;
  if (key === 'edge') {
    const c = result.counts || {};
    return Object.values(c).some((n) => n > 0);
  }
  return false;
}
