// Wording and small decisions for the kit page, kept out of the component so
// they are tested.

import { KINDS, KIND_ORDER } from './defs.js';

/** How a measured score reads: a tier for colour and a short label. */
export function fidelityTier(score, verified = true) {
  if (!verified || score == null) return { tier: 'none', label: 'Not compared' };
  if (score >= 90) return { tier: 'high', label: 'Close match' };
  if (score >= 75) return { tier: 'mid', label: 'Near match' };
  return { tier: 'low', label: 'Loose match' };
}

const STAGES = {
  capture: () => 'Reading the page and cropping its components',
  measured: (e) => `Found ${[...new Set(e.found || [])].join(', ') || 'nothing'} to compare against`,
  baseline: () => 'Building the first version from the measurements',
  generate: () => 'Asking the model for its version',
  compare: () => 'Rendering both versions and measuring them',
  compared: (e) => `${KINDS[e.kind]?.label || e.kind}: ${e.score == null ? 'built from tokens' : `${e.score} / 100`}${e.winner === 'model' ? ' (model version kept)' : ''}`,
  repair: (e) => `Repair round ${e.round}: ${(e.kinds || []).map((k) => KINDS[k]?.label || k).join(', ')}`,
  repaired: (e) => `Round ${e.round} ${e.improved ? 'improved at least one component' : 'changed nothing, stopping'}`,
  report: () => 'Final render and scoring',
};

export function stageText(event) {
  const f = STAGES[event?.stage];
  return f ? f(event) : '';
}

/** "Build kit (10 credits)". */
export function buildLabel(credits) {
  return `Build kit (${credits} ${credits === 1 ? 'credit' : 'credits'})`;
}

/** What a user can decide before spending: null when the run may start. */
export function blockedReason(info, { canEdit = true } = {}) {
  if (!info) return 'Loading';
  if (!info.available) return 'Kits are unavailable right now.';
  if (!info.hasSnapshot) return 'Read the site first. A kit is built from a saved snapshot.';
  if (!canEdit) return 'Your role in this workspace cannot build kits.';
  const left = info.credits ? info.credits.limit - info.credits.used : null;
  if (left != null && left < info.cost.credits) return `A kit takes ${info.cost.credits} credits and you have ${Math.max(0, left)} left.`;
  return null;
}

/** Order components for the gallery: kit order, only those present. */
export function orderedComponents(result) {
  return KIND_ORDER.filter((k) => result?.components?.[k]);
}

/** Files shown in the code view, component files first. */
export function codeFiles(files, kind) {
  const names = Object.keys(files);
  const mine = names.filter((n) => n.startsWith(`src/components/ui/${kind}.`));
  const rest = ['src/styles/globals.css', 'tailwind.config.ts', 'src/lib/utils.ts'].filter((n) => names.includes(n));
  return [...mine, ...rest];
}

export function usd(n) {
  return n == null ? '–' : `$${Number(n).toFixed(n < 0.1 ? 3 : 2)}`;
}
