// First-run onboarding: three steps, saved on the profile (profiles.onboarding).
// Pure, so the rules are tested without a database (onboarding.test.js).
//
// Stored shape (all keys optional):
//   { steps: { read: iso, project: iso, connect: iso }, welcome_seen_at, dismissed_at, completed_at, welcome_emailed_at }
//
// Steps also count as done when the account already shows the work (a run, a
// project, a monitor or an agent key), so nobody is asked to redo something.

export const STEPS = [
  {
    id: 'read',
    title: 'Read your first site',
    blurb: 'Paste any address and get its colors, type, spacing and motion in about 20 seconds.',
    cta: 'Read a site',
    href: '/',
  },
  {
    id: 'project',
    title: 'Save it as a project',
    blurb: 'A project keeps every version of the site, so you can see exactly what changed.',
    cta: 'Start a project',
    href: '/dashboard#db-new',
  },
  {
    id: 'connect',
    title: 'Connect your AI editor or a monitor',
    blurb: 'Hand the design system to Cursor or Claude Code, or get an email when a site changes.',
    cta: 'Connect an AI editor',
    href: '/projects',
    alt: { cta: 'Add a monitor', href: '/monitors' },
  },
];

export const STEP_IDS = STEPS.map((s) => s.id);

const isIso = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));

// Whatever is in the column, as a clean state object.
export function normalizeOnboarding(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const steps = {};
  for (const id of STEP_IDS) if (isIso(src.steps?.[id])) steps[id] = src.steps[id];
  const out = { steps };
  for (const k of ['welcome_seen_at', 'dismissed_at', 'completed_at', 'welcome_emailed_at']) if (isIso(src[k])) out[k] = src[k];
  return out;
}

// What the account already shows, from counts: { runs, projects, monitors, agentKeys }.
export function stepsDoneFromFacts(facts = {}) {
  return {
    read: (facts.runs || 0) > 0,
    project: (facts.projects || 0) > 0,
    connect: (facts.monitors || 0) > 0 || (facts.agentKeys || 0) > 0,
  };
}

// The view the UI draws.
//   status: 'complete' | 'dismissed' | 'active'
//   showWelcome:   the first time, before anything is done or dismissed
//   showChecklist: the dashboard card (active, or just completed so it can say so)
export function onboardingView(raw, facts = {}) {
  const state = normalizeOnboarding(raw);
  const seen = stepsDoneFromFacts(facts);
  const steps = STEPS.map((s) => ({ ...s, done: !!state.steps[s.id] || seen[s.id] }));
  const done = steps.filter((s) => s.done).length;
  const complete = done === steps.length;
  const dismissed = !!state.dismissed_at;
  const status = dismissed ? 'dismissed' : complete ? 'complete' : 'active';
  const next = steps.find((s) => !s.done) || null;
  return {
    steps,
    done,
    total: steps.length,
    pct: Math.round((done / steps.length) * 100),
    next: next && next.id,
    status,
    // The welcome dialog is for people who have not started and have not closed it once.
    showWelcome: status === 'active' && done === 0 && !state.welcome_seen_at,
    // A finished checklist is shown once, as a thank-you, until it is dismissed.
    showChecklist: status === 'active' || (status === 'complete' && !state.completed_at),
    welcomeEmailed: !!state.welcome_emailed_at,
  };
}

// Apply one change and return the new state. Unknown changes are ignored.
//   { step: 'read' }   mark a step done (kept if already set)
//   { seen: true }     the welcome dialog was closed (never shown again)
//   { dismiss: true }  hide the card for good (until restart)
//   { restart: true }  bring them back
//   { finish: true }   the user has seen the finished card
//   { welcomeEmailed: true }
export function applyOnboarding(raw, change = {}, now = new Date()) {
  const state = normalizeOnboarding(raw);
  const at = now.toISOString();
  if (STEP_IDS.includes(change.step) && !state.steps[change.step]) state.steps[change.step] = at;
  if (change.seen && !state.welcome_seen_at) state.welcome_seen_at = at;
  if (change.dismiss) state.dismissed_at = at;
  if (change.restart) { delete state.dismissed_at; delete state.completed_at; delete state.welcome_seen_at; }
  if (change.finish && !state.completed_at) state.completed_at = at;
  if (change.welcomeEmailed && !state.welcome_emailed_at) state.welcome_emailed_at = at;
  return state;
}

// Save what the account already shows as completed steps, so progress survives
// deleting a project later. Returns the (possibly unchanged) state.
export function syncFromFacts(raw, facts, now = new Date()) {
  const seen = stepsDoneFromFacts(facts);
  let state = normalizeOnboarding(raw);
  for (const id of STEP_IDS) if (seen[id]) state = applyOnboarding(state, { step: id }, now);
  return state;
}
